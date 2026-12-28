import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

import { git, initGitRepo, makeTempDir, run } from "./helpers.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(ROOT, ".claude", "skills", "workflow-common", "collect-rejected.mjs");
const FORM = "rejected: <reviewer>: <finding>: <reason>";

function collect(cwd, args = ["7"]) {
  return run(process.execPath, [SCRIPT, ...args], { cwd, timeout: 30_000 });
}

// A repo whose origin/main is its first commit, as a ticket branch sees it.
function makeRepo({ originMain = true } = {}) {
  const repo = makeTempDir("collect-rejected-");
  initGitRepo(repo);
  git(repo, "commit", "--allow-empty", "-m", "base");
  if (originMain) {
    git(repo, "update-ref", "refs/remotes/origin/main", "HEAD");
  }
  return repo;
}

// --cleanup=verbatim keeps the message byte for byte, so CR and trailing blank lines reach git.
function commit(repo, message) {
  const result = run("git", ["commit", "--allow-empty", "--cleanup=verbatim", "-F", "-"], { cwd: repo, input: message });
  assert.equal(result.status, 0, result.stderr);
  return git(repo, "rev-parse", "--short", "HEAD").trim();
}

const ROUND_1 = [
  "[#7] Address review round 1",
  "",
  "Fixed one finding.",
  "",
  "rejected: Codex: the lock leaks: the lock is freed in finally",
  "on every path.",
  "",
  "Co-Authored-By: Someone <someone@example.com>",
  ""
].join("\n");
const ROUND_2 = ["[#7] Address review round 2", "", "rejected: Copilot: wording: wording only, from round 3 on", ""].join(
  "\n"
);
// Newest first, as git log lists them; one blank line after each entry, as the awk it replaces printed.
const EXPECTED = [
  "rejected: Copilot: wording: wording only, from round 3 on",
  "",
  "rejected: Codex: the lock leaks: the lock is freed in finally",
  "on every path.",
  "",
  ""
].join("\n");

test("collect-rejected prints the entries of every round commit and exits 0", () => {
  const repo = makeRepo();
  commit(repo, ROUND_1);
  commit(repo, "[#7] Address review round 2\n");
  commit(repo, ROUND_2);
  const result = collect(repo);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, EXPECTED);
});

test("collect-rejected reads a CRLF body as an LF body", () => {
  const repo = makeRepo();
  commit(repo, ROUND_1.replace(/\n/g, "\r\n"));
  commit(repo, ROUND_2.replace(/\n/g, "\r\n"));
  const result = collect(repo);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, EXPECTED);
});

test("collect-rejected prints nothing when the round commits hold no entry", () => {
  const repo = makeRepo();
  commit(repo, "[#7] Address review round 1\n\nFixed the lock.\n");
  commit(repo, "[#7] Address review round 2\n\nrejected again for the same reasons (no new entry)\n");
  const result = collect(repo);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, "");
});

test("collect-rejected prints a list-marked entry in the right form, names its commit and exits 3", () => {
  const repo = makeRepo();
  const sha = commit(repo, "[#7] Address review round 1\n\n- rejected: x; y\n");
  const result = collect(repo);
  assert.equal(result.status, 3, result.stderr);
  assert.equal(result.stdout, "rejected: x; y\n\n");
  assert.ok(result.stderr.includes(`${sha} "[#7] Address review round 1": "- rejected: x; y"`), result.stderr);
  assert.ok(result.stderr.includes(FORM), result.stderr);
});

test("collect-rejected prints the whole list when a later commit holds a wrong-form entry", () => {
  const repo = makeRepo();
  const good = commit(repo, ROUND_1);
  const bad = commit(repo, "[#7] Address review round 2\n\n  rejected: Copilot: x: y\n  on two lines.\n\nFixed the lock.\n");
  const result = collect(repo);
  assert.equal(result.status, 3, result.stderr);
  assert.equal(
    result.stdout,
    [
      "rejected: Copilot: x: y",
      "  on two lines.",
      "",
      "rejected: Codex: the lock leaks: the lock is freed in finally",
      "on every path.",
      "",
      ""
    ].join("\n")
  );
  assert.ok(result.stderr.includes(bad), result.stderr);
  assert.ok(!result.stderr.includes(good), result.stderr);
});

