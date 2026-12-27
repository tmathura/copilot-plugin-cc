// Wait until every online reviewer has finished with one PR head.
// Usage: node poll-reviews.mjs <head sha> <pr> [tries=60] [intervalSec=30] [--no-copilot | --no-coderabbit]
//   [--requested-at <yyyy-mm-ddThh:mm:ssZ>]
// Exit 0: all reviewers done. Exit 1: timed out (prints who is still pending).
// Exit 2: bad arguments (prints the usage line, at once) or gh failed for 10 minutes in a row (prints
//   "gh failed for 10 minutes" and the last error). A check with a failed read is tried again at the next
//   interval and uses up no try. Each gh call is cut off after 2 minutes, which is a failed read too. An
//   error that cannot go away, such as a wrong PR number or a missing login, also takes the 10 minutes.
// Exit 4: Copilot dropped its request (prints the request time): 2 minutes after this poll started, or
//   after the time of --requested-at, the PR timeline has no copilot_work_started event since the request.
//   Ends the poll at once.
// Exit 5: CodeRabbit reached its review limit on this head and has no review at work. Ends the poll at
//   once. Never with --no-copilot: an old limited run can still be on the head after a new request.
// --no-copilot: wait for CodeRabbit only (after Copilot dropped a second request for this head).
// --no-coderabbit: wait for Copilot only (after exit 5 for this head). Not together with --no-copilot.
// --requested-at: the GitHub time just before Copilot was asked again for this head. Not together with
//   --no-copilot. reviewers/copilot-github.md says how to get it and which polls take it.
//
// Reviewers (keep in step with the online table in "Reviewers" in REFERENCE.md):
// - copilot: done when it has a review on the head SHA. Its request time is the later of its newest
//   review_requested event and the head's first check suite (made at the push), because a dropped
//   request leaves no event. Both are GitHub times; the 2-minute window uses only the local clock.
//   --requested-at replaces both, because the first request's start would hide a dropped second one.
//   The window then runs from that GitHub time to the local clock: a local clock that is ahead makes
//   it shorter, and one that is behind makes it longer.
//   Limits: copilot_work_started names no head, so a late start of an earlier push's review counts
//   as a start (the poll then times out, as before). A head whose first check suite comes after
//   Copilot's start gives a false drop.
// - coderabbit: done when it has a review on the head SHA, or, when its reviews are paused, when it
//   posted "Review finished" after this script started and is no longer "Currently processing", or when
//   its commit status on the head SHA is "success", or its "CodeRabbit" check run on the head SHA is
//   "success" with a summary that starts "Result: Success - Review completed" or
//   "Result: Success - Prior review carried forward" (a review with no findings, or with nothing new
//   on this head, posts no review). A review with no body counts only when it has a new comment: GitHub
//   also makes one when CodeRabbit only answers in a thread. No path counts while a CodeRabbit
//   comment says "Currently processing". A paused or limited status or run never counts. A "Review finished"
//   from before this poll started does not count, also when an earlier poll for the same head saw
//   none. reviewers/coderabbit.md gives triggers and where findings live.
//   Limits: a success on the head counts also while a re-run of the same head is going, and a status
//   that skipped the review for another reason than a pause or a limit counts too.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const repo = "repos/tmathura/copilot-plugin-cc";
const DROP_GRACE_MS = 120_000;
const GH_TIMEOUT_MS = 120_000;
const OUTAGE_MS = 600_000;
const USAGE =
  "usage: node poll-reviews.mjs <40-character head sha> <pr number> [tries] [intervalSec] [--no-copilot | --no-coderabbit] [--requested-at <yyyy-mm-ddThh:mm:ssZ>]";

// Exact bot logins, so a look-alike account cannot end the wait. The REST API may add "[bot]".
const isCopilot = (login) => /^copilot-pull-request-reviewer(\[bot\])?$/.test(login);
const isCodeRabbit = (login) => /^coderabbitai(\[bot\])?$/.test(login);
const time = (value) => Date.parse(value ?? "");
// Date.parse also takes other forms, such as a year of six digits with a sign, and moves a day such
// as February 30 into the next month.
const isUtcSecond = (value) =>
  /^\d{4}-/.test(value) &&
  Number.isFinite(time(value)) &&
  new Date(time(value)).toISOString() === value.replace(/Z$/, ".000Z");
