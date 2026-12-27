import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { parseArgs, pollReviews, runGh } from "../.claude/skills/workflow-common/poll-reviews.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(ROOT, ".claude", "skills", "workflow-common", "poll-reviews.mjs");
const SHA = "a".repeat(40);

// The checks run before any gh call; the timeout stops a regression from polling GitHub in CI.
function poll(args) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8", timeout: 10_000, windowsHide: true });
}

for (const [name, args] of [
  ["no arguments", []],
  ["a short sha", ["abc1234", "56"]],
  ["a pr of 0", [SHA, "0"]],
  ["a pr with a leading zero", [SHA, "056"]],
  ["a non-numeric tries", [SHA, "56", "many"]],
  ["a negative interval", [SHA, "56", "60", "-1"]],
  ["--no-copilot before the sha", ["--no-copilot", SHA, "56"]],
  ["--no-copilot before the pr", [SHA, "--no-copilot", "56"]],
  ["an unknown flag", [SHA, "56", "60", "30", "--wait"]],
  ["an extra argument", [SHA, "56", "60", "30", "9"]]
]) {
  test(`poll-reviews rejects ${name} before calling gh`, () => {
    const result = poll(args);
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /usage: node poll-reviews\.mjs <40-character head sha>/);
  });
}

test("poll-reviews takes --no-copilot after the pr, also between tries and interval, and twice", () => {
  const expected = { sha: SHA, pr: "56", tries: 3, intervalMs: 5000, skipCopilot: true };
  assert.deepEqual(parseArgs([SHA, "56", "3", "5", "--no-copilot"]), expected);
  assert.deepEqual(parseArgs([SHA, "56", "3", "--no-copilot", "5"]), expected);
  assert.deepEqual(parseArgs([SHA, "56", "--no-copilot", "3", "--no-copilot", "5"]), expected);
  assert.deepEqual(parseArgs([SHA, "56"]), { sha: SHA, pr: "56", tries: 60, intervalMs: 30_000, skipCopilot: false });
});

// GitHub times of one push; the local clock starts the poll a minute later.
const PUSH = Date.parse("2026-10-26T18:00:00Z");
const START = PUSH + 60_000;
const at = (ms) => new Date(ms).toISOString();
const suite = (ms) => ({ app: { slug: "coderabbitai" }, created_at: at(ms) });
const request = (ms, login = "Copilot") => ({
  event: "review_requested",
  created_at: at(ms),
  requested_reviewer: { login, type: "Bot" }
});
const started = (ms) => ({ event: "copilot_work_started", created_at: at(ms) });
const copilotReview = (sha = SHA) => ({ user: { login: "copilot-pull-request-reviewer[bot]" }, commit_id: sha });
const rabbitReview = (overrides = {}) => ({
  id: 7,
  user: { login: "coderabbitai[bot]" },
  commit_id: SHA,
  body: "**Actionable comments posted: 1**",
  ...overrides
});
const rabbitStatus = (description) => ({ creator: { login: "coderabbitai[bot]" }, state: "success", description });
const RABBIT_DONE = [rabbitStatus("Review completed")];
// The fields of CodeRabbit's check run that the poll reads, with the text of a real clean review.
const CLEAN = "Result: Success - Review completed";
const rabbitRun = (overrides = {}) => ({
  app: { slug: "coderabbitai" },
  name: "CodeRabbit",
  status: "completed",
  conclusion: "success",
  output: { title: "Finished", summary: CLEAN },
  ...overrides
});

// A fake `gh api --paginate --slurp`: each value is the items of one page, or a function of the
// local clock, or an Error to throw. Check suites and check runs come wrapped, as GitHub sends them.
// The comments of review 7 have the key "reviews/7/comments"; "comments" holds those of the PR.
function fakeGh(data, clock) {
  const calls = [];
  const ghPages = (apiPath) => {
    calls.push(apiPath);
    const reviewComments = apiPath.match(/^repos\/tmathura\/copilot-plugin-cc\/pulls\/56\/(reviews\/\d+\/comments)$/);
    const key =
      reviewComments?.[1] ??
      ["reviews", "comments", "statuses", "timeline", "check-suites", "check-runs"].find((name) =>
        apiPath.endsWith(`/${name}`)
      );
    let value = data[key] ?? [];
    if (typeof value === "function") {
      value = value(clock.now);
    }
    if (value instanceof Error) {
      throw value;
    }
    if (key === "check-suites") {
      return [{ total_count: value.length, check_suites: value }];
    }
    return key === "check-runs" ? [{ total_count: value.length, check_runs: value }] : [value];
  };
  return { ghPages, calls };
}

async function run(
  data,
  { start = START, tries = 60, intervalMs = 30_000, skipCopilot = false, skipCodeRabbit = false, requestedAt, ghPages } = {}
) {
  const clock = { now: start };
  const fake = fakeGh(data, clock);
  const result = await pollReviews({
    sha: SHA,
    pr: "56",
    tries,
    intervalMs,
    skipCopilot,
    skipCodeRabbit,
    requestedAt,
    ghPages: ghPages ?? fake.ghPages,
    now: () => clock.now,
    sleep: async (ms) => {
      clock.now += ms;
    }
  });
  return { ...result, calls: fake.calls, waited: clock.now - start };
}

test("a Copilot request with no start is reported as dropped 2 minutes after the poll started", async () => {
  const result = await run({ statuses: RABBIT_DONE, timeline: [request(PUSH + 5000)], "check-suites": [suite(PUSH)] });
  assert.equal(result.code, 4);
  assert.equal(result.waited, 120_000);
  assert.equal(
    result.message,
    `copilot dropped the request made at ${at(PUSH + 5000)}: no copilot_work_started since then`
  );
});

