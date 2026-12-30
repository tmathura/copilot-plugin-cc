import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

import { git, initGitRepo, makeTempDir, run } from "./helpers.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(ROOT, ".claude", "skills", "workflow-common", "review-rounds.mjs");
const FOLDER = ".specify/bugs/016-x";
const ROUNDS = `${FOLDER}/review-rounds.md`;
const FIRST = "Code review round 1 (2026-12-04, head 0123abc): Codex needs-attention, 1 findings";
const BODY = `${FIRST}\n\nfixed: Codex: the lock leaks`;
const PR_BODY = "PR review round 1 (2026-12-05, head 0123abd): Copilot approve";
const MESSAGE = `[#7] Address review round 1\n\n${BODY}\n`;
const EMPTY_FILE = "# Review rounds\n\n## Code review rounds\n";

function rounds(cwd, ...args) {
  return run(process.execPath, [SCRIPT, ...args], { cwd, timeout: 30_000 });
}

function expectExit(result, status, output = "") {
  assert.equal(result.error, undefined);
  assert.equal(result.status, status, result.stdout + result.stderr);
  if (output instanceof RegExp) {
    assert.match(result.stdout + result.stderr, output);
  } else {
    assert.equal(result.stdout + result.stderr, output);
  }
}

function write(repo, name, text) {
  const file = path.join(repo, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

const read = (repo, name = ROUNDS) => fs.readFileSync(path.join(repo, name), "utf8");

// --cleanup=verbatim keeps the message byte for byte, so CR reaches git.
function commit(repo, message, files = {}) {
  for (const [name, text] of Object.entries(files)) {
    write(repo, name, text);
  }
  git(repo, "add", "-A", "--", ".");
  const result = run("git", ["commit", "--allow-empty", "--cleanup=verbatim", "-F", "-"], { cwd: repo, input: message });
  assert.equal(result.status, 0, result.stderr);
  return git(repo, "rev-parse", "--short", "HEAD").trim();
}

// A repo whose origin/main is its first commit, as a ticket branch sees it. The path has a space.
function makeRepo({ files = {}, message = "base\n" } = {}) {
  const repo = path.join(makeTempDir("review-rounds-"), "a repo");
  fs.mkdirSync(repo);
  initGitRepo(repo);
  commit(repo, message, files);
  git(repo, "update-ref", "refs/remotes/origin/main", "HEAD");
  fs.mkdirSync(path.join(repo, FOLDER), { recursive: true });
  return repo;
}

function add(repo, message, folder = FOLDER) {
  const file = path.join(path.dirname(repo), "the message.txt");
  fs.writeFileSync(file, message);
  return rounds(repo, "add", folder, file);
}

const entry = (body, fence = "```") => `### ${body.split("\n")[0]}\n\n${fence}text\n${body}\n${fence}\n`;
const fileOf = (...bodies) => [EMPTY_FILE, ...bodies.map((body) => entry(body))].join("\n");

test("add makes the file, its title and its section", () => {
  const repo = makeRepo();
  expectExit(add(repo, MESSAGE, `${FOLDER}/`), 0);
  assert.equal(read(repo), fileOf(BODY));
});

test("add puts the next entry at the end, and the same entry changes nothing", () => {
  const repo = makeRepo();
  expectExit(add(repo, MESSAGE), 0);
  expectExit(add(repo, `[#7] Record PR review round 1\n\n${PR_BODY}\n`), 0);
  assert.equal(read(repo), fileOf(BODY, PR_BODY));
  expectExit(add(repo, MESSAGE), 0);
  assert.equal(read(repo), fileOf(BODY, PR_BODY));
});

test("add refuses another text under the same first line", () => {
  const repo = makeRepo();
  expectExit(add(repo, MESSAGE), 0);
  const result = add(repo, MESSAGE.replace("leaks", "is slow"));
  expectExit(result, 1, /another text/);
  assert.ok(result.stdout.includes(FIRST) && !result.stdout.includes("is slow"), result.stdout);
  assert.equal(read(repo), fileOf(BODY));
});

test("add leaves the text of the other sections alone", () => {
  const plan = `# Review rounds\n\n## Plan review rounds\n\n${entry("Plan review round 1 (2026-12-01): Codex approve")}`;
  const repo = makeRepo({ files: { [ROUNDS]: plan } });
  expectExit(add(repo, MESSAGE), 0);
  assert.equal(read(repo), `${plan}\n## Code review rounds\n\n${entry(BODY)}`);

  write(repo, ROUNDS, `${EMPTY_FILE}\n## Notes\n\n\`\`\`\n## Code review rounds\n\`\`\`\n\nMine.\n`);
  expectExit(add(repo, MESSAGE), 0);
  assert.equal(read(repo), `${fileOf(BODY)}\n## Notes\n\n\`\`\`\n## Code review rounds\n\`\`\`\n\nMine.\n`);
});

test("add takes a longer fence for a body with backtick fences, and check reads it", () => {
  const body = `${BODY}\n\n\`\`\`\`js\n### x\n\`\`\`\``;
  const repo = makeRepo();
  expectExit(add(repo, `[#7] Address review round 1\n\n${body}\n`), 0);
  assert.equal(read(repo), `${EMPTY_FILE}\n${entry(body, "`````")}`);
  commit(repo, `[#7] Address review round 1\n\n${body}\n`);
  expectExit(rounds(repo, "check", FOLDER), 0);
});

test("add writes a CRLF message with LF, and check reads a CRLF commit", () => {
  const repo = makeRepo();
  const message = MESSAGE.replace(/\n/g, "\r\n");
  expectExit(add(repo, message), 0);
  assert.equal(read(repo), fileOf(BODY));
  commit(repo, message);
  expectExit(rounds(repo, "check", FOLDER), 0);
});

test("add leaves out the trailer and the blank lines at the ends", () => {
  const repo = makeRepo();
  const message = `[#7] Address review round 1\n\n\n${BODY}\n\nCo-Authored-By: Someone <someone@example.com>\n\n`;
  expectExit(add(repo, message), 0);
  assert.equal(read(repo), fileOf(BODY));
  commit(repo, message);
  expectExit(rounds(repo, "check", FOLDER), 0);
});

test("add cleans the message as git commit -F does", () => {
  const repo = makeRepo();
  const message = `[#7] Address review round 1\n\n${FIRST}  \n\n\nfixed: Codex: the lock leaks \t\n\n# a line with a hash\n`;
  expectExit(add(repo, message), 0);
  assert.equal(read(repo), fileOf(`${BODY}\n\n# a line with a hash`));
  git(repo, "add", "--", ROUNDS);
  git(repo, "commit", "-q", "-F", path.join(path.dirname(repo), "the message.txt"));
  expectExit(rounds(repo, "check", FOLDER), 0);
});

test("add exits 2 for a message that is no round commit and for a file that it cannot read", () => {
  const repo = makeRepo();
  const result = add(repo, "[#7] Fix the lock\n\nSecret text.\n");
  expectExit(result, 2, /no round commit/);
  assert.ok(!result.stderr.includes("Secret"), result.stderr);
  expectExit(add(repo, `${BODY}\n`), 2, /no round commit/);
  expectExit(add(repo, Buffer.from([0xff, 0xfe, 0x41, 0x00])), 2, /cannot read/);
  expectExit(rounds(repo, "add", FOLDER, "no-such-file"), 2, /cannot read/);
  assert.ok(!fs.existsSync(path.join(repo, ROUNDS)));
});

test("check exits 0 with no round commit and no file", () => {
  const repo = makeRepo();
  commit(repo, "[#7] Fix the lock\n");
  expectExit(rounds(repo, "check", FOLDER), 0);
});

test("check accepts right entries next to the entry of an older ticket", () => {
  const old = "Code review round 1 (2026-11-01, head aaaaaaa): Codex approve";
  const repo = makeRepo({ files: { [ROUNDS]: fileOf(old) } });
  commit(repo, MESSAGE, { [ROUNDS]: fileOf(old, BODY, PR_BODY) });
  commit(repo, `[#7] Record PR review round 1\n\n${PR_BODY}\n`);
  expectExit(rounds(repo, "check", FOLDER), 0);
});

test("check reads the file of HEAD and names a missing entry", () => {
  const repo = makeRepo();
  const sha = commit(repo, MESSAGE);
  write(repo, ROUNDS, fileOf(BODY));
  expectExit(rounds(repo, "check", FOLDER), 1, `${sha} ${FIRST}: missing\n`);
});

for (const [name, text, state] of [
  ["a different entry", fileOf(BODY.replace("leaks", "is slow")), "different"],
  ["an entry with no fence", `${EMPTY_FILE}\n### ${BODY}\n`, "different"],
  ["a double entry", fileOf(BODY, BODY), "more than once"]
]) {
  test(`check names ${name}`, () => {
    const repo = makeRepo();
    const sha = commit(repo, MESSAGE, { [ROUNDS]: text });
    expectExit(rounds(repo, "check", FOLDER), 1, `${sha} ${FIRST}: ${state}\n`);
  });
}

const LEFTOVER = BODY.replace("0123abc", "4567def");
const CHANGED = BODY.replace("1 findings", "2 findings");
for (const [name, body, text] of [
  ["a leftover entry with another first line", LEFTOVER, fileOf(LEFTOVER, BODY)],
  ["an entry with a changed first line next to the right one", CHANGED, fileOf(BODY, CHANGED)]
]) {
  test(`check names ${name}`, () => {
    const repo = makeRepo();
    commit(repo, MESSAGE, { [ROUNDS]: text });
    expectExit(rounds(repo, "check", FOLDER), 1, `${body.split("\n")[0]}: no round commit has it\n`);
  });
}

test("check counts a round commit on a merged side branch, but not the merge commit", () => {
  const repo = makeRepo();
  git(repo, "checkout", "-q", "-b", "side");
  const sha = commit(repo, MESSAGE);
  git(repo, "checkout", "-q", "main");
  git(repo, "merge", "-q", "--no-ff", "-m", "Merge side", "-m", PR_BODY, "side");
  expectExit(rounds(repo, "check", FOLDER), 1, `${sha} ${FIRST}: missing\n`);
  commit(repo, "[#7] Restore the review records\n", { [ROUNDS]: fileOf(BODY) });
  expectExit(rounds(repo, "check", FOLDER), 0);
});

test("record-only accepts a right entry, with the title and the section", () => {
  const repo = makeRepo();
  commit(repo, MESSAGE);
  commit(repo, "[#7] Restore the review records\n", { [ROUNDS]: fileOf(BODY) });
  expectExit(rounds(repo, "record-only", "HEAD"), 0);
  // The entry goes before one that is there, so a line diff can cut the block at another place.
  commit(repo, `[#7] Record PR review round 1\n\n${PR_BODY}\n`, { [ROUNDS]: fileOf(PR_BODY, BODY) });
  expectExit(rounds(repo, "record-only", "HEAD"), 0);
});

test("record-only accepts an entry that stands in a commit on origin/main", () => {
  const repo = makeRepo({ message: `[#5] Old ticket (#6)\r\n\r\n## Review rounds\r\n\r\n${BODY.replace(/\n/g, "\r\n")}\r\n\r\nEnd.\r\n` });
  commit(repo, "[#7] Copy an old record\n", { [ROUNDS]: fileOf(BODY) });
  expectExit(rounds(repo, "record-only", "HEAD"), 0);
  commit(repo, "[#7] Copy a part of a line\n", { [ROUNDS]: fileOf(BODY, "Old ticket") });
  expectExit(rounds(repo, "record-only", "HEAD"), 1, /no commit has the entry/);
});

test("record-only accepts the bullet block of a squash commit under its own section", () => {
  const block = "* [#156] Address review round 1\n\nFixed one finding.\n\nrejected: Codex: the lock leaks: finally frees it";
  const repo = makeRepo({ message: `[#156] Old ticket (#157)\n\n* [#156] Fix the lock\n\n${block}\n\n* [#156] Address review round 2\n` });
  const text = `# Review rounds\n\n## Rounds from the squash commit\n\n${entry(block)}`;
  commit(repo, "[#7] Copy the old records\n", { [ROUNDS]: text });
  expectExit(rounds(repo, "record-only", "HEAD"), 0);
  commit(repo, "[#7] Copy a changed record\n", { [ROUNDS.replace("016-x", "017-y")]: text.replace("leaks", "waits") });
  expectExit(rounds(repo, "record-only", "HEAD"), 1, /no commit has the entry/);
});

for (const [name, files, reason] of [
  ["a changed line", { [ROUNDS]: fileOf(BODY.replace("leaks", "is slow")) }, /changes or removes/],
  ["a removed entry", { [ROUNDS]: EMPTY_FILE }, /changes or removes/],
  ["another file", { [ROUNDS]: fileOf(BODY, PR_BODY), "a b.txt": "x\n" }, /a b\.txt/],
  ["a record file in a subfolder", { [`${FOLDER}/sub/review-rounds.md`]: fileOf(BODY) }, /sub\/review-rounds\.md/],
  ["an invented entry", { [ROUNDS]: fileOf(BODY, "Code review round 9 (x): y") }, /no commit has the entry/],
  ["free text", { [ROUNDS]: `${fileOf(BODY)}\nSome secret.\n` }, /not an entry/],
  ["an empty commit", {}, /changes no file/]
]) {
  test(`record-only refuses ${name}`, () => {
    const repo = makeRepo({ files: { [ROUNDS]: fileOf(BODY) } });
    commit(repo, MESSAGE);
    commit(repo, `[#7] Record PR review round 1\n\n${PR_BODY}\n`, files);
    const result = rounds(repo, "record-only", "HEAD");
    expectExit(result, 1, reason);
    assert.equal(result.stdout.trimEnd().split("\n").length, 1);
    assert.ok(!result.stdout.includes("secret"), result.stdout);
  });
}

test("record-only refuses a deleted record file and a merge commit", () => {
  const repo = makeRepo({ files: { [ROUNDS]: fileOf(BODY) } });
  git(repo, "checkout", "-q", "-b", "side");
  commit(repo, "side\n", { "a.txt": "x\n" });
  git(repo, "checkout", "-q", "main");
  git(repo, "merge", "-q", "--no-ff", "-m", "Merge side", "side");
  expectExit(rounds(repo, "record-only", "HEAD"), 1, /merge commit/);
  fs.rmSync(path.join(repo, ROUNDS));
  commit(repo, "delete\n");
  expectExit(rounds(repo, "record-only", "HEAD"), 1, /review-rounds\.md/);
});

const PAGE = `${FOLDER}/review.md`;
const OLD_PAGE = `${FOLDER}/review.html`;
const page = (snapshot) =>
  `<!-- spec-review-page: generated by build.py\nname="spec-review-snapshot" content="${snapshot}" -->\n`;
const ASSESSMENT = `${FOLDER}/assessment.md`;

test("current exits 0 when no Markdown file of the folder changed", () => {
  const repo = makeRepo();
  commit(repo, "x\n", { "a.md": "x\n", [ROUNDS]: EMPTY_FILE, [`${FOLDER}/a.txt`]: "x\n" });
  expectExit(rounds(repo, "current", `${FOLDER}/`), 0);
});

test("current exits 1 when there is no page", () => {
  const repo = makeRepo();
  commit(repo, "x\n", { [`${FOLDER}/checklists/A.MD`]: "x\n" });
  write(repo, PAGE, "not committed\n");
  expectExit(rounds(repo, "current", FOLDER), 1, /has no review\.md/);
});

test("current reads the verdict of the assessment", () => {
  const repo = makeRepo();
  commit(repo, "x\n", { [ASSESSMENT]: "# Bug\n\n- **Verdict**: invalid\n" });
  expectExit(rounds(repo, "current", FOLDER), 0);
  const sha = git(repo, "rev-parse", "--short", "HEAD").trim();
  commit(repo, "page\n", { [PAGE]: page(sha) });
  expectExit(rounds(repo, "current", FOLDER), 1, /invalid/);
  commit(repo, "by hand\n", { [PAGE]: "By hand\n" });
  expectExit(rounds(repo, "current", FOLDER), 0);
  fs.rmSync(path.join(repo, PAGE));
  commit(repo, "x\n", { [ASSESSMENT]: "# Bug\n\n- **Verdict**: valid\n- It is not invalid\n" });
  expectExit(rounds(repo, "current", FOLDER), 1, /has no review\.md/);
});

test("current exits 0 for a page with no marker in its head", () => {
  const repo = makeRepo();
  commit(repo, "x\n", { [`${FOLDER}/spec.md`]: "x\n", [PAGE]: `${"x".repeat(4000)}${page("abc1234")}` });
  expectExit(rounds(repo, "current", FOLDER), 0);
});

test("current compares the snapshot of the page with HEAD, without review-rounds.md", () => {
  const repo = makeRepo();
  const sha = commit(repo, "x\n", { [`${FOLDER}/spec.md`]: "x\n" });
  commit(repo, "page\n", { [PAGE]: page(sha) });
  expectExit(rounds(repo, "current", FOLDER), 0);
  commit(repo, MESSAGE, { [ROUNDS]: fileOf(BODY) });
  expectExit(rounds(repo, "current", FOLDER), 0);
  commit(repo, "x\n", { [`${FOLDER}/sub/review-rounds.md`]: "x\n" });
  expectExit(rounds(repo, "current", FOLDER), 1, /changed after/);
});

test("current takes a marked review.html only when there is no review.md", () => {
  const repo = makeRepo();
  const old = commit(repo, "x\n", { [`${FOLDER}/spec.md`]: "x\n" });
  const html = `<!doctype html>\n<!-- spec-review-page: generated by build.py -->\n<meta name="spec-review-snapshot" content="${old}">\n`;
  commit(repo, "page\n", { [OLD_PAGE]: html });
  expectExit(rounds(repo, "current", FOLDER), 0);
  expectExit(rounds(repo, "current", FOLDER, "--disk"), 1, /no regular file/);
  const sha = commit(repo, "x\n", { [`${FOLDER}/spec.md`]: "y\n" });
  expectExit(rounds(repo, "current", FOLDER), 1, /changed after the snapshot of .*review\.html/);
  write(repo, PAGE, page(sha));
  expectExit(rounds(repo, "current", FOLDER, "--disk"), 0);
  commit(repo, "page\n");
  expectExit(rounds(repo, "current", FOLDER), 0);
  commit(repo, "by hand\n", { [PAGE]: "By hand\n" });
  expectExit(rounds(repo, "current", FOLDER), 0);
  expectExit(rounds(repo, "current", FOLDER, "--disk"), 1, /review\.md on the disk has no marker/);
});

test("a commit of the page alone is no change of the folder's Markdown", () => {
  const repo = makeRepo();
  commit(repo, "page\n", { [PAGE]: page("abc1234") });
  expectExit(rounds(repo, "current", FOLDER), 0);
  const sha = commit(repo, "x\n", { [`${FOLDER}/spec.md`]: "x\n" });
  commit(repo, "page\n", { [PAGE]: page(sha) });
  expectExit(rounds(repo, "current", FOLDER), 0);
});

test("current --disk accepts a page that is not committed", () => {
  const repo = makeRepo();
  const sha = commit(repo, "x\n", { [`${FOLDER}/spec.md`]: "x\n" });
  write(repo, PAGE, page(sha));
  expectExit(rounds(repo, "current", FOLDER), 1, /has no review\.md in HEAD/);
  expectExit(rounds(repo, "current", `${FOLDER}/`, "--disk"), 0);
  commit(repo, MESSAGE, { [PAGE]: page("abc1234"), [ROUNDS]: fileOf(BODY) });
  write(repo, PAGE, page(sha));
  expectExit(rounds(repo, "current", FOLDER, "--disk"), 0);
  commit(repo, "x\n", { [`${FOLDER}/spec.md`]: "y\n" });
  expectExit(rounds(repo, "current", FOLDER, "--disk"), 1, /changed after/);
});

test("current --disk needs a page, also when no Markdown file of the folder changed", () => {
  const repo = makeRepo();
  expectExit(rounds(repo, "current", FOLDER), 0);
  expectExit(rounds(repo, "current", FOLDER, "--disk"), 1, /no regular file/);
  const sha = commit(repo, "page\n", { [PAGE]: page("HEAD") });
  fs.rmSync(path.join(repo, PAGE));
  expectExit(rounds(repo, "current", FOLDER, "--disk"), 1, /no regular file/);
  fs.mkdirSync(path.join(repo, PAGE));
  expectExit(rounds(repo, "current", FOLDER, "--disk"), 1, /no regular file/);
  fs.rmdirSync(path.join(repo, PAGE));
  write(repo, PAGE, page(sha));
  expectExit(rounds(repo, "current", FOLDER, "--disk"), 0);
});

test("current --disk refuses a page that is a link", (t) => {
  const repo = makeRepo();
  write(repo, "target.txt", page(git(repo, "rev-parse", "--short", "HEAD").trim()));
  try {
    fs.symlinkSync(path.join(repo, "target.txt"), path.join(repo, PAGE), "file");
  } catch (error) {
    if (error.code !== "EPERM") {
      throw error;
    }
    t.skip("this Windows account cannot make a file link");
    return;
  }
  expectExit(rounds(repo, "current", FOLDER, "--disk"), 1, /no regular file/);
});

test("current --disk refuses a page with no marker in its head", () => {
  const repo = makeRepo();
  const sha = commit(repo, "x\n", { [`${FOLDER}/spec.md`]: "x\n" });
  write(repo, PAGE, `${"x".repeat(4000)}${page(sha)}`);
  expectExit(rounds(repo, "current", FOLDER, "--disk"), 1, /no marker/);
});

test("current --disk refuses a page when the verdict in HEAD is invalid", () => {
  const repo = makeRepo();
  const sha = commit(repo, "x\n", { [ASSESSMENT]: "# Bug\n\n- **Verdict**: invalid\n" });
  write(repo, PAGE, page(sha));
  write(repo, ASSESSMENT, "# Bug\n\n- **Verdict**: valid\n");
  expectExit(rounds(repo, "current", FOLDER, "--disk"), 1, /verdict of the assessment is invalid/);
});

test("current --disk exits 2 for a page that it cannot read", () => {
  const repo = makeRepo();
  write(repo, PAGE, Buffer.from([0xff, 0xfe, 0x41, 0x00]));
  expectExit(rounds(repo, "current", FOLDER, "--disk"), 2, /cannot read/);
});

for (const [name, snapshot] of [
  ["a -wip snapshot", "HEAD-wip"],
  ["no snapshot", ""],
  ["an unknown snapshot", "0123456789"],
  ["a snapshot that is an option", "--output=x"]
]) {
  test(`current exits 1 for a page with ${name}`, () => {
    const repo = makeRepo();
    const sha = commit(repo, "x\n", { [`${FOLDER}/spec.md`]: "x\n" });
    commit(repo, "page\n", { [PAGE]: page(snapshot.replace("HEAD", sha)) });
    expectExit(rounds(repo, "current", FOLDER), 1, /snapshot/);
    expectExit(rounds(repo, "current", FOLDER, "--disk"), 1, /snapshot/);
  });
}

for (const args of [
  [],
  ["other", FOLDER],
  ["add", FOLDER],
  ["check"],
  ["check", FOLDER, "x"],
  ["check", ""],
  ["current", "../x"],
  ["current", "/x"],
  ["current", ".specify\\bugs\\016-x"],
  ["current", "--disk"],
  ["current", "--disk", FOLDER],
  ["current", FOLDER, "--disk", "--disk"],
  ["current", FOLDER, "--other"],
  ["check", FOLDER, "--disk"],
  ["check", "--disk"],
  ["record-only", "HEAD", "--disk"],
  ["add", FOLDER, "--disk"]
]) {
  test(`review-rounds exits 2 with the usage for ${JSON.stringify(args)}`, () => {
    expectExit(rounds(makeTempDir("review-rounds-args-"), ...args), 2, /^usage: node review-rounds\.mjs add /);
  });
}

test("review-rounds exits 2 when git fails", () => {
  expectExit(rounds(makeTempDir("review-rounds-nogit-"), "check", FOLDER), 2, /^git failed: /);
  const repo = makeRepo();
  expectExit(rounds(repo, "record-only", "no-such-commit"), 2, /^git failed: /);
  git(repo, "update-ref", "-d", "refs/remotes/origin/main");
  expectExit(rounds(repo, "check", FOLDER), 2, /^git failed: /);
  expectExit(rounds(repo, "current", FOLDER), 2, /^git failed: /);
});
