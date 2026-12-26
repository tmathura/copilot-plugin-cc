// Count the review rounds and the findings of each reviewer, for one ticket or for all.
// Usage: node review-stats.mjs [<issue>] [--unknowns] [--ref <ref>]
// Without --ref it reads `main`, the open ticket branches (local and origin) and, with gh, the PRs. A branch
// whose ticket has its commit on main is not open. With --ref it reads that ref only, and never calls gh.
// It never reads the working tree.
// --unknowns: also list the open cases of each ticket: its findings with an unknown outcome, and the rounds
//   of a reviewer for which no record says how many findings there were.
// It prints counts, names and issue numbers only. Exit 0: done. Exit 2: bad arguments (prints the usage
// line), "git failed" or "gh failed".
//
// One source for each loop of a ticket, the first that exists, so nothing counts twice:
// - local rounds: review-rounds.md; the round commits of the branch; the squash commit on main (the round
//   commits in its text, or its `Review round` line);
// - online reviews: the PR rounds in the new form with the closing records; the `PR review` line, or the PR
//   rounds in the text of an older squash commit. When these name no count or no outcome for an online
//   reviewer, its reviews and threads on GitHub fill the gap.
//
// Limits:
// - A `Review round` line gives the number of rounds, and the counts and the verdict of the last one only.
//   So the approvals and findings of such a ticket are the least that there were.
// - An older record is prose. A count or a verdict that is not beside the name of its reviewer is not read,
//   and the round is an open case.
// - A finding that comes back in a later round counts in each round that raised it.
// - Plan review rounds do not count: only review-rounds.md has them.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  NAME,
  ONLINE,
  REVIEWERS,
  findingsIn,
  nameOf,
  namesOf,
  oldForm,
  outcomeOf,
  parseRecord,
  recordsInFile,
  toLines
} from "./review-records.mjs";

const USAGE = "usage: node review-stats.mjs [<issue>] [--unknowns] [--ref <ref>]";
const OWNER = "tmathura";
const REPO = `repos/${OWNER}/copilot-plugin-cc`;
const COLUMNS = {
  rounds: "rounds",
  approvals: "approvals",
  raised: "raised",
  fixed: "fixed",
  wrong: "rejected as wrong",
  other: "rejected, other reason",
  notApplied: "not applied",
  unknown: "unknown"
};
const LOGINS = {
  "Copilot (GitHub)": /^(?:Copilot|copilot-pull-request-reviewer)(?:\[bot\])?$/,
  CodeRabbit: /^coderabbitai(?:\[bot\])?$/
};
const LOCAL_ROUND = /^(?:Address|Record)\b(?!.*\bPR review round).*\breview round \d/;
const PR_ROUND = /\bPR review round \d/;
const APPROVED_ONLINE = /\bno (?:open issues|actionable comments)\b/i;
const ITEM_VERDICT =
  /^[\s:(]*(?:approve|skipped|not available|no (?:findings|comments|open issues|actionable comments)|\d+ (?:open )?findings?)\b/;
const SKIPPED = /\b(?:skipped|not available|unavailable|did not run|call failed)\b/i;
const WORDS = "zero one two three four five six seven eight nine ten eleven twelve".split(" ");
const NUMBER = `\\d+|${WORDS.join("|")}`;

const toNumber = (word) => (/^\d/.test(word) ? Number(word) : WORDS.indexOf(word.toLowerCase()));

function parseArgs(argv) {
  const options = { unknowns: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--unknowns") {
      options.unknowns = true;
    } else if (argv[i] === "--ref" && options.ref === undefined && /^[^-]/.test(argv[i + 1] ?? "")) {
      i += 1;
      options.ref = argv[i];
    } else if (/^[1-9]\d*$/.test(argv[i]) && options.issue === undefined) {
      options.issue = Number(argv[i]);
    } else {
      return null;
    }
  }
  return options;
}