test("a dropped request ends the poll while CodeRabbit is still pending", async () => {
  const result = await run({ timeline: [request(PUSH + 5000)], "check-suites": [suite(PUSH)] });
  assert.equal(result.code, 4);
});

test("a Copilot start, then a review on the head, ends the wait", async () => {
  const result = await run({
    reviews: (now) => (now >= START + 300_000 ? [copilotReview()] : []),
    statuses: RABBIT_DONE,
    timeline: [request(PUSH + 5000), started(PUSH + 35_000)],
    "check-suites": [suite(PUSH)]
  });
  assert.equal(result.code, 0, result.message);
  assert.equal(result.waited, 300_000);
});

test("a Copilot start with no review waits until the poll times out", async () => {
  const result = await run(
    { statuses: RABBIT_DONE, timeline: [request(PUSH + 5000), started(PUSH + 35_000)], "check-suites": [suite(PUSH)] },
    { tries: 10 }
  );
  assert.equal(result.code, 1);
  assert.equal(result.message, "timed out; still pending: copilot");
});

test("a dropped push leaves only an earlier push's request and start, so it is reported", async () => {
  const result = await run({
    statuses: RABBIT_DONE,
    timeline: [request(PUSH - 120_000), started(PUSH - 90_000)],
    "check-suites": [suite(PUSH)]
  });
  assert.equal(result.code, 4);
  assert.match(result.message, new RegExp(at(PUSH)));
});

test("a start before the request time does not count", async () => {
  const result = await run({
    statuses: RABBIT_DONE,
    timeline: [started(PUSH + 1000), request(PUSH + 5000)],
    "check-suites": [suite(PUSH)]
  });
  assert.equal(result.code, 4);
});

test("a request newer than the check suite wins over a start between the two", async () => {
  const result = await run({
    statuses: RABBIT_DONE,
    timeline: [started(PUSH + 20_000), request(PUSH + 30_000)],
    "check-suites": [suite(PUSH)]
  });
  assert.equal(result.code, 4);
});

test("a review on the head wins with no start event", async () => {
  const result = await run({ reviews: [copilotReview()], statuses: RABBIT_DONE, timeline: new Error("not read") });
  assert.equal(result.code, 0);
  assert.equal(result.waited, 0);
});

test("a review that arrives in the check where the drop would be reported wins", async () => {
  const result = await run({
    reviews: (now) => (now >= START + 120_000 ? [copilotReview()] : []),
    statuses: RABBIT_DONE,
    timeline: [request(PUSH + 5000)],
    "check-suites": [suite(PUSH)]
  });
  assert.equal(result.code, 0);
});

test("a Copilot review of an older commit is not a review of the head", async () => {
  const result = await run(
    {
      reviews: [copilotReview("b".repeat(40))],
      statuses: RABBIT_DONE,
      timeline: [request(PUSH + 5000), started(PUSH + 35_000)],
      "check-suites": [suite(PUSH)]
    },
    { tries: 2 }
  );
  assert.equal(result.code, 1);
  assert.equal(result.message, "timed out; still pending: copilot");
});

test("the drop is reported at 2 minutes after the poll start, not 1 ms before", async () => {
  const data = { statuses: RABBIT_DONE, timeline: [request(PUSH + 5000)], "check-suites": [suite(PUSH)] };
  assert.equal((await run(data, { tries: 2, intervalMs: 119_999 })).code, 1);
  assert.equal((await run(data, { tries: 2, intervalMs: 120_000 })).code, 4);
});

test("the window runs on the local clock, also when it is far ahead of GitHub's", async () => {
  const result = await run(
    { statuses: RABBIT_DONE, timeline: [request(PUSH + 5000)], "check-suites": [suite(PUSH)] },
    { start: PUSH + 600_000 }
  );
  assert.equal(result.code, 4);
  assert.equal(result.waited, 120_000);
});

test("a second poll for the same head reports a drop 2 minutes after its own start", async () => {
  const data = { statuses: RABBIT_DONE, timeline: [request(PUSH + 5000)], "check-suites": [suite(PUSH)] };
  assert.equal((await run(data)).code, 4);
  const second = await run(data, { start: START + 300_000 });
  assert.equal(second.code, 4);
  assert.equal(second.waited, 120_000);
});

test("tries that run out before the window end in a timeout, not a drop", async () => {
  const result = await run(
    { statuses: RABBIT_DONE, timeline: [request(PUSH + 5000)], "check-suites": [suite(PUSH)] },
    { tries: 3 }
  );
  assert.equal(result.code, 1);
});

test("with no request event and no check suite, any start counts and no start is a drop", async () => {
  const none = await run({ statuses: RABBIT_DONE });
  assert.equal(none.code, 4);
  assert.match(none.message, /made at an unknown time/);
  const any = await run({ statuses: RABBIT_DONE, timeline: [started(PUSH - 600_000)] }, { tries: 10 });
  assert.equal(any.code, 1);
});

test("a request for another reviewer is ignored", async () => {
  const result = await run(
    {
      statuses: RABBIT_DONE,
      timeline: [started(PUSH + 35_000), request(PUSH + 60_000, "someone")],
      "check-suites": [suite(PUSH)]
    },
    { tries: 10 }
  );
  assert.equal(result.code, 1);
});

test("a team request and an event with no time do not break the poll", async () => {
  const result = await run(
    {
      statuses: RABBIT_DONE,
      timeline: [
        { event: "review_requested", requested_team: { slug: "core" } },
        { event: "copilot_work_started" },
        request(PUSH + 5000),
        started(PUSH + 35_000)
      ],
      "check-suites": [suite(PUSH)]
    },
    { tries: 10 }
  );
  assert.equal(result.code, 1);
});

