import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

import { reviewStats } from "../.claude/skills/workflow-common/review-stats.mjs";
import { git, initGitRepo, makeTempDir, run } from "./helpers.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(ROOT, ".claude", "skills", "workflow-common", "review-stats.mjs");
const COPILOT = "copilot-pull-request-reviewer[bot]";
const RABBIT = "coderabbitai[bot]";

function makeRepo() {
  const repo = makeTempDir("review-stats-");
  initGitRepo(repo);
  git(repo, "commit", "--allow-empty", "-m", "base");
  return repo;
}

// --cleanup=verbatim keeps the message byte for byte, so CR and `#` lines reach git.
function commit(repo, message) {
  const result = run("git", ["commit", "--allow-empty", "--cleanup=verbatim", "-F", "-"], { cwd: repo, input: message });
  assert.equal(result.status, 0, result.stderr);
}

function writeRounds(repo, folder, ...records) {
  const dir = path.join(repo, ".specify", folder);
  fs.mkdirSync(dir, { recursive: true });
  const entries = records.map((record) => `### ${record.split("\n")[0]}\n\n\`\`\`text\n${record}\n\`\`\`\n`);
  fs.writeFileSync(path.join(dir, "review-rounds.md"), `# Review rounds\n\n## Code review rounds\n\n${entries.join("\n")}`);
  git(repo, "add", ".specify");
}

const squash = (issue, pr, ...rounds) =>
  `[#${issue}] Change a thing (#${pr})\n\n## Change\nCodex: approve.\n\n## Review rounds\n${rounds.join("\n")}\n\n## State\nNothing is left open.\n`;

// A fake `gh api --paginate --slurp`. Each value is a list of pages; an unknown path has one empty page.
function fakeGh(data = {}) {
  const calls = [];
  const gh = (apiPath) => {
    const key = apiPath.replace("repos/tmathura/copilot-plugin-cc/", "");
    calls.push(key);
    return data[key] ?? [[]];
  };
  return { gh, calls };
}

const COLUMNS = ["rounds", "approvals", "raised", "fixed", "wrong", "other", "notApplied", "unknown"];

function stats(repo, args = ["--ref", "HEAD"], gh = () => assert.fail("gh must not be called")) {
  const out = [];
  const err = [];
  const code = reviewStats(args, { cwd: repo, gh, log: (line) => out.push(line), logError: (line) => err.push(line) });
  const text = out.join("\n");
  const rows = Object.fromEntries(
    text
      .split("\n\n")[0]
      .split("\n")
      .slice(1)
      .map((line) => line.trim().split(/ {2,}/))
      .map(([name, ...cells]) => [name, cells.map(Number)])
  );
  for (const [name, [, , raised, ...outcomes]] of Object.entries(rows)) {
    assert.equal(outcomes.reduce((sum, count) => sum + count, 0), raised, `the outcomes of ${name} add up`);
  }
  return { code, text, err: err.join("\n"), rows };
}

function assertRow(rows, name, expected) {
  assert.ok(rows[name], `no row for ${name}: ${JSON.stringify(rows)}`);
  assert.deepEqual(rows[name], COLUMNS.map((column) => expected[column] ?? 0), name);
}

const ROUND_1 = [
  "Code review round 1 (2026-12-20, head 0123abc): Codex needs-attention, 4 findings; Copilot CLI needs-attention, 2 findings; docs check approve; code-review: skipped, not available",
  "",
  "fixed: Codex: the lock leaks",
  "",
  "rejected: Codex: the name is odd: wording only: it matches its file",
  "",
  "rejected: Codex: a read can fail: wrong: the caller checks it",
  "",
  "not applied: Codex: a test is slow: the owner's choice",
  "",
  "fixed: Copilot CLI: the first half",
  "",
  "rejected: Copilot CLI: the second half (part of the finding above): by design: one file is enough",
  "",
  "repeat: Copilot CLI: a page is long: same reason as round 0: by design: easier to find"
].join("\n");
const ROUND_2 = "Code review round 2 (2026-12-20, head 1123abc): Codex approve; Copilot CLI approve; docs check verdict unknown";
const PR_ROUND = [
  "PR review round 1 (2026-12-21, head 2123abc): Copilot (GitHub) 1 finding (review 11); CodeRabbit no actionable comments (review 12); Codex approve",
  "",
  "fixed: Copilot (GitHub): a missing word"
].join("\n");

function assertNewForm(rows) {
  assertRow(rows, "Codex", { rounds: 2, approvals: 1, raised: 4, fixed: 1, wrong: 1, other: 1, notApplied: 1 });
  assertRow(rows, "Copilot CLI", { rounds: 2, approvals: 1, raised: 2, fixed: 1, other: 1 });
  assertRow(rows, "docs check", { rounds: 2, approvals: 1 });
  assert.equal(rows["code-review"], undefined, "a skipped reviewer has no round");
  assert.equal(rows.unknown, undefined);
}

test("review-stats counts the entries of a record file in the new form", () => {
  const repo = makeRepo();
  writeRounds(repo, "bugs/007-a-bug", ROUND_1, ROUND_2);
  commit(repo, "[#7] Fix a bug (#8)\n");
  const { code, rows } = stats(repo);
  assert.equal(code, 0);
  assertNewForm(rows);
});

test("review-stats counts the round commits of an open branch, also with CRLF, and a pushed copy once", () => {
  const repo = makeRepo();
  git(repo, "checkout", "-b", "bugfix/7-a-bug");
  commit(repo, `[#7] Address review round 1\n\n${ROUND_1}\n`.replace(/\n/g, "\r\n"));
  commit(repo, `[#7] Address review round 2\n\n${ROUND_2}\n`);
  commit(repo, `[#9] Address review round 1\n\n${ROUND_2}\n`);
  git(repo, "update-ref", "refs/remotes/origin/bugfix/7-a-bug", "HEAD");
  git(repo, "checkout", "main");
  assertNewForm(stats(repo, [], fakeGh().gh).rows);
});

test("review-stats counts a ticket with a record file, round commits and a squash line once", () => {
  const repo = makeRepo();
  git(repo, "checkout", "-b", "feature/7-a-thing");
  writeRounds(repo, "specs/007-a-thing", ROUND_1, ROUND_2);
  commit(repo, `[#7] Address review round 1\n\n${ROUND_1}\n`);
  git(repo, "checkout", "main");
  writeRounds(repo, "specs/007-a-thing", ROUND_1, ROUND_2);
  commit(
    repo,
    squash(
      7,
      8,
      "Review round (`code-review`, Codex, Copilot CLI): 2 rounds, last result Codex `approve`, Copilot CLI `approve`. Rejected findings:",
      "- Codex: the name is odd: it matches its file"
    )
  );
  const gh = fakeGh();
  assertNewForm(stats(repo, [], gh.gh).rows);
});

test("review-stats leaves out the branch of a merged ticket", () => {
  const repo = makeRepo();
  git(repo, "checkout", "-b", "feature/7-a-thing");
  commit(repo, `[#7] Address review round 1\n\n${ROUND_1}\n`);
  git(repo, "checkout", "main");
  commit(repo, squash(7, 8, "Review round (Codex): 3 rounds, last result Codex `approve`. Rejected findings: none."));
  const { rows } = stats(repo, [], fakeGh().gh);
  assert.deepEqual(Object.keys(rows), ["Codex"]);
  assertRow(rows, "Codex", { rounds: 3, approvals: 1 });
});