// What the text beside a name says: a skip, an approval, and the counts, each undefined when it says none.
function readVerdict(text, online) {
  // In a PR round, "Copilot approved" is about Copilot CLI and the fixes of the round.
  const approval = online
    ? /(?:^|; )[\s:`(]*approve\b|\bno (?:open issues|actionable comments)\b/i
    : /(?:^|; )[\s:`(]*approved?\b/i;
  const says = { skipped: SKIPPED.test(text), approved: approval.test(text), inBoth: /\bin both\b/i.test(text) };
  const found =
    new RegExp(`\\b(${NUMBER}) (?:[a-z-]+ ){0,2}?(?:findings?|issues?)\\b( fixed\\b)?`, "i").exec(text) ??
    new RegExp(`\\breported (${NUMBER})\\b`, "i").exec(text);
  if (!found) {
    const none = /\bno (?:[a-z]+ ){0,2}(?:findings?|issues|comments|deviations)\b|\bnothing found\b/i.test(text);
    return { ...says, count: none ? 0 : undefined };
  }
  const count = toNumber(found[1]);
  const rest = text.slice(found.index + found[0].length);
  const part = (word, otherWord) => {
    const number = new RegExp(`\\b(${NUMBER}|all|both) (?:[a-z]+ )?${word}\\b`, "i").exec(rest)?.[1];
    if (number !== undefined) {
      return /^(?:all|both)$/i.test(number) ? count : toNumber(number);
    }
    return new RegExp(`\\b${word}\\b`, "i").test(rest) && !new RegExp(`\\b${otherWord}\\b`, "i").test(rest)
      ? count
      : undefined;
  };
  if (found[2]) {
    // "two findings fixed, one rejected" is three findings.
    const rejected = new RegExp(`\\b(${NUMBER}) rejected\\b`, "i").exec(rest)?.[1];
    const more = rejected === undefined ? 0 : toNumber(rejected);
    return { ...says, count: count + more, fixed: count, rejected: more };
  }
  return { ...says, count, fixed: part("fixed", "rejected"), rejected: part("rejected", "fixed") };
}

// The verdicts in a text, by reviewer. A name counts only where a statement can start. `inLine`: also after
// a comma, a colon or a bracket, as in the lines of a PR body.
function verdictsIn(text, online, inLine) {
  // "approve (Codex)" puts the verdict before the name.
  const source = text.replace(
    new RegExp(`(\\bapprove|\\bneeds-attention|\\bno [a-z ]+?) \\((${NAME}(?:, ${NAME})*)\\)`, "gi"),
    "$2 $1"
  );
  const marks = [...source.matchAll(new RegExp(NAME, "gi"))];
  const starts = inLine
    ? /(?:^|[\n.;:,(]|\band)\s*(?:the )?$/
    : /(?:^|\n|[.;]\s)\s*(?:- |confirmed: |Fixed \((?:all from )?)?$/;
  const texts = new Map();
  let joined = [];
  for (const [at, mark] of marks.entries()) {
    const before = source.slice(0, mark.index);
    if (joined.length === 0 && !starts.test(before)) {
      continue;
    }
    const end = marks[at + 1]?.index ?? source.length;
    const after = source.slice(mark.index + mark[0].length, end);
    // In prose a name can also start a sentence that is no verdict.
    if (!inLine && !/^\s*(?:[:(),]|and\b|approved?\b|reported\b|found\b|verdict\b|round\b|on\b)/.test(after)) {
      joined = [];
      continue;
    }
    joined.push(nameOf(source.slice(mark.index), online));
    if (at + 1 < marks.length && /^\s*(?:,|and|, and)\s*(?:the )?$/.test(after)) {
      continue;
    }
    // Only the first sentence is about the reviewer. A list item is most often a finding, not a verdict.
    const sentence = after.replace(/\s+/g, " ").split(/\.(?:\s|$)/, 1)[0];
    const isItem = !inLine && /(?:^|\n)(?:- |confirmed: ).*$/.test(before);
    const said = isItem && !ITEM_VERDICT.test(sentence) ? "" : sentence;
    const isOfFixes =
      /^ (?:rounds? )?on the(?:se)? (?:fix|change)|^ \(local/.test(sentence) || (online && joined.includes("Codex"));
    if (!isOfFixes) {
      for (const name of joined) {
        texts.set(name, [...(texts.get(name) ?? []), said]);
      }
    }
    joined = [];
  }
  return new Map([...texts].map(([name, parts]) => [name, readVerdict(parts.join("; "), online)]));
}

const emptyRow = () => Object.fromEntries(Object.keys(COLUMNS).map((column) => [column, 0]));

// The counts of one ticket. `open` is the number of rounds with no count.
function makeTicket() {
  const rows = new Map();
  const ticket = {
    rows,
    open: 0,
    row(name) {
      if (!rows.has(name)) {
        rows.set(name, emptyRow());
      }
      return rows.get(name);
    },
    addRounds(name, rounds, approvals, open) {
      const row = ticket.row(name);
      row.rounds += rounds;
      row.approvals += approvals;
      ticket.open += open;
    },
    addFindings(name, outcomes, count = 0) {
      const row = ticket.row(name);
      const raised = Math.max(count, outcomes.length);
      row.raised += raised;
      row.unknown += raised - outcomes.length;
      for (const outcome of outcomes) {
        row[outcome] += 1;
      }
    }
  };
  return ticket;
}

const outcomesOf = (findings, name) => findings.filter((found) => found.name === name).map(({ outcome }) => outcome);
const fixedTimes = (count) => Array(count).fill("fixed");
const allNames = (verdicts, findings) => new Set([...verdicts.keys(), ...findings.map(({ name }) => name)]);

// One round. `verdicts` has what it says of each reviewer, `findings` its lines. In the new form each
// finding has its line. An older record has a line only for a finding that was not fixed, and can name a
// reviewer only there.
function addRound(ticket, verdicts, findings, isNew) {
  for (const name of allNames(verdicts, findings)) {
    const outcomes = outcomesOf(findings, name);
    const said = verdicts.get(name) ?? (isNew || name === "unknown" ? undefined : { approved: false, skipped: false });
    if (said && !said.skipped) {
      const isOpen = !said.approved && said.count === undefined && !(isNew && outcomes.length > 0);
      ticket.addRounds(name, 1, said.approved ? 1 : 0, isOpen ? 1 : 0);
    }
    if (said?.count !== undefined && outcomes.length > said.count) {
      ticket.addFindings("unknown", outcomes.map(() => "unknown"));
    } else {
      ticket.addFindings(name, outcomes, said?.count);
    }
  }
}

// An older round has lines only for what was not fixed, so the rest of the count was fixed.
function addFixed(verdicts, findings) {
  const fixed = [...verdicts].flatMap(([name, said]) => {
    const rejected = Math.max(outcomesOf(findings, name).length, said.rejected ?? 0);
    const count = said.fixed ?? Math.max(0, (said.count ?? 0) - rejected);
    return fixedTimes(count).map((outcome) => ({ name, outcome }));
  });
  return [...findings, ...fixed];
}

function readOldRound(text, online) {
  const lines = toLines(text);
  const prose = lines.join("\n").replace(/^(?:\W*rejected:|Co-Authored-By:)(?:.+\n?)*/gim, "\n");
  return {
    verdicts: verdictsIn(prose, online, false),
    findings: findingsIn(lines, oldForm, online)
  };
}

function itemVerdicts(items, online) {
  const start = new RegExp(`^${NAME}`, "i");
  return new Map(
    items.map((item) => [nameOf(item, online) ?? "unknown", readVerdict(item.replace(start, ""), online)])
  );
}

// The local rounds of a list of round texts. Returns false when it has none.
function addLocalRounds(ticket, texts) {
  let hasRound = false;
  for (const text of texts) {
    const record = parseRecord(text);
    const { verdicts, findings } = record
      ? { verdicts: itemVerdicts(record.items, record.online), findings: record.findings }
      : readOldRound(text, false);
    const isLocal = (name) => !ONLINE.includes(name) && !(record?.online && name === "unknown");
    const mine = new Map([...verdicts].filter(([name]) => isLocal(name)));
    const all = record ? findings : addFixed(verdicts, findings);
    addRound(ticket, mine, all.filter(({ name }) => isLocal(name)), record !== null);
    hasRound = true;
  }
  return hasRound;
}

// The part of a PR body, or of a squash commit made from one, that a `Review rounds` heading starts.
function roundsSection(body) {
  const text = toLines(body).join("\n");
  const start = /^## Review rounds[ ]*$/m.exec(text);
  if (!start) {
    return "";
  }
  const section = text.slice(start.index + start[0].length);
  const end = section.search(/^## /m);
  // Undo the line wraps.
  return (end === -1 ? section : section.slice(0, end)).replace(/\n(?!\n|- |#|PR review:|Review round \()\s*/g, " ");
}

// The list after "Rejected findings:": list items, or entries one after the other on the line.
function readRejected(text, online) {
  const [inline, ...items] = text.split(/\n- /);
  const names = `${NAME}(?: \\([^)]*\\))?`;
  const start = new RegExp(`(?:^|[.;]\\s+|\\n)\\s*(?=${names}(?:(?:, and |, | and )${names})*:\\s)`, "gi");
  const starts = [...inline.matchAll(start)];
  const entries = starts.map((start, at) => inline.slice(start.index + start[0].length, starts[at + 1]?.index));
  return [...entries, ...items.map((item) => item.split("\n", 1)[0])].flatMap((entry) =>
    namesOf(entry, online).map((name) => ({ name, outcome: outcomeOf(entry) }))
  );
}

function splitLine(section, start) {
  const from = start.exec(section);
  if (!from) {
    return null;
  }
  const rest = section.slice(from.index + from[0].length);
  const end = rest.search(/^(?:PR review:|Review round \(|#)/m);
  const text = end === -1 ? rest : rest.slice(0, end);
  const split = /\brejected findings\b[^:.]*[:.]/i.exec(text);
  return {
    from,
    head: (split ? text.slice(0, split.index) : text).split(/[,;]? ended because\b/i, 1)[0],
    tail: split ? text.slice(split.index + split[0].length) : ""
  };
}

const roundsIn = (text) => toNumber(new RegExp(`\\b(${NUMBER}) rounds?\\b`, "i").exec(text)?.[1] ?? "1");

// The `Review round` line. Its list of rejected findings is about all rounds, the rest about the last one.
function addLocalLine(ticket, section) {
  const line = splitLine(section, /^Review round \(([^)]*)\):/m);
  if (!line) {
    return;
  }
  const rounds = roundsIn(line.head);
  const last = line.head.split(/\blast result:?/i).at(-1);
  const verdicts = verdictsIn(last.trim(), false, true);
  const findings = readRejected(line.tail, false);
  const listed = line.from[1].split(",").map((name) => nameOf(name, false)).filter((name) => name !== undefined);
  for (const name of new Set([...listed, ...allNames(verdicts, findings)])) {
    const said = verdicts.get(name) ?? { skipped: false, approved: false, count: undefined };
    const ran = (listed.includes(name) ? rounds : verdicts.has(name) ? 1 : 0) - (said.skipped ? 1 : 0);
    const isKnown = !said.skipped && (said.approved || said.count !== undefined);
    ticket.addRounds(name, ran, said.approved ? 1 : 0, ran - (isKnown ? 1 : 0));
    addTotal(ticket, name, said, outcomesOf(findings, name));
  }
}

// The count and the list can be about other rounds, so the larger one holds.
function addTotal(ticket, name, said, outcomes) {
  const count = said.count ?? 0;
  const fixed = said.fixed ?? Math.max(0, count - Math.max(outcomes.length, said.rejected ?? 0));
  ticket.addFindings(name, [...fixedTimes(fixed), ...outcomes], count);
}

// The rounds of the online reviewers in a PR body or in the text of an older squash commit, by reviewer:
// { rounds, approvals, open, count, fixed, rejected, outcomes }. `others` are findings of local reviewers.
function readOnline(body, section, blocks) {
  const found = new Map();
  const add = (name, rounds, open, said, outcomes) => {
    const sum = found.get(name) ?? { rounds: 0, approvals: 0, open: 0, outcomes: [] };
    const plus = (left, right) => (left === undefined && right === undefined ? undefined : (left ?? 0) + (right ?? 0));
    found.set(name, {
      rounds: sum.rounds + rounds,
      approvals: sum.approvals + (!said?.approved ? 0 : said.inBoth ? rounds : 1),
      open: sum.open + open,
      count: plus(sum.count, said?.count),
      fixed: plus(sum.fixed, said?.fixed),
      rejected: plus(sum.rejected, said?.rejected),
      outcomes: [...sum.outcomes, ...outcomes]
    });
  };
  const isKnown = (said) => said.approved || said.count !== undefined;
  const others = [];
  const addList = (findings) => {
    for (const finding of findings) {
      if (ONLINE.includes(finding.name)) {
        add(finding.name, 0, 0, undefined, [finding.outcome]);
      } else {
        others.push(finding);
      }
    }
  };

  const line = splitLine(section, /^PR review:/m);
  if (line) {
    // The line also tells of the local reviews of the fixes.
    const head = line.head
      .replace(/\([^()]*\b(?:Codex|code-review)\b[^()]*\)/g, "")
      .trim()
      .split(/(?<=\.)\s+(?=[A-Z`\d])/)
      .filter((sentence) => !/\bCodex\b|\blocal\b|code-review/.test(sentence))
      .join(" ");
    const [before, ...parts] = head.split(/(?:^|(?<=[.;]) )round \d+(?:, on [^:]*)?[:,]/i);
    const online = (text) => [...verdictsIn(text.trim(), true, true)].filter(([name]) => ONLINE.includes(name));
    if (parts.length > 0 && online(before).length === 0) {
      for (const [name, said] of parts.flatMap(online)) {
        const ran = said.skipped && !isKnown(said) ? 0 : 1;
        add(name, ran, isKnown(said) ? 0 : ran, said, []);
      }
    } else {
      const rounds = roundsIn(head);
      for (const [name, said] of online(head)) {
        const ran = !said.skipped ? rounds : isKnown(said) ? Math.max(1, rounds - 1) : 0;
        add(name, ran, said.count > 0 || said.inBoth ? 0 : ran - (ran > 0 && isKnown(said) ? 1 : 0), said, []);
      }
    }
    addList(readRejected(line.tail, true));
  } else {
    for (const block of blocks) {
      const { verdicts, findings } = readOldRound(block, true);
      for (const name of allNames(verdicts, findings)) {
        const said = verdicts.get(name) ?? { approved: false };
        if (ONLINE.includes(name)) {
          const ran = said.skipped && !isKnown(said) ? 0 : 1;
          add(name, ran, isKnown(said) ? 0 : ran, said, []);
        }
      }
      addList(findings);
    }
  }
  return { found, others };
}

// The commits in the text of a squash commit made from commit messages: `{ subject, body }`.
function squashedCommits(body, issue) {
  const [, ...parts] = `\n${toLines(body).join("\n")}`.split(new RegExp(`\\n\\* \\[#${issue}\\] `));
  return parts.map((part) => ({ subject: part.split("\n", 1)[0], body: part.slice(part.indexOf("\n") + 1) }));
}

// An older PR round is a commit of its own, or a part of another commit that starts with its number.
function onlineBlocks(commits) {
  return commits.flatMap(({ subject, body }) => {
    const start = PR_ROUND.test(subject) ? 0 : body.search(/^PR review round \d/m);
    return start === -1 || LOCAL_ROUND.test(subject)
      ? []
      : body
          .slice(start)
          .replace(/^PR review round \d+(?: \([^)]*\))?[.:]?\s*/gm, "\0")
          .split("\0")
          .filter((text) => text.trim());
  });
}

// The outcome that a reply of the owner gives, or undefined.
function replyOutcome(text) {
  // The first word decides: a reply can go on about a rejected call, or a fix in another place.
  const said = /\breject(?:ed)?\b|(?<!\bnot )\bfixed\b|\b(?=[0-9a-f]*\d)[0-9a-f]{7,40}\b/i.exec(text)?.[0];
  return said === undefined ? undefined : /^reject/i.test(said) ? outcomeOf(text) : "fixed";
}

function readPull(pr, gh) {
  const read = (apiPath) => gh(`${REPO}/${apiPath}`).flat();
  const reviews = read(`pulls/${pr}/reviews`);
  const threads = read(`pulls/${pr}/comments`);
  const replies = [...threads, ...read(`issues/${pr}/comments`)].filter((comment) => comment.user?.login === OWNER);
  return (name) => {
    const isMine = (item) => LOGINS[name].test(item.user?.login ?? "");
    const opened = threads.filter((comment) => !comment.in_reply_to_id && isMine(comment));
    // GitHub also makes a review with no text when a reviewer only answers in a thread.
    const real = reviews.filter(
      (review) => isMine(review) && (review.body || opened.some((comment) => comment.pull_request_review_id === review.id))
    );
    const clean = real.filter((review) => APPROVED_ONLINE.test(review.body ?? ""));
    const outcomes = opened.map(({ id }) =>
      replies
        .filter((reply) => reply.in_reply_to_id === id || new RegExp(`\\bdiscussion_r${id}\\b`).test(reply.body ?? ""))
        .map((reply) => replyOutcome(reply.body ?? ""))
        .findLast((outcome) => outcome !== undefined)
    );
    return {
      rounds: new Set(real.map((review) => review.commit_id)).size,
      approvals: new Set(clean.map((review) => review.commit_id)).size,
      count: opened.length,
      fixed: outcomes.filter((outcome) => outcome === "fixed").length,
      outcomes: outcomes.filter((outcome) => outcome !== undefined && outcome !== "fixed")
    };
  };
}

function addOnline(ticket, found, pr, gh) {
  let pull;
  for (const name of ONLINE) {
    let said = found.get(name);
    const hasOutcome = said?.fixed !== undefined || said?.rejected !== undefined || said?.outcomes.length > 0;
    const isOnlyListed = said?.rounds === 0 && said.outcomes.length > 0;
    const isGap = !said || said.open > 0 || isOnlyListed || (said.count > 0 && !hasOutcome);
    if (isGap && gh && pr !== undefined) {
      pull ??= readPull(pr, gh);
      const seen = pull(name);
      const outcomes = said && said.outcomes.length >= seen.outcomes.length ? said.outcomes : seen.outcomes;
      said = {
        rounds: Math.max(said?.rounds ?? 0, seen.rounds),
        approvals: Math.max(said?.approvals ?? 0, seen.approvals),
        open: 0,
        // A finding in the text of a review has no thread, so the records can have more.
        count: Math.max(said?.count ?? 0, seen.count, seen.fixed + outcomes.length),
        fixed: Math.max(said?.fixed ?? 0, seen.fixed),
        rejected: said?.rejected,
        outcomes
      };
    }
    if (said) {
      ticket.addRounds(name, said.rounds, said.approvals, said.open);
      if (said.open === 0 && said.count !== undefined && (said.fixed ?? 0) + said.outcomes.length > said.count) {
        ticket.addFindings("unknown", [], (said.fixed ?? 0) + said.outcomes.length);
      } else {
        addTotal(ticket, name, said, said.outcomes);
      }
    }
  }
}

function countTicket({ issue, files, branchRounds, pulls }, gh) {
  const ticket = makeTicket();
  const hasRounds = addLocalRounds(ticket, files.length > 0 ? files : branchRounds);
  const records = (files.length > 0 ? files : branchRounds).map(parseRecord).filter((record) => record?.online);
  const isOnline = (name) => ONLINE.includes(name) || name === "unknown";
  let hasOnline = false;
  for (const { items, findings } of records) {
    const verdicts = new Map([...itemVerdicts(items, true)].filter(([name]) => isOnline(name)));
    const mine = findings.filter(({ name }) => isOnline(name));
    hasOnline ||= verdicts.size > 0 || mine.length > 0;
    addRound(ticket, verdicts, mine, true);
  }
  for (const { pr, body, isExport } of pulls) {
    const section = roundsSection(body);
    const commits = squashedCommits(body, issue);
    const localRounds = commits.filter(({ subject }) => LOCAL_ROUND.test(subject));
    const useSquash = !hasRounds;
    if (useSquash && localRounds.length > 0) {
      addLocalRounds(ticket, localRounds.map((commit) => commit.body));
    } else if (useSquash) {
      addLocalLine(ticket, section);
    }
    const closings = [...section.matchAll(/^### .* closing review \([^()]*\): (.*)$/gm)].map((match) => match[1]);
    for (const closing of closings) {
      addRound(ticket, itemVerdicts([closing], true), [], true);
    }
    const { found, others } = readOnline(body, section, onlineBlocks(commits));
    if (closings.length === 0 && (!hasOnline || isExport)) {
      addOnline(ticket, found, pr, gh);
    }
    if (useSquash) {
      for (const { name, outcome } of others) {
        ticket.addFindings(name, [outcome]);
      }
    }
  }
  return ticket;
}

function readTickets({ issue: wanted, ref }, git, gh) {
  const tickets = new Map();
  const ticketOf = (issue) => {
    if (!tickets.has(issue)) {
      tickets.set(issue, { issue, files: [], branchRounds: [], pulls: [] });
    }
    return tickets.get(issue);
  };
  const isWanted = (issue) => wanted === undefined || issue === wanted;
  const addPull = (title, pr, body) => {
    const issue = Number(/^\[#(\d+)\] /.exec(title)?.[1]);
    if (issue && isWanted(issue)) {
      ticketOf(issue).pulls.push({ pr, body, isExport: /^\[#\d+\] Export the history of /.test(title) });
    }
  };
  // NUL cannot stand in a commit message. A signature check would print its text between the fields.
  const log = (...range) => {
    const options = ["-z", "--first-parent", "--no-merges", "--format=%s%x00%b"];
    const fields = git("-c", "log.showSignature=false", "log", ...options, ...range, "--").split("\0");
    return Array.from({ length: Math.floor(fields.length / 2) }, (_, at) => ({
      subject: fields[2 * at],
      body: fields[2 * at + 1]
    }));
  };
  const readFiles = (commit, only) => {
    const folders = [".specify/bugs", ".specify/specs"];
    const paths = git("ls-tree", "-r", "-z", "--name-only", "--full-tree", commit, "--", ...folders).split("\0");
    for (const file of paths) {
      const issue = Number(/^\.specify\/(?:bugs|specs)\/(\d+)-[^/]+\/review-rounds\.md$/.exec(file)?.[1]);
      if (issue && isWanted(issue) && (only === undefined || issue === only)) {
        const rounds = recordsInFile(git("cat-file", "blob", `${commit}:${file}`)).flatMap((record) => {
          const subject = /^\* \[#\d+\] (.*)/.exec(record)?.[1];
          const isRound = subject === undefined ? parseRecord(record) !== null : LOCAL_ROUND.test(subject);
          return isRound ? [subject === undefined ? record : record.slice(record.indexOf("\n") + 1)] : [];
        });
        // A copy of the file on another branch has the same records.
        ticketOf(issue).files = [...new Set([...ticketOf(issue).files, ...rounds])];
      }
    }
  };

  const base = git("rev-parse", "--verify", "--end-of-options", `${ref ?? "main"}^{commit}`).trim();
  readFiles(base);
  for (const { subject, body } of log(base)) {
    const pr = /\(#(\d+)\)$/.exec(subject)?.[1];
    addPull(subject, pr, body);
  }
  if (ref !== undefined) {
    return [...tickets.values()];
  }

  for (const name of git("for-each-ref", "--format=%(refname)", "refs/heads", "refs/remotes/origin").split(/\r?\n/)) {
    const issue = Number(/^refs\/(?:heads|remotes\/origin)\/[^/]+\/(\d+)-/.exec(name)?.[1]);
    const isMerged = tickets.get(issue)?.pulls.some(({ isExport }) => !isExport);
    if (issue && isWanted(issue) && !isMerged) {
      readFiles(name, issue);
      const start = `[#${issue}] `;
      const rounds = log(`${base}..${name}`)
        .filter(({ subject }) => subject.startsWith(start))
        .map(({ subject, body }) => ({ subject: subject.slice(start.length), body }))
        .filter(({ subject, body }) => LOCAL_ROUND.test(subject) || (PR_ROUND.test(subject) && parseRecord(body)));
      // A rebased or pushed copy of a round has the same text.
      const texts = rounds.map(({ subject, body }) => (parseRecord(body) ? body : `${subject}\n${body}`).trim());
      ticketOf(issue).branchRounds = [...new Set([...ticketOf(issue).branchRounds, ...texts])];
    }
  }
  for (const pull of gh(`${REPO}/pulls?state=open`).flat()) {
    addPull(pull.title, pull.number, pull.body ?? "");
  }
  return [...tickets.values()];
}

function table(rows) {
  const widths = rows[0].map((_, at) => Math.max(...rows.map((row) => String(row[at]).length)));
  return rows.map((row) =>
    row.map((cell, at) => (at === 0 ? String(cell).padEnd(widths[at]) : String(cell).padStart(widths[at]))).join("  ")
  );
}

class ToolError extends Error {}

function guard(tool, call) {
  return (...args) => {
    try {
      return call(...args);
    } catch {
      // The error can hold text of GitHub.
      throw new ToolError(`${tool} failed`);
    }
  };
}

/** @type {import("node:child_process").ExecFileSyncOptionsWithStringEncoding} */
const runOptions = {
  encoding: "utf8",
  maxBuffer: 256 * 1024 * 1024,
  stdio: ["ignore", "pipe", "pipe"],
  windowsHide: true
};
const ghPages = (apiPath) =>
  JSON.parse(execFileSync("gh", ["api", apiPath, "--paginate", "--slurp"], { ...runOptions, timeout: 120_000 }));

export function reviewStats(argv, options = {}) {
  const { cwd = process.cwd(), gh = ghPages, log = console.log, logError = console.error } = options;
  const wanted = parseArgs(argv);
  if (!wanted) {
    logError(USAGE);
    return 2;
  }
  const git = guard("git", (...args) => execFileSync("git", args, { ...runOptions, cwd }));
  const readGh = wanted.ref === undefined ? guard("gh", gh) : undefined;
  try {
    const tickets = readTickets(wanted, git, readGh).map((sources) => ({
      issue: sources.issue,
      ...countTicket(sources, readGh)
    }));
    const lines = [...REVIEWERS, "unknown"].map((name) => {
      const rows = tickets.flatMap(({ rows: all }) => all.get(name) ?? []);
      return [name, ...Object.keys(COLUMNS).map((column) => rows.reduce((sum, row) => sum + row[column], 0))];
    });
    const shown = lines.filter(([, ...cells]) => cells.some((cell) => cell > 0));
    log(table([["reviewer", ...Object.values(COLUMNS)], ...shown]).join("\n"));
    if (wanted.unknowns) {
      const unknownOf = (rows) => [...rows.values()].reduce((sum, row) => sum + row.unknown, 0);
      const open = tickets
        .map(({ issue, rows, open: rounds }) => [issue, unknownOf(rows), rounds])
        .filter(([, findings, rounds]) => findings + rounds > 0)
        .sort(([left], [right]) => left - right)
        .map(([issue, ...cells]) => [`#${issue}`, ...cells]);
      log(`\n${table([["ticket", "unknown findings", "rounds with no count"], ...open]).join("\n")}`);
    }
    return 0;
  } catch (error) {
    if (!(error instanceof ToolError)) {
      throw error;
    }
    logError(error.message);
    return 2;
  }
}

const entry = process.argv[1];
if (entry && fs.realpathSync(entry) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  process.exitCode = reviewStats(process.argv.slice(2));
}