test("a re-trigger that Copilot takes counts as started", async () => {
  const result = await run(
    {
      reviews: (now) => (now >= PUSH + 400_000 ? [copilotReview()] : []),
      statuses: RABBIT_DONE,
      timeline: [request(PUSH + 200_000), started(PUSH + 230_000)],
      "check-suites": [suite(PUSH)]
    },
    { start: PUSH + 210_000 }
  );
  assert.equal(result.code, 0);
});

test("a check suite found on a later check replaces an earlier push's request", async () => {
  const result = await run({
    statuses: RABBIT_DONE,
    timeline: [request(PUSH - 120_000), started(PUSH - 90_000)],
    "check-suites": (now) => (now >= START + 150_000 ? [suite(PUSH)] : [])
  });
  assert.equal(result.code, 4);
  assert.equal(result.waited, 150_000);
});

test("the timeline is not read before the window, nor after a start is seen", async () => {
  const early = await run({ statuses: RABBIT_DONE, timeline: new Error("not read") }, { tries: 4 });
  assert.equal(early.code, 1);
  assert.ok(!early.calls.some((call) => /timeline|check-suites/.test(call)), early.calls.join(" "));
  const seen = await run(
    { statuses: RABBIT_DONE, timeline: [request(PUSH + 5000), started(PUSH + 35_000)], "check-suites": [suite(PUSH)] },
    { tries: 10 }
  );
  assert.equal(seen.code, 1);
  assert.equal(seen.calls.filter((call) => call.endsWith("/timeline")).length, 1);
  assert.equal(seen.calls.filter((call) => call.endsWith("/check-suites")).length, 1);
  const noSuite = await run(
    { statuses: RABBIT_DONE, timeline: [request(PUSH + 5000), started(PUSH + 35_000)] },
    { tries: 10 }
  );
  assert.equal(noSuite.code, 1);
  assert.equal(noSuite.calls.filter((call) => call.endsWith("/timeline")).length, 6);
  assert.equal(noSuite.calls.filter((call) => call.endsWith("/check-suites")).length, 6);
});

test("limit: with no check suite, an earlier push's start counts and the poll times out", async () => {
  const result = await run(
    { statuses: RABBIT_DONE, timeline: [request(PUSH - 120_000), started(PUSH - 90_000)] },
    { tries: 10 }
  );
  assert.equal(result.code, 1);
});

test("limit: a check suite made after Copilot's start gives a false drop", async () => {
  const result = await run({
    statuses: RABBIT_DONE,
    timeline: [request(PUSH + 5000), started(PUSH + 35_000)],
    "check-suites": [suite(PUSH + 60_000)]
  });
  assert.equal(result.code, 4);
});

test("timeline and check suites are read over every page", async () => {
  const clock = { now: START };
  const ghPages = (apiPath) => {
    if (apiPath.endsWith("/statuses")) {
      return [RABBIT_DONE];
    }
    if (apiPath.endsWith("/timeline")) {
      return [[request(PUSH + 5000)], [started(PUSH + 35_000)]];
    }
    if (apiPath.endsWith("/check-suites")) {
      return [
        { total_count: 2, check_suites: [suite(PUSH + 50_000)] },
        { total_count: 2, check_suites: [suite(PUSH)] }
      ];
    }
    return [[]];
  };
  const result = await pollReviews({
    sha: SHA,
    pr: "56",
    tries: 10,
    intervalMs: 30_000,
    ghPages,
    now: () => clock.now,
    sleep: async (ms) => {
      clock.now += ms;
    }
  });
  assert.equal(result.code, 1, result.message);
});

test("a check-suites page with no list or no page at all does not break the poll", async () => {
  const clock = { now: START };
  const ghPages = (apiPath) => {
    if (apiPath.endsWith("/statuses")) {
      return [RABBIT_DONE];
    }
    if (apiPath.endsWith("/timeline")) {
      return [[request(PUSH + 5000), started(PUSH + 35_000)]];
    }
    return apiPath.endsWith("/check-suites") ? [{ total_count: 0 }, null] : [[]];
  };
  const result = await pollReviews({
    sha: SHA,
    pr: "56",
    tries: 10,
    intervalMs: 30_000,
    ghPages,
    now: () => clock.now,
    sleep: async (ms) => {
      clock.now += ms;
    }
  });
  assert.equal(result.code, 1, result.message);
});

test("check runs are read over every page, and a page with no list or no page at all does not break the poll", async () => {
  const clock = { now: START };
  const ghPages = (apiPath) =>
    apiPath.endsWith("/check-runs")
      ? [{ total_count: 0 }, null, { total_count: 2, check_runs: [rabbitRun({ name: "CI" })] }, { total_count: 2, check_runs: [rabbitRun()] }]
      : [[]];
  const result = await pollReviews({
    sha: SHA,
    pr: "56",
    tries: 2,
    intervalMs: 30_000,
    skipCopilot: true,
    ghPages,
    now: () => clock.now,
    sleep: async (ms) => {
      clock.now += ms;
    }
  });
  assert.equal(result.code, 0, result.message);
});

test("a review and comments with no user are skipped", async () => {
  const ghost = (body) => ({ user: null, updated_at: at(START + 1000), body });
  const ghosts = {
    reviews: [{ user: null, commit_id: SHA }],
    comments: [ghost("Currently processing"), ghost("Review finished.")]
  };
  const done = await run({
    ...ghosts,
    reviews: [...ghosts.reviews, copilotReview()],
    statuses: RABBIT_DONE
  });
  assert.equal(done.code, 0, done.message);
  const pending = await run(ghosts, { tries: 2 });
  assert.equal(pending.code, 1);
  assert.equal(pending.message, "timed out; still pending: copilot, coderabbit");
});