for (const line of [
  "  rejected: a: b: c",
  "\trejected: a: b: c",
  "- rejected: a: b: c",
  "* rejected: a: b: c",
  "+ rejected: a: b: c",
  "1. rejected: a: b: c",
  "1) rejected: a: b: c",
  "- Rejected: a: b: c",
  "-rejected: a: b: c"
]) {
  test(`collect-rejected sets right the entry form ${JSON.stringify(line)}`, () => {
    const repo = makeRepo();
    commit(repo, `[#7] Address review round 1\n\n${line}\n`);
    const result = collect(repo);
    assert.equal(result.status, 3, result.stderr);
    assert.equal(result.stdout, "rejected: a: b: c\n\n");
    assert.ok(result.stderr.includes(JSON.stringify(line)), result.stderr);
  });
}

for (const [name, body] of [
  ["after", "rejected: a: b: c\n  - rejected: d: e: f\n"],
  ["before", "- rejected: a: b: c\nrejected: d: e: f\n"]
]) {
  test(`collect-rejected keeps a wrong-form entry right ${name} a correct one as its own entry`, () => {
    const repo = makeRepo();
    commit(repo, `[#7] Address review round 1\n\n${body}`);
    const result = collect(repo);
    assert.equal(result.status, 3, result.stderr);
    assert.equal(result.stdout, "rejected: a: b: c\nrejected: d: e: f\n\n");
  });
}

for (const [name, body, expected] of [
  [
    "the other items of its list",
    ["- rejected: Codex: a: b", "- not applied: Copilot: the lock leaks: owner said no", "- fixed: c"],
    ["rejected: Codex: a: b", ""]
  ],
  [
    "the items between two rejected ones",
    [
      "- rejected: Codex: a: b",
      "  on two lines.",
      "- not applied: Copilot: the lock leaks: owner said no",
      "- fixed: c",
      "- rejected: Copilot: d: e"
    ],
    ["rejected: Codex: a: b", "  on two lines.", "", "rejected: Copilot: d: e", ""]
  ],
  [
    "a record line right after it",
    ["- rejected: Codex: a: b", "not applied: Copilot: the lock leaks: owner said no"],
    ["rejected: Codex: a: b", ""]
  ],
  [
    "an indented record line right after it",
    ["  rejected: Codex: a: b", "  not applied: Copilot: c: d"],
    ["rejected: Codex: a: b", ""]
  ],
  [
    "a deeper record line with a capital letter behind a mark with no space",
    ["- rejected: Codex: a: b", "  -Not applied: Copilot: c: d"],
    ["rejected: Codex: a: b", ""]
  ],
  [
    "its own nested list",
    [
      "- rejected: Codex: a: not a bug, because",
      "  - finally frees it",
      "  - the test covers it",
      "- fixed: c"
    ],
    ["rejected: Codex: a: not a bug, because", ""]
  ],
  [
    "a deeper item after a correct entry that follows it",
    [
      "  rejected: Codex: a: b",
      "rejected: Copilot: c: not a bug, because",
      "  - still open: Codex: the lock leaks"
    ],
    ["rejected: Codex: a: b", "rejected: Copilot: c: not a bug, because", ""]
  ],
  [
    "a deeper item after a numbered entry",
    ["1. rejected: Codex: a: b", "  - still open: Copilot: c"],
    ["rejected: Codex: a: b", ""]
  ]
]) {
  test(`collect-rejected leaves out of a wrong-form entry ${name}`, () => {
    const repo = makeRepo();
    commit(repo, `[#7] Address review round 1\n\n${body.join("\n")}\n`);
    const result = collect(repo);
    assert.equal(result.status, 3, result.stderr);
    assert.equal(result.stdout, `${expected.join("\n")}\n`);
  });
}