// A paused or limited CodeRabbit also reports success; that is not a review of the head. Its status
// says "rate limited" and its comment "Review limit reached". A limited check run is completed and
// neutral, with the title "Review rate limited".
const NOT_REVIEWED = /paused|rate limit|limit reached/i;
const isRabbitRun = (run) => run.app?.slug === "coderabbitai" && run.name === "CodeRabbit";
const isProcessing = (comments) =>
  comments.some((c) => isCodeRabbit(c.user?.login) && /Currently processing/.test(c.body));

// While a new review is at work, a limited run on the head is old.
function isRabbitLimited(comments, runs) {
  const mine = runs.filter(isRabbitRun);
  return (
    !isProcessing(comments) &&
    mine.every((run) => run.status === "completed") &&
    mine.some((run) => run.conclusion === "neutral" && run.output?.title === "Review rate limited")
  );
}

// `gh api --paginate --slurp` prints one entry per page; a check-suites or check-runs page wraps its list.
function items(pages) {
  return pages.flatMap((page) => (Array.isArray(page) ? page : (page?.check_suites ?? page?.check_runs ?? [])));
}

export function parseArgs(argv) {
  const noCopilot = argv.indexOf("--no-copilot");
  const noCodeRabbit = argv.indexOf("--no-coderabbit");
  const requested = argv.indexOf("--requested-at");
  const requestedAt = argv[requested + 1];
  const [rawSha = "", pr = "", tries = "60", intervalSec = "30", ...extra] = argv.filter(
    (arg, index) =>
      arg !== "--no-copilot" &&
      arg !== "--no-coderabbit" &&
      (requested === -1 || (index !== requested && index !== requested + 1))
  );
  const positive = /^[1-9]\d*$/;
  // A short SHA never matches a review's commit_id, so the poll would wait until it timed out.
  if (
    [noCopilot, noCodeRabbit, requested].some((flag) => flag !== -1 && flag < 2) ||
    (noCopilot !== -1 && (noCodeRabbit !== -1 || requested !== -1)) ||
    (requested !== -1 && !isUtcSecond(requestedAt)) ||
    extra.length > 0 ||
    !/^[0-9a-f]{40}$/i.test(rawSha) ||
    ![pr, tries, intervalSec].every((value) => positive.test(value))
  ) {
    return null;
  }
  return {
    sha: rawSha.toLowerCase(),
    pr,
    tries: Number(tries),
    intervalMs: Number(intervalSec) * 1000,
    skipCopilot: noCopilot !== -1,
    ...(noCodeRabbit !== -1 && { skipCodeRabbit: true }),
    ...(requested !== -1 && { requestedAt: time(requestedAt) })
  };
}

export function runGh(args, { command = "gh", timeout = GH_TIMEOUT_MS } = {}) {
  return JSON.parse(
    execFileSync(command, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout, killSignal: "SIGKILL" })
  );
}

function describeFailure(error) {
  const how = error.signal
    ? `signal ${error.signal}`
    : Number.isInteger(error.status)
      ? `exit status ${error.status}`
      : error.code;
  return `${error.message.trim()}${how ? ` (${how})` : ""}`;
}