test("a clean CodeRabbit review with only a check run ends the wait", async () => {
  const skippedFiles = { title: "Finished", summary: "Result: Success - Review completed. Files skipped from review: 1" };
  const noTitle = { title: null, summary: "Result: Success - Review completed" };
  // A whole summary as CodeRabbit sent it, with its run id and step table.
  const full = {
    title: "Finished",
    summary: [
      "Result: Success - Review completed",
      "Run ID: `d71b15b7-55e9-4532-9639-587a756f303a`",
      "",
      "| Step | Status | Time |",
      "| --- | --- | --- |",
      "| Prepare review scope | Completed | 6s 850ms |",
      "| Prepare repository workspace | Completed | 2ms |",
      "| Run analysis checks | Completed | 1m 31s 433ms |",
      "| Generate review feedback | Completed | 1m 23s 712ms |",
      "| Publish review results | Completed | 2s 196ms |",
      "| Time taken | | 3m 4s 195ms |"
    ].join("\n")
  };
  for (const runOfHead of [rabbitRun(), rabbitRun({ output: skippedFiles }), rabbitRun({ output: noTitle }), rabbitRun({ output: full })]) {
    const alone = await run({ "check-runs": [runOfHead] }, { skipCopilot: true });
    assert.equal(alone.code, 0, alone.message);
    assert.ok(alone.calls.includes(`repos/tmathura/copilot-plugin-cc/commits/${SHA}/check-runs`), alone.calls.join(" "));
  }
  const withCopilot = await run({ reviews: [copilotReview()], "check-runs": [rabbitRun()] });
  assert.equal(withCopilot.code, 0, withCopilot.message);
  const copilotPending = await run({ "check-runs": [rabbitRun()] }, { tries: 2 });
  assert.equal(copilotPending.message, "timed out; still pending: copilot");
});

const CARRIED = "Result: Success - Prior review carried forward";
const carriedRun = (overrides = {}) => rabbitRun({ output: { title: "Finished", summary: CARRIED }, ...overrides });

test("a CodeRabbit review that is carried forward to the head ends the wait", async () => {
  const withMore = { title: "Finished", summary: `${CARRIED}\nRun ID: \`d71b15b7\`` };
  for (const runOfHead of [carriedRun(), carriedRun({ output: withMore })]) {
    const result = await run({ "check-runs": [runOfHead] }, { skipCopilot: true, tries: 2 });
    assert.equal(result.code, 0, result.message);
  }
});

for (const [name, runOfHead] of [
  ["carried-forward words and a failure", carriedRun({ conclusion: "failure" })],
  ["carried-forward words and a neutral conclusion", carriedRun({ conclusion: "neutral" })],
  ["carried-forward words after other text", carriedRun({ output: { title: "Finished", summary: `Skipped. ${CARRIED}` } })],
  ["carried-forward words that end in a longer word", carriedRun({ output: { title: "Finished", summary: `${CARRIED}ed` } })],
  ["carried-forward words on a run in progress", carriedRun({ status: "in_progress" })],
  ["carried-forward words and a limit in the title", carriedRun({ output: { title: "Review limit reached", summary: CARRIED } })],
  ["carried-forward words and a limit in the summary", carriedRun({ output: { title: "Finished", summary: `${CARRIED}. Review rate limited` } })],
  // Each pause or limit text comes with the clean summary start, so NOT_REVIEWED decides.
  ["a paused title", rabbitRun({ output: { title: "Review paused", summary: `${CLEAN}` } })],
  ["a paused summary", rabbitRun({ output: { title: "Finished", summary: `${CLEAN}. Reviews paused` } })],
  ["a null title and a paused summary", rabbitRun({ output: { title: null, summary: `${CLEAN}. Reviews paused` } })],
  ["a rate-limited summary", rabbitRun({ output: { title: "Finished", summary: `${CLEAN}. Review rate limited` } })],
  ["a rate-limit-exceeded summary", rabbitRun({ output: { title: "Finished", summary: `${CLEAN}. Rate limit exceeded` } })],
  ["a limit-reached summary", rabbitRun({ output: { title: "Finished", summary: `${CLEAN}. Review limit reached` } })],
  ["a limit-reached title", rabbitRun({ output: { title: "Review limit reached", summary: CLEAN } })],
  // Only the summary start of a real clean review counts.
  ["a skipped review", rabbitRun({ output: { title: "Review skipped", summary: "Result: Success - Draft pull request" } })],
  ["the clean words only in the title", rabbitRun({ output: { title: CLEAN, summary: "" } })],
  ["the clean words after other text", rabbitRun({ output: { title: "Finished", summary: `Skipped. ${CLEAN}` } })],
  ["other words around 'review completed'", rabbitRun({ output: { title: "Finished", summary: "Result: Success - No review completed" } })],
  ["no output", rabbitRun({ output: undefined })],
  ["a null output", rabbitRun({ output: null })],
  ["a failure", rabbitRun({ conclusion: "failure" })],
  ["a neutral conclusion", rabbitRun({ conclusion: "neutral" })],
  ["a skipped conclusion", rabbitRun({ conclusion: "skipped" })],
  ["no conclusion", rabbitRun({ conclusion: null })],
  ["a run in progress", rabbitRun({ status: "in_progress", conclusion: null })],
  ["a run in progress that says success", rabbitRun({ status: "in_progress" })],
  ["another app", rabbitRun({ app: { slug: "github-actions" } })],
  ["no app", rabbitRun({ app: null })],
  ["another name", rabbitRun({ name: "CodeRabbit lint" })]
]) {
  test(`a CodeRabbit check run with ${name} does not end the wait`, async () => {
    const result = await run({ "check-runs": [runOfHead] }, { skipCopilot: true, tries: 2 });
    assert.equal(result.code, 1, result.message);
  });
}