test("collect-rejected leaves out the other lines of the round record", () => {
  const repo = makeRepo();
  commit(
    repo,
    [
      "[#7] Address review round 1",
      "",
      "rejected: a: b: c",
      "",
      "not applied: d: e: f",
      "",
      "head moved: the next round reviews the whole branch",
      "",
      "reviewed head: 0123456789abcdef0123456789abcdef01234567",
      "",
      "loop ended: no finding changed a requirement or a contract",
      ""
    ].join("\n")
  );
  const result = collect(repo);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, "rejected: a: b: c\n\n");
});

// The body of a round commit in the form of REVIEW-LOOP.md "The record of a round".
const NEW_FORM = "Code review round 2 (2026-12-04, head 0123abc): Codex needs-attention, 6 findings; docs check approve";
const newRound = (...lines) => ["[#7] Address review round 2", "", NEW_FORM, "", ...lines, ""].join("\n");

test("collect-rejected prints the rejected, repeat and owner's choice lines of the new form only", () => {
  const repo = makeRepo();
  commit(
    repo,
    newRound(
      "fixed: Codex: the lock leaks",
      "",
      "rejected: Codex: the name is odd: wording only: the name matches its file",
      "",
      "repeat: docs check: a page is long: same reason as round 1: by design: one page is easier to find",
      "",
      "not applied: Codex: a test is slow: the owner's choice",
      "",
      "not applied: Codex: a flag is missing: the owner stopped the loop",
      "",
      "not applied: Codex: the owner's choice is lost: unclear: no way to see it",
      "",
      "loop ended: no finding changed a requirement or a contract"
    )
  );
  const result = collect(repo);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    result.stdout,
    [
      "rejected: Codex: the name is odd: wording only: the name matches its file",
      "",
      "repeat: docs check: a page is long: same reason as round 1: by design: one page is easier to find",
      "",
      "not applied: Codex: a test is slow: the owner's choice",
      "",
      ""
    ].join("\n")
  );
});

test("collect-rejected leaves out a fixed or open line that follows an entry with no blank line", () => {
  const repo = makeRepo();
  commit(
    repo,
    newRound(
      "rejected: a: b: wrong: c",
      "fixed: a: d",
      "repeat: a: e: same reason as round 1: wrong: f",
      "not applied: a: g: unclear: h"
    )
  );
  const result = collect(repo);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, "rejected: a: b: wrong: c\n\nrepeat: a: e: same reason as round 1: wrong: f\n\n");
});

for (const line of [
  "- not applied: Codex: the lock leaks: unclear: no way to see it",
  "  fixed: Codex: d",
  "loop ended: no finding changed a requirement or a contract"
]) {
  test(`collect-rejected prints only the entry line of the new form before ${JSON.stringify(line)}`, () => {
    const repo = makeRepo();
    commit(repo, newRound("rejected: Codex: a: wrong: b", line));
    const result = collect(repo);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, "rejected: Codex: a: wrong: b\n\n");
  });
}

for (const line of [
  "not applied: Codex: a fallback is missing: unclear: depends on who decides: the owner's choice",
  "not applied: Codex: the owner's choice"
]) {
  test(`collect-rejected leaves out ${JSON.stringify(line)}`, () => {
    const repo = makeRepo();
    commit(repo, newRound(line));
    const result = collect(repo);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, "");
  });
}

test("collect-rejected reads a branch with an old and a new body", () => {
  const repo = makeRepo();
  commit(repo, ROUND_1);
  commit(repo, newRound("repeat: Codex: the lock leaks: same reason as round 1: wrong: finally frees it").replace(/\n/g, "\r\n"));
  const result = collect(repo);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    result.stdout,
    [
      "repeat: Codex: the lock leaks: same reason as round 1: wrong: finally frees it",
      "",
      "rejected: Codex: the lock leaks: the lock is freed in finally",
      "on every path.",
      "",
      ""
    ].join("\n")
  );
});