export async function pollReviews({
  sha,
  pr,
  tries,
  intervalMs,
  skipCopilot = false,
  skipCodeRabbit = false,
  requestedAt,
  ghPages,
  now = Date.now,
  sleep,
  dropGraceMs = DROP_GRACE_MS
}) {
  const startedAt = now();
  const read = (path) => items(ghPages(`${repo}/${path}`));
  let pushedAt;
  let copilotStarted = false;

  const reviewers = {
    // A deleted account leaves `user: null`; its login is then undefined and matches no reviewer.
    copilot: (reviews) => reviews.some((r) => isCopilot(r.user?.login) && r.commit_id === sha),
    coderabbit: (reviews, comments, statuses, runs) => {
      if (isProcessing(comments)) {
        return false;
      }
      const mine = comments.filter((c) => isCodeRabbit(c.user?.login));
      const headReviews = reviews.filter((r) => isCodeRabbit(r.user?.login) && r.commit_id === sha);
      const finishedSince = mine.some(
        (c) => time(c.updated_at) > startedAt && /Review finished|Review completed/.test(c.body)
      );
      // A review with no findings posts no review object, only a commit status or a check run on the head.
      const headStatusDone = statuses.some(
        (s) => isCodeRabbit(s.creator?.login) && s.state === "success" && !NOT_REVIEWED.test(s.description ?? "")
      );
      // A run also ends with success when it skipped the review, so only the summary text of a real
      // clean review, or of an earlier one that still holds, counts.
      const headRunDone = runs.some(
        (run) =>
          isRabbitRun(run) &&
          run.status === "completed" &&
          run.conclusion === "success" &&
          /^Result: Success - (Review completed|Prior review carried forward)\b/.test(run.output?.summary ?? "") &&
          !NOT_REVIEWED.test(`${run.output?.title ?? ""} ${run.output?.summary ?? ""}`)
      );
      return (
        headReviews.some((r) => r.body) ||
        finishedSince ||
        headStatusDone ||
        headRunDone ||
        // Last, because it reads from GitHub. A review with only thread replies is no review of the head.
        headReviews.some((r) => read(`pulls/${pr}/reviews/${r.id}/comments`).some((c) => !c.in_reply_to_id))
      );
    }
  };
  if (skipCopilot) {
    delete reviewers.copilot;
  }
  if (skipCodeRabbit) {
    delete reviewers.coderabbit;
  }

  let pending = Object.keys(reviewers);
  // Returns the result that ends the poll, or nothing. Throws when a read fails.
  const check = (attempt) => {
    const reviews = read(`pulls/${pr}/reviews`);
    let comments;
    let statuses;
    let runs;
    // Only CodeRabbit's rules use these, so without it a failed read of them must not fail the check.
    if (!skipCodeRabbit) {
      comments = read(`issues/${pr}/comments`);
      statuses = read(`commits/${sha}/statuses`);
      runs = read(`commits/${sha}/check-runs`);
    }
    pending = Object.entries(reviewers)
      .filter(([, done]) => !done(reviews, comments, statuses, runs))
      .map(([name]) => name);
    if (pending.length === 0) {
      return { code: 0, message: `all reviewers done after ${attempt} check(s)` };
    }
    if (!skipCopilot && pending.includes("coderabbit") && isRabbitLimited(comments, runs)) {
      return { code: 5, message: "coderabbit reached its review limit on this head" };
    }
    // The timeline is long and paged; read it only when a drop could be reported, until a start shows.
    if (pending.includes("copilot") && !copilotStarted && now() - (requestedAt ?? startedAt) >= dropGraceMs) {
      const timeline = read(`issues/${pr}/timeline`);
      // Suites do not change once made; an empty read is asked again on the next check.
      if (requestedAt === undefined && pushedAt === undefined) {
        const suiteTimes = read(`commits/${sha}/check-suites`)
          .map((s) => time(s.created_at))
          .filter(Number.isFinite);
        pushedAt = suiteTimes.length > 0 ? Math.min(...suiteTimes) : undefined;
      }
      const requestTimes = timeline
        .filter((e) => e.event === "review_requested" && e.requested_reviewer?.login === "Copilot")
        .map((e) => time(e.created_at))
        .filter(Number.isFinite);
      const since = requestedAt ?? Math.max(pushedAt ?? -Infinity, ...requestTimes);
      const started = timeline.some((e) => e.event === "copilot_work_started" && time(e.created_at) >= since);
      if (!started) {
        const at = Number.isFinite(since) ? new Date(since).toISOString() : "an unknown time";
        return { code: 4, message: `copilot dropped the request made at ${at}: no copilot_work_started since then` };
      }
      // Without the push time, the start may be an earlier push's; read again until a suite shows.
      copilotStarted = requestedAt !== undefined || pushedAt !== undefined;
    }
  };

  let failingSince;
  let attempt = 1;
  while (true) {
    let wait = intervalMs;
    try {
      const result = check(attempt);
      if (result) {
        return result;
      }
      failingSince = undefined;
      if (attempt === tries) {
        return { code: 1, message: `timed out; still pending: ${pending.join(", ")}` };
      }
      attempt += 1;
    } catch (error) {
      const failedAt = now();
      failingSince ??= failedAt;
      const left = failingSince + OUTAGE_MS - failedAt;
      if (left <= 0) {
        return { code: 2, message: `gh failed for 10 minutes: ${describeFailure(error)}` };
      }
      wait = Math.min(wait, left);
    }
    await sleep(wait);
  }
}

const entry = process.argv[1];
if (entry && fs.realpathSync(entry) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const options = parseArgs(process.argv.slice(2));
  if (!options) {
    console.error(USAGE);
    process.exit(2);
  }
  const result = await pollReviews({
    ...options,
    ghPages: (path) => runGh(["api", path, "--paginate", "--slurp"]),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  });
  (result.code === 2 ? console.error : console.log)(result.message);
  process.exit(result.code);
}