test("a successful CodeRabbit check run does not end the wait while it is still processing", async () => {
  const processing = { user: { login: "coderabbitai[bot]" }, updated_at: at(START), body: "Currently processing new changes" };
  const result = await run({ comments: [processing], "check-runs": [rabbitRun()] }, { skipCopilot: true, tries: 2 });
  assert.equal(result.code, 1, result.message);
});

test("a CodeRabbit check run that shows on the second try ends the wait then", async () => {
  const result = await run({ "check-runs": (now) => (now > START ? [rabbitRun()] : []) }, { skipCopilot: true });
  assert.equal(result.code, 0, result.message);
  assert.equal(result.waited, 30_000);
  assert.equal(result.calls.filter((call) => call.endsWith("/check-runs")).length, 2);
});

for (const name of ["reviews", "comments", "statuses", "check-runs"]) {
  test(`a ${name} read that fails for 10 minutes exits 2`, async () => {
    const result = await run({ statuses: RABBIT_DONE, reviews: [copilotReview()], [name]: new Error("HTTP 502") });
    assert.equal(result.code, 2);
    assert.equal(result.message, "gh failed for 10 minutes: HTTP 502");
    assert.equal(result.waited, 600_000);
  });
}

test("a timeline or check-suites read that fails for 10 minutes exits 2", async () => {
  const timeline = await run({ statuses: RABBIT_DONE, timeline: new Error("HTTP 502") });
  assert.equal(timeline.code, 2);
  assert.equal(timeline.message, "gh failed for 10 minutes: HTTP 502");
  // The first read of the timeline comes 2 minutes after the start.
  assert.equal(timeline.waited, 720_000);
  const suites = await run({ statuses: RABBIT_DONE, "check-suites": new Error("HTTP 403") });
  assert.equal(suites.code, 2);
});

test("one failed read is tried again at the next interval and uses up no try", async () => {
  const result = await run(
    { statuses: (now) => (now === START ? new Error("HTTP 502") : RABBIT_DONE) },
    { skipCopilot: true, tries: 1 }
  );
  assert.equal(result.code, 0, result.message);
  assert.equal(result.waited, 30_000);
});

test("one failed timeline read is tried again, and the drop is then reported", async () => {
  const result = await run({
    statuses: RABBIT_DONE,
    timeline: (now) => (now === START + 120_000 ? new Error("HTTP 502") : [request(PUSH + 5000)]),
    "check-suites": [suite(PUSH)]
  });
  assert.equal(result.code, 4, result.message);
  assert.equal(result.waited, 150_000);
});

test("an outage that starts at the last try still gets its 10 minutes", async () => {
  const outage = (end) => ({
    statuses: (now) => {
      if (now === START) {
        return [];
      }
      return now < end ? new Error("HTTP 502") : RABBIT_DONE;
    }
  });
  const long = await run(outage(Infinity), { skipCopilot: true, tries: 2 });
  assert.equal(long.code, 2, long.message);
  assert.equal(long.waited, 630_000);
  const short = await run(outage(START + 600_000), { skipCopilot: true, tries: 2 });
  assert.equal(short.code, 0, short.message);
});

test("a check with no failure between two outages starts the 10 minutes again", async () => {
  const statuses = (now) => (now === START + 570_000 ? [] : new Error("HTTP 502"));
  const result = await run({ statuses }, { skipCopilot: true });
  assert.equal(result.code, 2, result.message);
  assert.equal(result.waited, 1_200_000);
});

test("the last wait of an outage ends at 10 minutes, also with a long interval", async () => {
  const result = await run({ reviews: new Error("HTTP 502") }, { intervalMs: 420_000 });
  assert.equal(result.code, 2, result.message);
  assert.equal(result.waited, 600_000);
});

test("calls that hang until they are cut off end the poll within 12 minutes of the first failure", async () => {
  const clock = { now: START };
  const result = await pollReviews({
    sha: SHA,
    pr: "56",
    tries: 60,
    intervalMs: 45_000,
    ghPages: () => {
      clock.now += 120_000;
      throw new Error("spawnSync gh ETIMEDOUT");
    },
    now: () => clock.now,
    sleep: async (ms) => {
      clock.now += ms;
    }
  });
  assert.equal(result.code, 2, result.message);
  // The first failure comes at 2 minutes. The last check starts 9 minutes after it and takes 2 minutes.
  assert.equal(clock.now - START, 780_000);
});

for (const [name, fields, end] of [
  ["exit status", { status: 1, signal: null }, "(exit status 1)"],
  ["signal", { status: null, signal: "SIGKILL", code: "ETIMEDOUT" }, "(signal SIGKILL)"],
  ["error code when it never started", { status: null, signal: null, code: "ENOENT" }, "(ENOENT)"]
]) {
  test(`exit 2 prints the last error of gh and its ${name}`, async () => {
    const reviews = (now) => (now < START + 600_000 ? new Error("HTTP 502") : Object.assign(new Error("last\n"), fields));
    const result = await run({ reviews });
    assert.equal(result.code, 2);
    assert.equal(result.message, `gh failed for 10 minutes: last ${end}`);
  });
}

test("a gh call that hangs is cut off", () => {
  assert.throws(
    () => runGh(["-e", "setTimeout(() => {}, 60_000)"], { command: process.execPath, timeout: 500 }),
    { code: "ETIMEDOUT", signal: "SIGKILL" }
  );
});

test("a limited CodeRabbit is reported although the timeline cannot be read", async () => {
  const result = await run({
    timeline: new Error("HTTP 502"),
    "check-runs": (now) => (now >= START + 120_000 ? [limitedRun()] : [])
  });
  assert.equal(result.code, 5, result.message);
  assert.equal(result.waited, 120_000);
});