test("collect-rejected reads an old body as before when its text looks like the new form", () => {
  const repo = makeRepo();
  commit(
    repo,
    [
      "[#7] Address review round 1",
      "",
      "rejected: Codex: the lock leaks: wrong: finally frees it",
      "fixed: in an earlier commit",
      "",
      "repeat: Codex: x: same reason as round 1: wrong: y",
      "",
      "- repeat: Codex: x: same reason as round 1: wrong: y",
      "",
      "not applied: Codex: z: the owner's choice",
      ""
    ].join("\n")
  );
  const result = collect(repo);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, "rejected: Codex: the lock leaks: wrong: finally frees it\nfixed: in an earlier commit\n\n");
});

for (const [line, right] of [
  ["- rejected: a: b: wrong: c", "rejected: a: b: wrong: c"],
  ["  Repeat: a: b: same reason as round 1: wrong: c", "repeat: a: b: same reason as round 1: wrong: c"],
  ["1. not applied: a: b: the owner's choice", "not applied: a: b: the owner's choice"],
  ["  not applied: Codex: a test is slow: The owner's choice", "not applied: Codex: a test is slow: the owner's choice"]
]) {
  test(`collect-rejected sets right the new-form line ${JSON.stringify(line)}`, () => {
    const repo = makeRepo();
    const sha = commit(repo, newRound(line, "", "- fixed: a: d", "", "- not applied: a: e: unclear: f"));
    const result = collect(repo);
    assert.equal(result.status, 3, result.stderr);
    assert.equal(result.stdout, `${right}\n\n`);
    assert.ok(result.stderr.includes(`${sha} "[#7] Address review round 2": ${JSON.stringify(line)}`), result.stderr);
    assert.ok(result.stderr.includes('"The record of a round"'), result.stderr);
    assert.ok(!result.stderr.includes("- fixed:") && !result.stderr.includes("unclear"), result.stderr);
  });
}

test("collect-rejected neither flags nor prints a column-0 entry in another case", () => {
  const repo = makeRepo();
  commit(repo, "[#7] Address review round 1\n\nRejected: a: b: c\n");
  const result = collect(repo);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, "");
});

test("collect-rejected reads only first-parent round commits of this ticket", () => {
  const repo = makeRepo();
  commit(repo, "[#8] Address review round 1\n\nrejected: other ticket: x: y\n");
  commit(repo, "[#7] Fix the lock\n\nrejected: not a round commit: x: y\n");
  git(repo, "checkout", "-b", "side", "HEAD~2");
  commit(repo, "[#7] Address review round 1\n\nrejected: side branch: x: y\n");
  git(repo, "checkout", "main");
  git(repo, "merge", "--no-ff", "-m", "Merge side", "side");
  commit(repo, ROUND_2);
  const result = collect(repo);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, "rejected: Copilot: wording: wording only, from round 3 on\n\n");
});

for (const [name, args] of [
  ["no argument", []],
  ["0", ["0"]],
  ["01", ["01"]],
  ["abc", ["abc"]],
  ["+1", ["+1"]],
  [" 1", [" 1"]],
  ["an empty argument", [""]],
  ["two arguments", ["7", "8"]]
]) {
  test(`collect-rejected rejects ${name} before calling git`, () => {
    const result = collect(makeTempDir("collect-rejected-args-"), args);
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /usage: node collect-rejected\.mjs <issue number>/);
  });
}

test("collect-rejected exits 2 outside a git repo", () => {
  const result = collect(makeTempDir("collect-rejected-nogit-"));
  assert.equal(result.status, 2);
  assert.match(result.stderr, /^git failed: /);
});

test("collect-rejected exits 2 when origin/main is missing", () => {
  const repo = makeRepo({ originMain: false });
  const result = collect(repo);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /^git failed: /);
});