test("review-stats counts online items of new records and closing records, not also the PR review line", () => {
  const repo = makeRepo();
  writeRounds(repo, "bugs/007-a-bug", ROUND_2, PR_ROUND);
  commit(
    repo,
    squash(
      7,
      8,
      "PR review: 2 rounds, Copilot (GitHub): no open issues; CodeRabbit: no actionable comments. Rejected findings: none.",
      "### Copilot (GitHub) closing review (2026-12-21, head 3123abc): Copilot (GitHub) no open issues (review 13)"
    )
  );
  const { gh, calls } = fakeGh();
  const { rows } = stats(repo, [], gh);
  assert.deepEqual(calls, ["pulls?state=open"]);
  assertRow(rows, "Copilot (GitHub)", { rounds: 2, approvals: 1, raised: 1, fixed: 1 });
  assertRow(rows, "CodeRabbit", { rounds: 1, approvals: 1 });
  assertRow(rows, "Codex", { rounds: 2, approvals: 2 });
});

test("review-stats works out fixed findings of old round commits from the counts", () => {
  const repo = makeRepo();
  commit(
    repo,
    [
      "[#7] Change a thing (#8)",
      "",
      "* [#7] Address review round 1",
      "",
      "Codex: approve. Copilot: 1 finding, rejected. code-review: 5 findings.",
      "Docs check: no deviations found.",
      "",
      "rejected: Copilot: a dangling ref: it is so on main",
      "",
      "rejected: code-review: a name: it is fine,",
      "and long.",
      "",
      "* [#7] Address review round 2",
      "",
      "Codex and Copilot approved with no findings. code-review reported two",
      "findings, both fixed.",
      "",
      "Co-Authored-By: Someone <someone@example.com>"
    ].join("\n")
  );
  const { rows } = stats(repo);
  assertRow(rows, "Codex", { rounds: 2, approvals: 2 });
  assertRow(rows, "Copilot CLI", { rounds: 2, approvals: 1, raised: 1, unknown: 1 });
  assertRow(rows, "code-review", { rounds: 2, raised: 7, fixed: 6, unknown: 1 });
  assertRow(rows, "docs check", { rounds: 1 });
});

test("review-stats reads the PR rounds in the text of an old squash commit, without the reviews of the fixes", () => {
  const repo = makeRepo();
  commit(
    repo,
    [
      "[#7] Change a thing (#8)",
      "",
      "* [#7] Address review round 1",
      "",
      "- code-review: a skipped file: fixed.",
      "",
      "rejected: Codex: a: b",
      "",
      "Copilot: approve.",
      "",
      "* [#7] Address PR review round 1",
      "",
      "Copilot: not available for this head (request dropped twice).",
      "CodeRabbit: 2 findings, 1 fixed.",
      "Codex and Copilot on the fixes: both approve.",
      "",
      "rejected: CodeRabbit: c: d",
      "",
      "* [#7] Fix a test",
      "",
      "PR review round 2 (head 0123abc). Copilot: no open issues.",
      "CodeRabbit: no actionable comments. Codex and Copilot approved the fix."
    ].join("\n")
  );
  const { rows } = stats(repo);
  assertRow(rows, "code-review", { rounds: 1 });
  assertRow(rows, "Codex", { rounds: 1, raised: 1, unknown: 1 });
  assertRow(rows, "Copilot CLI", { rounds: 1, approvals: 1 });
  assertRow(rows, "Copilot (GitHub)", { rounds: 1, approvals: 1 });
  assertRow(rows, "CodeRabbit", { rounds: 2, approvals: 1, raised: 2, fixed: 1, unknown: 1 });
});

test("review-stats reads an old and a new round of one branch", () => {
  const repo = makeRepo();
  git(repo, "checkout", "-b", "feature/7-a-thing");
  commit(repo, "[#7] Address review round 1\n\nCodex: 2 findings, 1 fixed.\n\nrejected: Codex: x: y\n");
  commit(repo, `[#7] Address review round 2\n\n${ROUND_2}\n`);
  git(repo, "checkout", "main");
  const { rows } = stats(repo, ["7"], fakeGh().gh);
  assertRow(rows, "Codex", { rounds: 2, approvals: 1, raised: 2, fixed: 1, unknown: 1 });
});