test("finished reviewers skip the timeline and check-suites reads", async () => {
  const result = await run({
    reviews: [copilotReview()],
    statuses: RABBIT_DONE,
    timeline: new Error("not read"),
    "check-suites": new Error("not read")
  });
  assert.equal(result.code, 0);
  assert.ok(!result.calls.some((call) => /timeline|check-suites/.test(call)), result.calls.join(" "));
});

test("--no-copilot waits for CodeRabbit only and reads no timeline", async () => {
  const pending = await run({ timeline: new Error("not read") }, { skipCopilot: true, tries: 2 });
  assert.equal(pending.code, 1);
  assert.equal(pending.message, "timed out; still pending: coderabbit");
  assert.ok(!pending.calls.some((call) => /timeline|check-suites/.test(call)));
  const done = await run({ statuses: RABBIT_DONE }, { skipCopilot: true });
  assert.equal(done.code, 0);
});

for (const description of ["Review rate limited", "Review paused", "Rate limit exceeded", "Review limit reached"]) {
  test(`a CodeRabbit success status "${description}" is not a review of the head`, async () => {
    const result = await run({ statuses: [rabbitStatus(description)] }, { skipCopilot: true, tries: 2 });
    assert.equal(result.code, 1);
  });
}

test("a CodeRabbit success status that mentions skipped files ends the wait", async () => {
  const result = await run(
    { statuses: [rabbitStatus("Review completed. Files skipped from review: 1")] },
    { skipCopilot: true }
  );
  assert.equal(result.code, 0, result.message);
});

test("a CodeRabbit review completed after a rate limit ends the wait, in any order", async () => {
  const result = await run(
    { statuses: [rabbitStatus("Review rate limited"), rabbitStatus("Review completed")] },
    { skipCopilot: true }
  );
  assert.equal(result.code, 0);
});

test("a clean CodeRabbit check run with a rate-limited status ends the wait", async () => {
  const result = await run(
    { statuses: [rabbitStatus("Review rate limited")], "check-runs": [rabbitRun()] },
    { skipCopilot: true }
  );
  assert.equal(result.code, 0, result.message);
});

test("a CodeRabbit rate-limit comment does not end the wait", async () => {
  const result = await run(
    {
      statuses: [rabbitStatus("Review rate limited")],
      comments: [{ user: { login: "coderabbitai[bot]" }, updated_at: at(START + 1000), body: "Review limit reached" }]
    },
    { skipCopilot: true, tries: 2 }
  );
  assert.equal(result.code, 1);
});

test("limit: a CodeRabbit 'Review finished' from before the poll start does not end the wait", async () => {
  const finished = { user: { login: "coderabbitai[bot]" }, updated_at: at(START - 1000), body: "Review finished." };
  const before = await run({ comments: [finished] }, { skipCopilot: true, tries: 2 });
  assert.equal(before.code, 1);
  const after = await run(
    { comments: [{ ...finished, updated_at: at(START + 1000) }] },
    { skipCopilot: true, tries: 2 }
  );
  assert.equal(after.code, 0);
});

for (const [name, args] of [
  ["--no-coderabbit before the sha", ["--no-coderabbit", SHA, "56"]],
  ["--no-coderabbit before the pr", [SHA, "--no-coderabbit", "56"]],
  ["--no-copilot with --no-coderabbit", [SHA, "56", "--no-copilot", "--no-coderabbit"]],
  ["--no-coderabbit with --no-copilot", [SHA, "56", "--no-coderabbit", "--no-copilot"]]
]) {
  test(`poll-reviews rejects ${name} and names both options in the usage line`, () => {
    const result = poll(args);
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /^usage: .*\[--no-copilot \| --no-coderabbit\]/);
  });
}

test("poll-reviews takes --no-coderabbit after the pr, also between tries and interval, and twice", () => {
  const expected = { sha: SHA, pr: "56", tries: 3, intervalMs: 5000, skipCopilot: false, skipCodeRabbit: true };
  assert.deepEqual(parseArgs([SHA, "56", "3", "5", "--no-coderabbit"]), expected);
  assert.deepEqual(parseArgs([SHA, "56", "3", "--no-coderabbit", "5"]), expected);
  assert.deepEqual(parseArgs([SHA, "56", "--no-coderabbit", "3", "--no-coderabbit", "5"]), expected);
});

// The fields of the check run that CodeRabbit leaves when it has used up its reviews.
const limitedRun = (overrides = {}) =>
  rabbitRun({ conclusion: "neutral", output: { title: "Review rate limited", summary: "" }, ...overrides });
const PROCESSING = { user: { login: "coderabbitai[bot]" }, updated_at: at(START), body: "Currently processing new changes" };

test("--no-coderabbit ends the wait when Copilot has reviewed the head", async () => {
  const result = await run(
    { reviews: [copilotReview()], "check-runs": [limitedRun()] },
    { skipCodeRabbit: true }
  );
  assert.equal(result.code, 0, result.message);
  assert.equal(result.waited, 0);
});

test("--no-coderabbit still waits for a Copilot review of the head", async () => {
  const result = await run(
    { reviews: [copilotReview("b".repeat(40))], "check-runs": [limitedRun()] },
    { skipCodeRabbit: true, tries: 2 }
  );
  assert.equal(result.code, 1);
  assert.equal(result.message, "timed out; still pending: copilot");
});

test("--no-coderabbit still reports a dropped Copilot request", async () => {
  const result = await run(
    { timeline: [request(PUSH + 5000)], "check-suites": [suite(PUSH)], "check-runs": [limitedRun()] },
    { skipCodeRabbit: true }
  );
  assert.equal(result.code, 4);
  assert.equal(result.waited, 120_000);
});

for (const name of ["comments", "statuses", "check-runs"]) {
  test(`--no-coderabbit does not read the ${name}`, async () => {
    const result = await run({ reviews: [copilotReview()], [name]: new Error("HTTP 502") }, { skipCodeRabbit: true });
    assert.equal(result.code, 0, result.message);
    assert.ok(!result.calls.some((call) => call.endsWith(`/${name}`)), result.calls.join(" "));
  });
}

for (const [name, reviews] of [
  ["done", [copilotReview()]],
  ["pending", []]
]) {
  test(`a limited CodeRabbit ends the poll at once with Copilot ${name}`, async () => {
    const result = await run({ reviews, "check-runs": [limitedRun()] });
    assert.equal(result.code, 5, result.message);
    assert.equal(result.message, "coderabbit reached its review limit on this head");
    assert.equal(result.waited, 0);
  });

  test(`a CodeRabbit limit that shows during the poll ends it then with Copilot ${name}`, async () => {
    const result = await run({ reviews, "check-runs": (now) => (now > START ? [limitedRun()] : []) });
    assert.equal(result.code, 5, result.message);
    assert.equal(result.waited, 30_000);
  });
}

test("a CodeRabbit limit is reported before a dropped Copilot request", async () => {
  const result = await run({
    timeline: [request(PUSH + 5000)],
    "check-suites": [suite(PUSH)],
    "check-runs": (now) => (now >= START + 120_000 ? [limitedRun()] : [])
  });
  assert.equal(result.code, 5, result.message);
});

test("--no-copilot does not end on a CodeRabbit limit, and a later review ends the wait", async () => {
  const pending = await run({ "check-runs": [limitedRun()] }, { skipCopilot: true, tries: 2 });
  assert.equal(pending.code, 1);
  assert.equal(pending.message, "timed out; still pending: coderabbit");
  const done = await run(
    { "check-runs": (now) => [now > START ? rabbitRun() : limitedRun()] },
    { skipCopilot: true }
  );
  assert.equal(done.code, 0, done.message);
  assert.equal(done.waited, 30_000);
});

for (const [name, data] of [
  ["a run of another app", { "check-runs": [limitedRun({ app: { slug: "github-actions" } })] }],
  ["a run with another name", { "check-runs": [limitedRun({ name: "CodeRabbit lint" })] }],
  ["a limit that shows only as a commit status", { statuses: [rabbitStatus("Review rate limited")] }],
  ["a run with another title", { "check-runs": [limitedRun({ output: { title: "Review paused", summary: "" } })] }],
  ["a run with another conclusion", { "check-runs": [limitedRun({ conclusion: "failure" })] }],
  ["a run that is not completed", { "check-runs": [limitedRun({ status: "in_progress" })] }],
  ["a run with no output", { "check-runs": [limitedRun({ output: undefined })] }],
  ["a run with a null output", { "check-runs": [limitedRun({ output: null })] }],
  [
    "a limited run next to a run that is still going",
    { "check-runs": [limitedRun(), rabbitRun({ status: "in_progress", conclusion: null, output: null })] }
  ],
  ["a limited run while a comment says it is processing", { comments: [PROCESSING], "check-runs": [limitedRun()] }]
]) {
  test(`${name} is not a CodeRabbit limit`, async () => {
    const result = await run(data, { tries: 2 });
    assert.equal(result.code, 1, result.message);
    assert.equal(result.message, "timed out; still pending: copilot, coderabbit");
  });
}

test("a limited CodeRabbit run does not matter when CodeRabbit has reviewed the head", async () => {
  const pending = await run({ reviews: [rabbitReview()], "check-runs": [limitedRun()] }, { tries: 2 });
  assert.equal(pending.message, "timed out; still pending: copilot");
  const done = await run({ reviews: [rabbitReview(), copilotReview()], "check-runs": [limitedRun()] });
  assert.equal(done.code, 0, done.message);
});

// GitHub also makes a review with no body when CodeRabbit only answers in a thread.
const REPLY = { id: 71, in_reply_to_id: 70 };
const NEW_COMMENT = { id: 72 };
const readsReviewComments = (result) => result.calls.some((call) => /\/reviews\/\d+\/comments$/.test(call));

for (const body of ["", null]) {
  test(`a CodeRabbit review with only thread replies and the body ${JSON.stringify(body)} does not end the wait`, async () => {
    const result = await run(
      { reviews: [rabbitReview({ body })], "reviews/7/comments": [REPLY, REPLY] },
      { skipCopilot: true, tries: 2 }
    );
    assert.equal(result.code, 1, result.message);
    assert.equal(result.message, "timed out; still pending: coderabbit");
  });
}

test("a CodeRabbit review with no body and one new comment ends the wait", async () => {
  const result = await run(
    { reviews: [rabbitReview({ body: "" })], "reviews/7/comments": [REPLY, NEW_COMMENT] },
    { skipCopilot: true }
  );
  assert.equal(result.code, 0, result.message);
  assert.equal(result.waited, 0);
  assert.ok(readsReviewComments(result), result.calls.join(" "));
});

test("a CodeRabbit review with a body ends the wait, and its comments are not read", async () => {
  const result = await run(
    { reviews: [rabbitReview({ id: 6, body: "" }), rabbitReview()], "reviews/6/comments": [REPLY] },
    { skipCopilot: true }
  );
  assert.equal(result.code, 0, result.message);
  assert.ok(!readsReviewComments(result), result.calls.join(" "));
});

test("a CodeRabbit thread reply next to a clean check run ends the wait, and its comments are not read", async () => {
  const result = await run(
    { reviews: [rabbitReview({ body: "" })], "reviews/7/comments": [REPLY], "check-runs": [rabbitRun()] },
    { skipCopilot: true }
  );
  assert.equal(result.code, 0, result.message);
  assert.ok(!readsReviewComments(result), result.calls.join(" "));
});