test("review-stats puts an entry with no reviewer and a count that does not work out in the row unknown", () => {
  const repo = makeRepo();
  git(repo, "checkout", "-b", "feature/7-a-thing");
  commit(
    repo,
    "[#7] Address review round 1\n\nCodex: 1 finding. Copilot: approve.\n\nrejected: a: b\n\nrejected: Codex: c: d\n\nrejected: Codex: e: f\n"
  );
  git(repo, "checkout", "main");
  const { rows, text } = stats(repo, ["--unknowns"], fakeGh().gh);
  assertRow(rows, "Codex", { rounds: 1 });
  assertRow(rows, "unknown", { raised: 3, unknown: 3 });
  assert.match(text, /^#7 +3 +0$/m);
});

const OLD_LINES = [
  "Review round (`code-review`, Codex, Copilot): 2 rounds, last result `code-review` no findings, Codex `needs-attention` (2 findings, 1 fixed), Copilot `approve`, ended because no finding changed a requirement or a contract. Rejected findings:",
  "- Codex: a retry can pass the limit: `main` does the same.",
  "PR review: 2 rounds. Round 1: Copilot 4 findings (3 fixed, 1 rejected); CodeRabbit: not available for 71c14c8 (review limit reached). Round 2: Copilot no open issues, CodeRabbit no actionable comments. The local round on the fixes: Codex one finding, fixed, Copilot `approve`. Rejected findings:",
  "- Copilot: two sessions at once: not asked.",
  "- Copilot (local round): the hash has no name: the record has it."
];

test("review-stats keeps both Copilots apart in the lines of a squash commit, and skips a skipped reviewer", () => {
  const repo = makeRepo();
  commit(repo, squash(7, 8, ...OLD_LINES).replace(/\n/g, "\r\n"));
  const { rows, text } = stats(repo, ["--ref", "HEAD", "--unknowns"]);
  assertRow(rows, "Codex", { rounds: 2, raised: 2, fixed: 1, unknown: 1 });
  assertRow(rows, "Copilot CLI", { rounds: 2, approvals: 1, raised: 1, unknown: 1 });
  assertRow(rows, "code-review", { rounds: 2 });
  assertRow(rows, "Copilot (GitHub)", { rounds: 2, approvals: 1, raised: 4, fixed: 3, unknown: 1 });
  assertRow(rows, "CodeRabbit", { rounds: 1, approvals: 1 });
  // One round each of Codex, Copilot CLI and code-review has no count in the line.
  assert.match(text, /^#7 +3 +3$/m);
});

test("review-stats asks gh for no review when the PR review line has it all, and the end of a loop is no approval", () => {
  const repo = makeRepo();
  commit(
    repo,
    squash(
      7,
      8,
      "Review round (Codex): 1 round, last result needs-attention (Codex), ended because no finding changed a contract. Rejected findings: none.",
      "PR review: 1 round, no open issues (Copilot). CodeRabbit: 2 minor findings, both rejected. Rejected findings: CodeRabbit: x: y; CodeRabbit: v: w."
    )
  );
  const { gh, calls } = fakeGh();
  const { rows } = stats(repo, [], gh);
  assert.deepEqual(calls, ["pulls?state=open"]);
  assertRow(rows, "Codex", { rounds: 1 });
  assertRow(rows, "Copilot (GitHub)", { rounds: 1, approvals: 1 });
  assertRow(rows, "CodeRabbit", { rounds: 1, raised: 2, unknown: 2 });
});

const comment = (id, login, body, more = {}) => ({ id, user: { login }, body, pull_request_review_id: 1, ...more });

test("review-stats reads the threads of a PR whose records name no online reviewer", () => {
  const repo = makeRepo();
  commit(repo, squash(7, 8, "PR review: 2 rounds. Rejected findings: Copilot: SECRET: by design: z."));
  const { gh, calls } = fakeGh({
    "pulls/8/reviews": [
      [
        { id: 1, user: { login: COPILOT }, commit_id: "a", body: "4 open issues" },
        { id: 2, user: { login: "tmathura" }, commit_id: "a", body: "" }
      ],
      // The second page. A review with no body and no thread of its own is only an answer in a thread.
      [
        { id: 3, user: { login: COPILOT }, commit_id: "b", body: "**No open issues**" },
        { id: 4, user: { login: RABBIT }, commit_id: "b", body: "" },
        { id: 5, user: null, commit_id: "b", body: "x" }
      ]
    ],
    "pulls/8/comments": [
      [
        comment(10, "Copilot", "SECRET one"),
        comment(11, "Copilot", "two"),
        comment(12, "Copilot", "three"),
        comment(13, "Copilot", "four"),
        comment(20, "tmathura", "Done in 0123abc.", { in_reply_to_id: 10 })
      ],
      [
        comment(21, "tmathura", "Rejected. It is so on main.", { in_reply_to_id: 11 }),
        comment(22, "someone", "Fixed.", { in_reply_to_id: 12 })
      ]
    ],
    "issues/8/comments": [[{ id: 30, user: { login: "tmathura" }, body: "Fixed: #discussion_r13" }]]
  });
  const { rows, text } = stats(repo, ["7", "--unknowns"], gh);
  assertRow(rows, "Copilot (GitHub)", { rounds: 2, approvals: 1, raised: 4, fixed: 2, other: 1, unknown: 1 });
  assert.equal(rows.CodeRabbit, undefined);
  assert.ok(!text.includes("SECRET"), text);
  assert.deepEqual(calls.sort(), ["issues/8/comments", "pulls/8/comments", "pulls/8/reviews", "pulls?state=open"]);
});

test("review-stats reads the body of an open PR, and only of the asked ticket", () => {
  const repo = makeRepo();
  const pull = (number, title, line, login = "tmathura") => ({
    number,
    title,
    user: { login },
    body: `## Review rounds\n${line}\n`
  });
  const line = "PR review: 1 round (Copilot: no open issues; CodeRabbit: no actionable comments). Rejected findings: none.";
  const { gh } = fakeGh({
    "pulls?state=open": [
      [pull(8, "[#7] Change a thing", line), pull(11, "[#7] Change a thing", line, "someone")],
      [pull(9, "[#6] Other", line), pull(10, "Bump x", null)]
    ]
  });
  assertRow(stats(repo, ["7"], gh).rows, "CodeRabbit", { rounds: 1, approvals: 1 });
  assertRow(stats(repo, [], gh).rows, "CodeRabbit", { rounds: 2, approvals: 2 });
});

test("review-stats --ref reads an older commit only, with no branch and no gh", () => {
  const repo = makeRepo();
  commit(repo, squash(7, 8, ...OLD_LINES));
  git(repo, "checkout", "-b", "feature/9-x");
  commit(repo, `[#9] Address review round 1\n\n${ROUND_2}\n`);
  git(repo, "checkout", "main");
  commit(repo, squash(10, 11, ...OLD_LINES));
  assertRow(stats(repo, ["--ref", "HEAD~1"]).rows, "CodeRabbit", { rounds: 1, approvals: 1 });
  assertRow(stats(repo, ["--ref", "HEAD"]).rows, "CodeRabbit", { rounds: 2, approvals: 2 });
  assert.deepEqual(stats(repo, ["10", "--ref", "HEAD~1"]).rows, {});
});

const openCases = (text, issue) => new RegExp(`^#${issue} +(\\d+) +(\\d+)$`, "m").exec(text)?.slice(1).map(Number);
const REF_OPEN = ["--ref", "HEAD", "--unknowns"];
const CLOSING = "### Copilot (GitHub) closing review (2026-12-21, head 3123abc): Copilot (GitHub) no open issues (review 13)";

test("review-stats takes the PR review line before the closing records, and these only with no line", () => {
  const repo = makeRepo();
  commit(repo, squash(7, 8, "PR review: 3 rounds, Copilot (GitHub): 2 findings, fixed. Rejected findings: none.", CLOSING));
  commit(repo, squash(9, 10, CLOSING));
  const line = stats(repo, ["7", ...REF_OPEN]);
  assertRow(line.rows, "Copilot (GitHub)", { rounds: 3, raised: 2, fixed: 2 });
  assert.deepEqual(openCases(line.text, 7), [0, 2]);
  assertRow(stats(repo, ["9", ...REF_OPEN]).rows, "Copilot (GitHub)", { rounds: 1, approvals: 1 });
});

test("review-stats adds the PR rounds of the body that the record file does not have", () => {
  const repo = makeRepo();
  const second = PR_ROUND.replace("round 1", "round 2").replace(/^fixed: .*/m, "rejected: Copilot (GitHub): a word: wrong: it is right");
  writeRounds(repo, "bugs/007-a-bug", ROUND_2, PR_ROUND);
  commit(repo, squash(7, 8, "PR review: 9 rounds, Copilot (GitHub): no open issues.", PR_ROUND, "", "```text", second, "```", "", CLOSING));
  const { rows } = stats(repo);
  assertRow(rows, "Copilot (GitHub)", { rounds: 3, approvals: 1, raised: 2, fixed: 1, wrong: 1 });
  assertRow(rows, "CodeRabbit", { rounds: 2, approvals: 2 });
});

test("review-stats keeps an online round open when GitHub gives no thread and no clean review for it", () => {
  const repo = makeRepo();
  commit(repo, squash(7, 8, "PR review: 2 rounds. CodeRabbit: not available for 0123abc."));
  const review = (id, login, body) => ({ id, user: { login }, commit_id: `c${id}`, body });
  const { gh } = fakeGh({
    "pulls/8/reviews": [[review(1, COPILOT, "A finding in the text"), review(2, COPILOT, "**No open issues**")]]
  });
  const { rows, text } = stats(repo, ["--unknowns"], gh);
  assertRow(rows, "Copilot (GitHub)", { rounds: 2, approvals: 1 });
  // One review of Copilot, and CodeRabbit, of which GitHub has nothing.
  assert.deepEqual(openCases(text, 7), [0, 2]);
});

test("review-stats --ref counts the round commits of a branch", () => {
  const repo = makeRepo();
  git(repo, "checkout", "-b", "bugfix/7-a-bug");
  commit(repo, `[#7] Address review round 1\n\n${ROUND_1}\n`);
  commit(repo, `[#7] Address review round 2\n\n${ROUND_2}\n`);
  git(repo, "checkout", "main");
  assertNewForm(stats(repo, ["--ref", "bugfix/7-a-bug"]).rows);
});

test("review-stats takes as fixed only a reply that says so, and from a PR comment only the part of the thread", () => {
  const repo = makeRepo();
  commit(repo, squash(7, 8, "PR review: 1 round."));
  const replies = ["See 0123abc.", "Not fixed.", "Done in `0123abc`.", "It is one of 1234567 cases."];
  const link = (id) => `https://github.com/x/y/pull/8#discussion_r${id}`;
  const { gh } = fakeGh({
    "pulls/8/reviews": [[{ id: 1, user: { login: COPILOT }, commit_id: "a", body: "7 open issues" }]],
    "pulls/8/comments": [
      [
        ...[10, 11, 12, 13, 14, 15, 16].map((id) => comment(id, "Copilot", "x")),
        ...replies.map((body, at) => comment(20 + at, "tmathura", body, { in_reply_to_id: 10 + at }))
      ]
    ],
    "issues/8/comments": [
      [
        {
          id: 30,
          user: { login: "tmathura" },
          body: `Fixed the rest.\r\n\r\n- ${link(14)}: rejected: x: wrong\r\n- ${link(15)}: fixed\r\n\r\n${link(16)}\r\nis by design.`
        }
      ]
    ]
  });
  assertRow(stats(repo, [], gh).rows, "Copilot (GitHub)", { rounds: 1, raised: 7, fixed: 2, wrong: 1, unknown: 4 });
});

test("review-stats counts no round and one open case for a reviewer whose last result in a line is a skip", () => {
  const repo = makeRepo();
  commit(
    repo,
    squash(
      7,
      8,
      "Review round (Codex, Copilot CLI): 3 rounds, last result Codex skipped, Copilot CLI `approve`. Rejected findings: none.",
      "PR review: 2 rounds, Copilot (GitHub): no open issues in both; CodeRabbit: 1 finding in round 1, fixed, not available in round 2. Rejected findings: none."
    )
  );
  const { rows, text } = stats(repo, REF_OPEN);
  assert.equal(rows.Codex, undefined);
  assertRow(rows, "Copilot CLI", { rounds: 3, approvals: 1 });
  assertRow(rows, "Copilot (GitHub)", { rounds: 2, approvals: 2 });
  assertRow(rows, "CodeRabbit", { raised: 1, fixed: 1 });
  assert.deepEqual(openCases(text, 7), [0, 4]);
});

test("review-stats reads the verdict `nothing` as no finding", () => {
  const repo = makeRepo();
  commit(
    repo,
    squash(7, 8, "Review round (`code-review`, Codex): 1 round, last result Codex `approve`, `code-review` nothing. Rejected findings: none.")
  );
  const { rows, text } = stats(repo, REF_OPEN);
  assertRow(rows, "code-review", { rounds: 1 });
  assert.equal(openCases(text, 7), undefined);
});

test("review-stats shows an old round with no reviewer name as open, with the name of its subject", () => {
  const repo = makeRepo();
  const old = (issue, subject) => `[#${issue}] Change a thing (#8)\n\n* [#${issue}] ${subject}\n\n- White space (confirmed, fixed): x.\n`;
  commit(repo, old(7, "Address Codex review round 1"));
  commit(repo, old(9, "Address review round 1"));
  const { rows, text } = stats(repo, REF_OPEN);
  assert.deepEqual(Object.keys(rows), ["Codex"]);
  assertRow(rows, "Codex", { rounds: 1 });
  assert.deepEqual(openCases(text, 7), [0, 1]);
  assert.deepEqual(openCases(text, 9), [0, 1]);
});

test("review-stats takes a count in the PR review line for one round", () => {
  const repo = makeRepo();
  commit(repo, squash(7, 8, "PR review: 4 rounds, Copilot (GitHub): 1 finding, fixed. Rejected findings: none."));
  const { rows, text } = stats(repo, REF_OPEN);
  assertRow(rows, "Copilot (GitHub)", { rounds: 4, raised: 1, fixed: 1 });
  assert.deepEqual(openCases(text, 7), [0, 3]);
});

test("review-stats reads each reviewer after `last result` in the PR review line", () => {
  const repo = makeRepo();
  commit(
    repo,
    squash(7, 8, "PR review: 1 round, last result Copilot no open issues, CodeRabbit no actionable comments. Rejected findings: none.")
  );
  const { rows } = stats(repo);
  assertRow(rows, "Copilot (GitHub)", { rounds: 1, approvals: 1 });
  assertRow(rows, "CodeRabbit", { rounds: 1, approvals: 1 });
});

test("review-stats counts each round that the subject of an old commit names", () => {
  const repo = makeRepo();
  commit(
    repo,
    [
      "[#7] Change a thing (#8)",
      "",
      "* [#7] Address Codex and Copilot review rounds 6 and 7",
      "",
      "- Codex: approve (round 6).",
      "",
      "* [#7] Address Codex review rounds 8 to 10",
      "",
      "- A lock: fixed."
    ].join("\n")
  );
  const { rows, text } = stats(repo, REF_OPEN);
  assertRow(rows, "Codex", { rounds: 5, approvals: 1 });
  assertRow(rows, "Copilot CLI", { rounds: 2 });
  assert.deepEqual(openCases(text, 7), [0, 6]);
});

for (const [said, expected] of [
  ["not fixed", { unknown: 2 }],
  ["none of them fixed", { unknown: 2 }],
  ["nothing fixed", { unknown: 2 }],
  ["both not fixed", { unknown: 2 }],
  ["1 fixed, 1 not fixed", { fixed: 1, unknown: 1 }],
  ["fixed, none rejected", { fixed: 2 }]
]) {
  test(`review-stats reads "2 findings, ${said}"`, () => {
    const repo = makeRepo();
    commit(repo, squash(7, 8, `PR review: 1 round, CodeRabbit: 2 findings, ${said}. Rejected findings: none.`));
    commit(repo, `[#9] Change a thing (#10)\n\n* [#9] Address review round 1\n\nCodex: 2 findings, ${said}.\n`);
    const { rows } = stats(repo);
    assertRow(rows, "CodeRabbit", { rounds: 1, raised: 2, ...expected });
    assertRow(rows, "Codex", { rounds: 1, raised: 2, ...expected });
  });
}

test("review-stats ends the head of a line only at the heading of the list of rejected findings", () => {
  const repo = makeRepo();
  commit(
    repo,
    squash(
      7,
      8,
      "Review round (Codex, Copilot CLI, `code-review`): 1 round, last result Codex `needs-attention` (repeats of rejected findings), Copilot CLI `approve`, `code-review` 2 findings, both fixed, ended because no finding changed a contract. Rejected findings (from all rounds): Codex: a: b."
    )
  );
  const { rows } = stats(repo);
  assertRow(rows, "Codex", { rounds: 1, raised: 1, unknown: 1 });
  assertRow(rows, "Copilot CLI", { rounds: 1, approvals: 1 });
  assertRow(rows, "code-review", { rounds: 1, raised: 2, fixed: 2 });
});

test("review-stats takes the number of a round for no count", () => {
  const repo = makeRepo();
  commit(
    repo,
    squash(
      7,
      8,
      "Review round (Codex): 3 rounds, last result Codex approve in round 3 with no findings. Rejected findings: none.",
      "PR review: 3 rounds, Copilot (GitHub): in round 2 no open issues; CodeRabbit: in round 1 two findings, fixed. Rejected findings: none."
    )
  );
  const { rows } = stats(repo);
  assertRow(rows, "Codex", { rounds: 3, approvals: 1 });
  assertRow(rows, "Copilot (GitHub)", { rounds: 3, approvals: 1 });
  assertRow(rows, "CodeRabbit", { rounds: 3, raised: 2, fixed: 2 });
});

test("review-stats counts an old Copilot round as a PR round, and one with no reviewer as open", () => {
  const repo = makeRepo();
  const old = (issue, ...rounds) => `[#${issue}] Change a thing (#8)\n\n${rounds.map((round) => `* [#${issue}] ${round}\n`).join("\n")}`;
  commit(
    repo,
    old(
      7,
      "Address Copilot review round 1\n\n- A gate: fixed.\n\nCodex on the fixes: approve.",
      "Address Codex and Copilot review round 2\n\nCodex: approve."
    )
  );
  commit(repo, old(9, "Address PR review round 1\n\n- White space: fixed."));
  const both = ["Address Copilot review round 1 and a missed CodeRabbit finding", "Address Copilot round 2 and CodeRabbit review"];
  commit(repo, old(11, ...both.map((subject) => `${subject}\n\n- A gate: fixed.`)));
  const pair = stats(repo, ["11", ...REF_OPEN]);
  assert.deepEqual(Object.keys(pair.rows), ["Copilot (GitHub)", "CodeRabbit"]);
  assertRow(pair.rows, "Copilot (GitHub)", { rounds: 2 });
  assertRow(pair.rows, "CodeRabbit", { rounds: 2 });
  const { rows } = stats(repo, ["7", ...REF_OPEN]);
  const { text } = stats(repo, REF_OPEN);
  assertRow(rows, "Copilot (GitHub)", { rounds: 1 });
  assertRow(rows, "Copilot CLI", { rounds: 1 });
  assertRow(rows, "Codex", { rounds: 1, approvals: 1 });
  assert.deepEqual(openCases(text, 7), [0, 2]);
  assert.deepEqual(openCases(text, 9), [0, 1]);
});

test("review-stats keeps the rounds of a PR review line with no reviewer open, unless GitHub has them", () => {
  const repo = makeRepo();
  commit(repo, squash(7, 8, "PR review: 2 rounds, all fixed. Rejected findings: none."));
  commit(repo, squash(9, 10, "PR review: none. Rejected findings: none."));
  const ref = stats(repo, REF_OPEN);
  assert.deepEqual(openCases(ref.text, 7), [0, 2]);
  assert.equal(openCases(ref.text, 9), undefined);
  const review = (id, body) => ({ id, user: { login: COPILOT }, commit_id: `c${id}`, body });
  const { gh } = fakeGh({
    "pulls/8/reviews": [
      [
        review(1, "0 open findings"),
        review(2, "0 open findings. Previously missed: a lock"),
        review(3, "Needs a closer look. No open issues")
      ]
    ]
  });
  const { rows, text } = stats(repo, ["--unknowns"], gh);
  assertRow(rows, "Copilot (GitHub)", { rounds: 3, approvals: 1 });
  assert.deepEqual(openCases(text, 7), [0, 2]);
});

test("review-stats skips a closing record when a PR round has the same reviewer and head", () => {
  const repo = makeRepo();
  const closing = (name, head) =>
    `### ${name} closing review (2026-12-21${head}): ${name} no actionable comments (no review id)`;
  const same = closing("CodeRabbit", ", head 2123abc");
  writeRounds(repo, "bugs/007-a-bug", PR_ROUND.replace("; CodeRabbit no actionable comments (review 12)", ""));
  commit(repo, squash(7, 8, same));
  const byId = closing("CodeRabbit", ", head 2123abc").replace("(no review id)", "(review 12)");
  commit(repo, squash(15, 16, PR_ROUND.replace(/head \w+/, "head unknown"), "", byId));
  assertRow(stats(repo, ["15", ...REF_OPEN]).rows, "CodeRabbit", { rounds: 1, approvals: 1 });
  const skipped = PR_ROUND.replace("CodeRabbit no actionable comments (review 12)", "CodeRabbit not available");
  commit(repo, squash(13, 14, skipped, "", same));
  assertRow(stats(repo, ["13", ...REF_OPEN]).rows, "CodeRabbit", { rounds: 1, approvals: 1 });
  commit(repo, squash(9, 10, PR_ROUND, "", same, closing("CodeRabbit", ", head 3123abc"), closing("CodeRabbit", "")));
  assertRow(stats(repo, ["7", ...REF_OPEN]).rows, "CodeRabbit", { rounds: 1, approvals: 1 });
  assertRow(stats(repo, ["9", ...REF_OPEN]).rows, "CodeRabbit", { rounds: 3, approvals: 3 });
});

test("review-stats takes the PR rounds of the body before the PR review line, when it has them all", () => {
  const repo = makeRepo();
  const line = (rounds) =>
    `PR review: ${rounds}, Copilot (GitHub): 1 finding, rejected. Rejected findings: Copilot (GitHub): a: b; Codex: c: d.`;
  const record = PR_ROUND.replace(/^fixed: .*/m, "rejected: Copilot (GitHub): a: wrong: b\n\nrejected: Codex: c: wrong: d");
  commit(repo, squash(7, 8, line("1 round"), "", record));
  commit(repo, squash(9, 10, line("2 rounds"), "", record));
  const all = stats(repo, ["7", ...REF_OPEN]).rows;
  assertRow(all, "Copilot (GitHub)", { rounds: 1, raised: 1, wrong: 1 });
  assertRow(all, "CodeRabbit", { rounds: 1, approvals: 1 });
  assertRow(all, "Codex", { rounds: 1, approvals: 1, raised: 1, wrong: 1 });
  assertRow(stats(repo, ["9", ...REF_OPEN]).rows, "Copilot (GitHub)", { rounds: 2, raised: 1, unknown: 1 });
});

test("review-stats gives an online reviewer with a clean review its listed rejected finding", () => {
  const repo = makeRepo();
  commit(
    repo,
    squash(7, 8, "PR review: 1 round, Copilot (GitHub): no open issues. Rejected findings: Copilot (GitHub): a: wrong: b.")
  );
  commit(repo, squash(9, 10, `${PR_ROUND}\nrejected: CodeRabbit: a: wrong: b`));
  const expected = { rounds: 1, approvals: 1, raised: 1, wrong: 1 };
  assertRow(stats(repo, ["7", ...REF_OPEN]).rows, "Copilot (GitHub)", expected);
  assertRow(stats(repo, ["9", ...REF_OPEN]).rows, "CodeRabbit", expected);
});

test("review-stats works out the fixed findings of a line also when GitHub has no thread", () => {
  const repo = makeRepo();
  commit(repo, squash(7, 8, "PR review: 1 round, CodeRabbit: 2 findings. Rejected findings: none."));
  const expected = { rounds: 1, raised: 2, fixed: 2 };
  assertRow(stats(repo).rows, "CodeRabbit", expected);
  assertRow(stats(repo, [], fakeGh().gh).rows, "CodeRabbit", expected);
});

test("review-stats takes a result after a skip for a round", () => {
  const repo = makeRepo();
  commit(
    repo,
    squash(
      7,
      8,
      "Review round (Codex): 2 rounds, last result Codex skipped in round 1, approve in round 2. Rejected findings: none.",
      "PR review: 2 rounds, CodeRabbit: not available for c480aa6 (review limit reached), then two minor findings, both rejected. Rejected findings: none."
    )
  );
  const { rows, text } = stats(repo, REF_OPEN);
  assertRow(rows, "Codex", { rounds: 1, approvals: 1 });
  assertRow(rows, "CodeRabbit", { rounds: 1, raised: 2, unknown: 2 });
  assert.deepEqual(openCases(text, 7), [2, 2]);
});

test("review-stats puts a listed entry with no known reviewer in the row unknown", () => {
  const repo = makeRepo();
  const line = (list) => `Review round (Codex): 1 round, last result Codex \`approve\`. Rejected findings: ${list}`;
  commit(repo, squash(7, 8, line("unknown: one finding: wrong: evidence.")));
  assertRow(stats(repo).rows, "unknown", { raised: 1, wrong: 1 });
  commit(repo, squash(9, 10, line("CodeQL: x: wrong: y. Codex: a: wrong: b; unknown: c: by design: d.")));
  const { rows } = stats(repo, ["9", "--ref", "HEAD"]);
  assertRow(rows, "Codex", { rounds: 1, approvals: 1, raised: 1, wrong: 1 });
  assertRow(rows, "unknown", { raised: 2, wrong: 1, other: 1 });
  for (const [at, list] of ["none", "none.", "see the PR body", "none. The review of the fix: clean."].entries()) {
    commit(repo, squash(20 + at, 8, line(list)));
    assert.equal(stats(repo, [String(20 + at), "--ref", "HEAD"]).rows.unknown, undefined, list);
  }
});

test("review-stats counts an entry with a lone carriage return or a line separator in it", () => {
  const repo = makeRepo();
  writeRounds(
    repo,
    "bugs/007-a-bug",
    "Code review round 1 (2026-12-20, head 0123abc): Codex needs-attention, 2 findings\n\nfixed: Codex: a\rb\n\nrejected: Codex: c\u2028d: wrong: e"
  );
  commit(repo, "[#7] Fix a bug (#8)\n");
  assertRow(stats(repo).rows, "Codex", { rounds: 1, raised: 2, fixed: 1, wrong: 1 });
});

test("review-stats takes no `repeat:` and `not applied:` entry of an old round for a fixed finding", () => {
  const repo = makeRepo();
  commit(
    repo,
    [
      "[#7] Change a thing (#8)",
      "",
      "* [#7] Address review round 1",
      "",
      "Codex: 4 findings.",
      "",
      "repeat: Codex: a name: same reason as round 0: by design: it matches",
      "the file.",
      "Copilot: approve.",
      "",
      "not applied: Codex: a test: it is slow",
      "",
      "rejected: Codex: a read: wrong: the caller checks it"
    ].join("\n")
  );
  const { rows } = stats(repo);
  assertRow(rows, "Codex", { rounds: 1, raised: 4, fixed: 1, wrong: 1, other: 1, notApplied: 1 });
  assert.equal(rows["Copilot CLI"], undefined, "the text of an entry is no verdict");
});

test("review-stats reads the verdict of the name unknown", () => {
  const repo = makeRepo();
  writeRounds(repo, "bugs/007-a-bug", "Code review round 1 (2026-12-20, head 0123abc): Codex approve; unknown approve");
  commit(repo, "[#7] Fix a bug (#8)\n");
  assertRow(stats(repo).rows, "unknown", { rounds: 1, approvals: 1 });
});

test("review-stats counts the rejected part of a finding in the list of a line, where its fixed part is not", () => {
  const repo = makeRepo();
  const line = "Review round (Codex): 1 round, last result Codex `approve`. Rejected findings:";
  commit(repo, squash(7, 8, line, "- Codex: c (part of the finding above): by design: d"));
  assertRow(stats(repo).rows, "Codex", { rounds: 1, approvals: 1, raised: 1, other: 1 });
});

test("review-stats takes the last reply by its date", () => {
  const repo = makeRepo();
  commit(repo, squash(7, 8, "PR review: 1 round."));
  const at = (day) => ({ created_at: `2026-12-${day}T10:00:00Z` });
  const { gh } = fakeGh({
    "pulls/8/reviews": [[{ id: 1, user: { login: COPILOT }, commit_id: "a", body: "1 open issue" }]],
    "pulls/8/comments": [
      [comment(10, "Copilot", "x", at(20)), comment(20, "tmathura", "Fixed.", { in_reply_to_id: 10, ...at(22) })]
    ],
    "issues/8/comments": [[comment(30, "tmathura", "Rejected: wrong: #discussion_r10", at(21))]]
  });
  assertRow(stats(repo, [], gh).rows, "Copilot (GitHub)", { rounds: 1, raised: 1, fixed: 1 });
});

test("review-stats takes a closing record of one reviewer for no whole round", () => {
  const repo = makeRepo();
  const line =
    "PR review: 2 rounds, Copilot (GitHub): 3 findings, 2 fixed, 1 rejected; CodeRabbit: no actionable comments. Rejected findings: Copilot (GitHub): a: wrong: b.";
  const record =
    "PR review round 2 (2026-12-21, head 2123abc): Copilot (GitHub) 1 finding (review 11)\n\nrejected: Copilot (GitHub): a: wrong: b";
  const closing = "### CodeRabbit closing review (2026-12-21, head 3123abc): CodeRabbit no actionable comments (no review id)";
  commit(repo, squash(7, 8, line, record, "", closing));
  const { rows } = stats(repo);
  assertRow(rows, "Copilot (GitHub)", { rounds: 2, raised: 3, fixed: 2, wrong: 1 });
  assertRow(rows, "CodeRabbit", { rounds: 2, approvals: 1 });
});

test("review-stats takes a verdict and its counts `in both` for each round", () => {
  const repo = makeRepo();
  commit(
    repo,
    squash(
      7,
      8,
      "Review round (Codex, Copilot CLI): 2 rounds, last result Codex approve in both, Copilot CLI 2 findings in both, 1 fixed, 1 rejected. Rejected findings: Copilot CLI: a: wrong: b.",
      "PR review: 2 rounds, Copilot (GitHub): 1 finding in both files, fixed; CodeRabbit: 2 findings in both, 1 fixed, 1 rejected. Rejected findings: CodeRabbit: a: wrong: b."
    )
  );
  const { rows, text } = stats(repo, REF_OPEN);
  assertRow(rows, "Codex", { rounds: 2, approvals: 2 });
  assertRow(rows, "Copilot CLI", { rounds: 2, raised: 4, fixed: 2, wrong: 1, unknown: 1 });
  assertRow(rows, "Copilot (GitHub)", { rounds: 2, raised: 1, fixed: 1 });
  assertRow(rows, "CodeRabbit", { rounds: 2, raised: 4, fixed: 2, wrong: 1, unknown: 1 });
  assert.deepEqual(openCases(text, 7), [2, 1]);
});

test("review-stats keeps a review open that has a finding outside the diff beside its thread", () => {
  const repo = makeRepo();
  commit(repo, squash(7, 8, "PR review: 1 round."));
  const body = "**Actionable comments posted: 1**\n\n> [!CAUTION]\n> <summary>⚠️ Outside diff range comments (1)</summary>";
  const { gh } = fakeGh({
    "pulls/8/reviews": [[{ id: 1, user: { login: RABBIT }, commit_id: "a", body }]],
    "pulls/8/comments": [[comment(10, RABBIT, "x"), comment(20, "tmathura", "Fixed.", { in_reply_to_id: 10 })]]
  });
  const { rows, text } = stats(repo, ["--unknowns"], gh);
  assertRow(rows, "CodeRabbit", { rounds: 1, raised: 1, fixed: 1 });
  assert.deepEqual(openCases(text, 7), [0, 1]);
});

test("review-stats keeps a round with a finding outside the diff open after a clean review of the same commit", () => {
  const repo = makeRepo();
  commit(repo, squash(7, 8, "PR review: 1 round."));
  const review = (id, body) => ({ id, user: { login: RABBIT }, commit_id: "a", body });
  const { gh } = fakeGh({
    "pulls/8/reviews": [[review(1, "Outside diff range comments (1)"), review(2, "No actionable comments")]],
    "pulls/8/comments": [[comment(10, RABBIT, "x"), comment(20, "tmathura", "Fixed.", { in_reply_to_id: 10 })]]
  });
  const { rows, text } = stats(repo, ["--unknowns"], gh);
  assertRow(rows, "CodeRabbit", { rounds: 1, approvals: 1, raised: 1, fixed: 1 });
  assert.deepEqual(openCases(text, 7), [0, 1]);
});

for (const [name, login, heading] of [
  ["Copilot (GitHub)", COPILOT, "<summary><strong>Previously missed (3)</strong></summary>"],
  ["Copilot (GitHub)", COPILOT, "<summary><strong>1 previously missed issue</strong></summary>"],
  ["CodeRabbit", RABBIT, "> **⚠️ Outside diff range comments (1)**"],
  ["CodeRabbit", RABBIT, "<summary>🧹 Nitpick comments (2)</summary><blockquote>"],
  ["CodeRabbit", RABBIT, '<img height="20" alt="Additional comments" src="https://example.com/additional-comments.svg"> · 2']
]) {
  test(`review-stats keeps a review open that has findings in its text beside its thread: ${heading}`, () => {
    const repo = makeRepo();
    commit(repo, squash(7, 8, "PR review: 1 round."));
    const body = `1 open issue\n\n${heading}`;
    const { gh } = fakeGh({
      "pulls/8/reviews": [[{ id: 1, user: { login }, commit_id: "a", body }]],
      "pulls/8/comments": [[comment(10, login, "x"), comment(20, "tmathura", "Fixed.", { in_reply_to_id: 10 })]]
    });
    const { rows, text } = stats(repo, ["--unknowns"], gh);
    assertRow(rows, name, { rounds: 1, raised: 1, fixed: 1 });
    assert.deepEqual(openCases(text, 7), [0, 1]);
  });
}

test("review-stats reads GitHub when a line gives an outcome for a part of its count only", () => {
  const repo = makeRepo();
  commit(repo, squash(7, 8, "PR review: 1 round, CodeRabbit: 3 findings, 1 fixed. Rejected findings: none."));
  const reply = (id, to, body) => comment(id, "tmathura", body, { in_reply_to_id: to });
  const { gh } = fakeGh({
    "pulls/8/reviews": [[{ id: 1, user: { login: RABBIT }, commit_id: "a", body: "3 comments" }]],
    "pulls/8/comments": [
      [
        ...[10, 11, 12].map((id) => comment(id, RABBIT, "x")),
        reply(20, 10, "Fixed."),
        reply(21, 11, "Fixed."),
        reply(22, 12, "Rejected: x: wrong: y")
      ]
    ]
  });
  assertRow(stats(repo, [], gh).rows, "CodeRabbit", { rounds: 1, raised: 3, fixed: 2, wrong: 1 });
  assertRow(stats(repo, [], fakeGh().gh).rows, "CodeRabbit", { rounds: 1, raised: 3, fixed: 1, unknown: 2 });
});

test("review-stats counts a PR round of the body once that has its first line in a heading too", () => {
  const repo = makeRepo();
  commit(repo, squash(7, 8, `### ${PR_ROUND.split("\n")[0]}`, "", "```text", PR_ROUND, "```"));
  const { rows } = stats(repo);
  assertRow(rows, "Copilot (GitHub)", { rounds: 1, raised: 1, fixed: 1 });
  assertRow(rows, "CodeRabbit", { rounds: 1, approvals: 1 });
  assertRow(rows, "Codex", { rounds: 1, approvals: 1 });
});

test("review-stats reads the PR review line when the PR rounds of the body are local ones", () => {
  const repo = makeRepo();
  const line =
    "PR review: 1 round, Copilot (GitHub): no open issues; CodeRabbit: 1 finding, fixed. Rejected findings: Codex: a: wrong: b.";
  const local =
    "PR review round 1 (2026-12-21, head 2123abc): Codex needs-attention, 1 finding; Copilot CLI approve\n\nrejected: Codex: a: wrong: b";
  commit(repo, squash(7, 8, line, "", local));
  const { rows } = stats(repo);
  assertRow(rows, "Copilot (GitHub)", { rounds: 1, approvals: 1 });
  assertRow(rows, "CodeRabbit", { rounds: 1, raised: 1, fixed: 1 });
  assertRow(rows, "Codex", { rounds: 1, raised: 1, wrong: 1 });
  assertRow(rows, "Copilot CLI", { rounds: 1, approvals: 1 });
});

test("review-stats takes the rest of a count as fixed also when GitHub has threads with no reply", () => {
  const repo = makeRepo();
  commit(repo, squash(7, 8, "PR review: 1 round, CodeRabbit: 3 findings, 1 rejected. Rejected findings: CodeRabbit: a: wrong: b."));
  const { gh } = fakeGh({
    "pulls/8/reviews": [[{ id: 1, user: { login: RABBIT }, commit_id: "a", body: "3 comments" }]],
    "pulls/8/comments": [[10, 11, 12].map((id) => comment(id, RABBIT, "x"))]
  });
  assertRow(stats(repo, [], gh).rows, "CodeRabbit", { rounds: 1, raised: 3, fixed: 2, wrong: 1 });
});

test("review-stats keeps a listed finding beside the fixed one of another round when GitHub agrees with the text", () => {
  const repo = makeRepo();
  const line =
    "PR review: 2 rounds, Copilot (GitHub): 1 finding in round 1, fixed, then no open issues. Rejected findings: Copilot (GitHub): a: wrong: b.";
  commit(repo, squash(7, 8, line));
  const { gh } = fakeGh({
    "pulls/8/reviews": [[{ id: 1, user: { login: COPILOT }, commit_id: "a", body: "1 open issue" }]],
    "pulls/8/comments": [[comment(10, "Copilot", "x"), comment(20, "tmathura", "Fixed.", { in_reply_to_id: 10 })]]
  });
  const row = stats(repo, [], gh).rows["Copilot (GitHub)"];
  assert.deepEqual(row.slice(2), [2, 1, 1, 0, 0, 0]);
});

for (const [name, line, replies, expected] of [
  [
    "a skip at the end",
    "PR review: 2 rounds, CodeRabbit: 3 findings in round 1, 1 rejected; not available for 0123abc. Rejected findings: CodeRabbit: a: wrong: b.",
    ["Applied in the next push.", "Applied in the next push.", ""],
    { rounds: 1, raised: 3, fixed: 2, wrong: 1 }
  ],
  [
    "an open round",
    "PR review: 2 rounds, Copilot no open issues, CodeRabbit two findings in round 1, one applied (a test for an empty folder of the real name). The local round on that test made it stronger (Codex). Rejected findings:\n- CodeRabbit: say in the changelog that a session of an older version can still make the other folder: the assessment accepts the time in which two versions run.",
    ["Rejected: the assessment accepts the time in which two versions run."],
    { rounds: 2, raised: 2, fixed: 1, unknown: 1 }
  ]
]) {
  test(`review-stats takes the rest of a count as fixed also when it reads GitHub for ${name}`, () => {
    const repo = makeRepo();
    commit(repo, squash(7, 8, line));
    const { gh } = fakeGh({
      "pulls/8/reviews": [[{ id: 1, user: { login: RABBIT }, commit_id: "a", body: "comments" }]],
      "pulls/8/comments": [
        replies.flatMap((body, at) => [comment(10 + at, RABBIT, "x"), comment(20 + at, "tmathura", body, { in_reply_to_id: 10 + at })])
      ]
    });
    assertRow(stats(repo, [], gh).rows, "CodeRabbit", expected);
  });
}

test("review-stats leaves out of the PR review line only the local findings that a local record of the body has", () => {
  const repo = makeRepo();
  const line =
    "PR review: 2 rounds, Copilot (GitHub): 1 finding in round 1, fixed, then no open issues. Rejected findings: Codex: z: wrong: y.";
  const record = "PR review round 3 (2026-12-21, head 2123abc): Codex approve; Copilot CLI approve";
  const other = record.replace("Codex approve", "Codex needs-attention, 1 finding");
  commit(repo, squash(7, 8, line, "", record));
  commit(repo, squash(9, 10, line, "", other, "", "rejected: Codex: z: wrong: y"));
  commit(repo, squash(11, 12, line.replace("y.", "y; Codex: w: by design: v."), "", other, "", "rejected: Codex: w: by design: v"));
  commit(repo, squash(13, 14, line, "", other, "", "fixed: Codex: w"));
  const codex = (issue, expected) => assertRow(stats(repo, [issue, "--ref", "HEAD"]).rows, "Codex", { rounds: 1, ...expected });
  codex("7", { approvals: 1, raised: 1, wrong: 1 });
  codex("9", { raised: 1, wrong: 1 });
  codex("11", { raised: 2, wrong: 1, other: 1 });
  codex("13", { raised: 2, fixed: 1, wrong: 1 });
});

// A finding can be in the text of a review or in a reply, and a count can be about one round only.
for (const [name, line, fixed, rejected, expected] of [
  [
    "fewer threads than the count",
    "PR review: 2 rounds, CodeRabbit: five findings in round 1, four fixed; not available for 0123abc. Rejected findings: CodeRabbit: a: wrong: b; CodeRabbit: c: by design: d.",
    3,
    1,
    { rounds: 1, raised: 6, fixed: 4, wrong: 1, other: 1 }
  ],
  [
    "a thread with a fix and a later rejection",
    "PR review: 2 rounds (CodeRabbit: four findings in round 1, three fixed, one rejected; not available for 0123abc). Rejected findings: CodeRabbit: a: wrong: b; CodeRabbit: c: by design: d.",
    2,
    2,
    { rounds: 1, raised: 5, fixed: 3, wrong: 1, other: 1 }
  ],
  [
    "a count of the last round only",
    "PR review: 3 rounds, CodeRabbit: 2 findings in round 3, both rejected. Rejected findings: CodeRabbit: a: wrong: b; CodeRabbit: c: wrong: d; CodeRabbit: e: wrong: f.",
    3,
    2,
    { rounds: 3, raised: 6, fixed: 3, wrong: 3 }
  ]
]) {
  test(`review-stats adds the fixed and the rejected findings of a line and of GitHub: ${name}`, () => {
    const repo = makeRepo();
    commit(repo, squash(7, 8, line));
    const replies = [...Array(fixed).fill("Fixed."), ...Array(rejected).fill("Rejected: x: wrong: y")];
    const { gh } = fakeGh({
      "pulls/8/reviews": [[{ id: 1, user: { login: RABBIT }, commit_id: "a", body: "comments" }]],
      "pulls/8/comments": [
        replies.flatMap((body, at) => [comment(10 + at, RABBIT, "x"), comment(20 + at, "tmathura", body, { in_reply_to_id: 10 + at })])
      ]
    });
    assertRow(stats(repo, [], gh).rows, "CodeRabbit", expected);
  });
}

test("review-stats takes out of the PR review line only what a local record rejected with the same outcome", () => {
  const repo = makeRepo();
  const line = "PR review: 2 rounds, Copilot (GitHub): no open issues. Rejected findings: Codex: b: wrong: c.";
  const record = "PR review round 3 (2026-12-21, head 2123abc): Codex needs-attention, 1 finding";
  commit(repo, squash(7, 8, line, "", record, "", "not applied: Codex: a: waits for the owner"));
  commit(repo, squash(9, 10, line, "", record.replace("2026-12-21, ", "2026-12-21,\n")));
  assertRow(stats(repo, ["7", "--ref", "HEAD"]).rows, "Codex", { rounds: 1, raised: 2, wrong: 1, notApplied: 1 });
  const broken = stats(repo, ["9", "--ref", "HEAD"]);
  assert.equal(broken.code, 0);
  assert.deepEqual(broken.rows.Codex.slice(2), [1, 0, 1, 0, 0, 0]);
});

test("review-stats takes a listed finding with no class for the one that a local record rejected", () => {
  const repo = makeRepo();
  const line = "PR review: 1 round (Copilot (GitHub): no open issues). Rejected findings: Codex: a: b.";
  const record = "PR review round 2 (2026-12-21, head 2123abc): Codex needs-attention, 1 finding";
  commit(repo, squash(7, 8, line, "", record, "", "not applied: Codex: c: waits for the owner"));
  commit(repo, squash(9, 10, line, "", record, "", "rejected: Codex: a: wrong: b"));
  assertRow(stats(repo, ["7", "--ref", "HEAD"]).rows, "Codex", { rounds: 1, raised: 2, notApplied: 1, unknown: 1 });
  assertRow(stats(repo, ["9", "--ref", "HEAD"]).rows, "Codex", { rounds: 1, raised: 1, wrong: 1 });
});

test("review-stats takes no finding out of the PR review line for a repeat in a local record", () => {
  const repo = makeRepo();
  const line =
    "PR review: 3 rounds, Copilot (GitHub): no open issues. Rejected findings: Codex: a: wrong: b; Codex: c: by design: d.";
  const record = (round, entry) => `PR review round ${round} (2026-12-21, head ${round}123abc): Codex needs-attention, 1 finding\n\n${entry}`;
  const records = [record(2, "rejected: Codex: a: wrong: b"), record(3, "repeat: Codex: a: same reason as round 2: wrong: b")];
  commit(repo, squash(7, 8, line, "", records[0], "", records[1]));
  assertRow(stats(repo).rows, "Codex", { rounds: 2, raised: 3, wrong: 2, other: 1 });
});

test("review-stats reads the local line of a ticket that has only PR rounds in its record file", () => {
  const repo = makeRepo();
  const line = "Review round (Codex, Copilot CLI): 2 rounds, last result Codex `approve`, Copilot CLI 1 finding, fixed. Rejected findings: none.";
  writeRounds(repo, "bugs/007-a-bug", PR_ROUND);
  commit(repo, squash(7, 8, line));
  const { rows } = stats(repo);
  assertRow(rows, "Codex", { rounds: 3, approvals: 2 });
  assertRow(rows, "Copilot CLI", { rounds: 2, raised: 1, fixed: 1 });
  assertRow(rows, "Copilot (GitHub)", { rounds: 1, raised: 1, fixed: 1 });
});

test("review-stats exits 2 when gh fails, and does not print its text", () => {
  const { code, text, err } = stats(makeRepo(), [], () => {
    throw new Error("SECRET");
  });
  assert.equal(code, 2);
  assert.equal(text, "");
  assert.equal(err, "gh failed");
});

for (const [name, args] of [
  ["0", ["0"]],
  ["abc", ["abc"]],
  ["two issues", ["7", "8"]],
  ["an unknown option", ["--all"]],
  ["--ref with no value", ["--ref"]],
  ["--ref with an option as its value", ["--ref", "--unknowns"]]
]) {
  test(`review-stats rejects ${name}`, () => {
    const result = run(process.execPath, [SCRIPT, ...args], { cwd: makeTempDir("review-stats-args-"), timeout: 30_000 });
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /^usage: node review-stats\.mjs \[<issue>\] \[--unknowns\] \[--ref <ref>\]/);
  });
}

test("review-stats exits 2 for a ref that does not exist", () => {
  const result = run(process.execPath, [SCRIPT, "--ref", "nowhere"], { cwd: makeRepo(), timeout: 30_000 });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /^git failed/);
});