test("a CodeRabbit thread reply next to a limited check run still reports the limit", async () => {
  const result = await run({
    reviews: [rabbitReview({ body: "" })],
    "reviews/7/comments": [REPLY],
    "check-runs": [limitedRun()]
  });
  assert.equal(result.code, 5, result.message);
});

test("of two CodeRabbit reviews with no body, the second one with a new comment ends the wait", async () => {
  const result = await run(
    {
      reviews: [rabbitReview({ body: "" }), rabbitReview({ id: 8, body: "" })],
      "reviews/7/comments": [REPLY],
      "reviews/8/comments": [NEW_COMMENT]
    },
    { skipCopilot: true }
  );
  assert.equal(result.code, 0, result.message);
  assert.ok(result.calls.some((call) => call.endsWith("/reviews/8/comments")), result.calls.join(" "));
});

test("a read of the comments of a CodeRabbit review that fails for 10 minutes exits 2", async () => {
  const result = await run(
    { reviews: [rabbitReview({ body: "" })], "reviews/7/comments": new Error("HTTP 502") },
    { skipCopilot: true }
  );
  assert.equal(result.code, 2, result.message);
  assert.equal(result.message, "gh failed for 10 minutes: HTTP 502");
});

// A second request, after the first one timed out; its poll starts 90 seconds later.
const RETRIGGER = PUSH + 1_900_000;
const AFTER_RETRIGGER = { start: RETRIGGER + 90_000, requestedAt: RETRIGGER };
const FIRST_REQUEST = {
  statuses: RABBIT_DONE,
  timeline: [request(PUSH + 5000), started(PUSH + 35_000)],
  "check-suites": [suite(PUSH)]
};

test("--requested-at: a dropped re-trigger is reported 2 minutes after it, not after the poll start", async () => {
  const result = await run(FIRST_REQUEST, AFTER_RETRIGGER);
  assert.equal(result.code, 4, result.message);
  assert.equal(result.waited, 30_000);
  assert.equal(
    result.message,
    `copilot dropped the request made at ${at(RETRIGGER)}: no copilot_work_started since then`
  );
  assert.ok(!result.calls.some((call) => call.endsWith("/check-suites")), result.calls.join(" "));
});

test("--requested-at: a review of the head from between the two requests ends the wait", async () => {
  const review = { ...copilotReview(), submitted_at: at(RETRIGGER - 10_000) };
  const result = await run({ ...FIRST_REQUEST, reviews: [review] }, AFTER_RETRIGGER);
  assert.equal(result.code, 0, result.message);
  assert.equal(result.waited, 0);
});

test("--requested-at: a start from the re-trigger on counts, and the timeline is then read no more", async () => {
  for (const startedAt of [RETRIGGER, RETRIGGER + 30_000]) {
    // The later request event is not used: only the given time counts.
    const timeline = [...FIRST_REQUEST.timeline, started(startedAt), request(RETRIGGER + 60_000)];
    const result = await run({ ...FIRST_REQUEST, timeline }, { ...AFTER_RETRIGGER, tries: 10 });
    assert.equal(result.code, 1, result.message);
    assert.equal(result.calls.filter((call) => call.endsWith("/timeline")).length, 1);
  }
});

test("poll-reviews takes --requested-at after the pr, also between tries and interval and with --no-coderabbit", () => {
  const value = "2026-10-26T18:00:00Z";
  const expected = { sha: SHA, pr: "56", tries: 3, intervalMs: 5000, skipCopilot: false, requestedAt: PUSH };
  assert.deepEqual(parseArgs([SHA, "56", "3", "5", "--requested-at", value]), expected);
  assert.deepEqual(parseArgs([SHA, "56", "3", "--requested-at", value, "5"]), expected);
  assert.deepEqual(parseArgs([SHA, "56", "--requested-at", value, "3", "--no-coderabbit", "5"]), {
    ...expected,
    skipCodeRabbit: true
  });
});

const REQUESTED = ["--requested-at", "2026-10-26T18:00:00Z"];
for (const [name, args] of [
  ["--requested-at with no value", [SHA, "56", "--requested-at"]],
  ["--requested-at with a flag as its value", [SHA, "56", "--requested-at", "--no-coderabbit"]],
  ["--requested-at with a date only", [SHA, "56", "--requested-at", "2026-10-26"]],
  ["--requested-at with no Z", [SHA, "56", "--requested-at", "2026-10-26T18:00:00"]],
  ["--requested-at with an offset", [SHA, "56", "--requested-at", "2026-10-26T18:00:00+00:00"]],
  ["--requested-at with milliseconds", [SHA, "56", "--requested-at", "2026-10-26T18:00:00.000Z"]],
  ["--requested-at with a date that does not exist", [SHA, "56", "--requested-at", "2026-02-30T18:00:00Z"]],
  ["--requested-at with an hour that does not exist", [SHA, "56", "--requested-at", "2026-10-26T25:00:00Z"]],
  ["--requested-at with a year of more than four digits", [SHA, "56", "--requested-at", "-000001-01-01T00:00:00Z"]],
  ["--requested-at before the sha", [...REQUESTED, SHA, "56"]],
  ["--requested-at before the pr", [SHA, ...REQUESTED, "56"]],
  ["--requested-at twice", [SHA, "56", ...REQUESTED, ...REQUESTED]],
  ["--requested-at with --no-copilot", [SHA, "56", ...REQUESTED, "--no-copilot"]]
]) {
  test(`poll-reviews rejects ${name} and names the option in the usage line`, () => {
    const result = poll(args);
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /^usage: .*\[--requested-at <yyyy-mm-ddThh:mm:ssZ>\]/);
  });
}
