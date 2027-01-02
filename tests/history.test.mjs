import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

import { initGitRepo, makeTempDir, run } from "./helpers.mjs";
import {
  FIELDS,
  FIELDS_MARK,
  NOT_RECORDED,
  OWN_KEYS,
  PATTERNS,
  REPO,
  baseTools,
  build,
  check,
  countOf,
  defaultWrite,
  exportHistory,
  filled,
  findSensitive,
  isGenerated,
  headings,
  parseEntry,
  parseTop,
  raisedVersion,
  redact,
  renderTop,
  run as runCommand,
  sha256
} from "../scripts/history.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(ROOT, "scripts", "history.mjs");
const SHA = (letter) => letter.repeat(40);
const URL = `https://github.com/${REPO}`;

// ---------------------------------------------------------------------------------------------
// Fixtures: what GitHub and git give

function issue(number, more = {}) {
  return {
    number,
    title: `Issue ${number}`,
    state: "closed",
    state_reason: "completed",
    labels: [{ name: "enhancement" }],
    user: { login: "tmathura" },
    created_at: "2026-11-01T10:00:00Z",
    updated_at: "2026-11-02T10:00:00Z",
    closed_at: "2026-11-02T10:00:00Z",
    html_url: `${URL}/issues/${number}`,
    body: "## Problem\n\nText.",
    ...more
  };
}

const FULL_BODY = "## Problem\n\nP.\n\n## Change\n\nC.\n\n## Testing\n\nT.\n\n## Plan comparison\n\nPC.\n\n## Review rounds\n\nR.\n\n## State\n\nS.";

function pull(number, more = {}) {
  const ticket = more.ticket ?? number - 1;
  return {
    number,
    title: `[#${ticket}] Change ${ticket}`,
    state: "closed",
    draft: false,
    labels: [],
    user: { login: "tmathura" },
    created_at: "2026-11-01T11:00:00Z",
    updated_at: "2026-11-03T10:00:00Z",
    closed_at: "2026-11-03T10:00:00Z",
    merged_at: "2026-11-03T10:00:00Z",
    merge_commit_sha: SHA("a"),
    head: { ref: `feature/${ticket}-change`, repo: { full_name: REPO } },
    base: { ref: "main" },
    html_url: `${URL}/pull/${number}`,
    body: FULL_BODY,
    ...more
  };
}

function comment(number, more = {}) {
  return {
    issue_url: `https://api.github.com/repos/${REPO}/issues/${number}`,
    user: { login: "tmathura" },
    created_at: "2026-11-03T12:00:00Z",
    updated_at: "2026-11-03T12:00:00Z",
    html_url: `${URL}/issues/${number}#issuecomment-${more.id ?? 1}`,
    body: "A comment.",
    ...more
  };
}

function release(tag, more = {}) {
  return {
    tag_name: tag,
    name: tag,
    draft: false,
    prerelease: false,
    author: { login: "tmathura" },
    created_at: "2026-11-03T13:00:00Z",
    published_at: "2026-11-03T13:00:00Z",
    target_commitish: SHA("a"),
    html_url: `${URL}/releases/tag/${tag}`,
    body: "Notes.",
    ...more
  };
}

const thread = (more = {}) => ({
  isResolved: true,
  isOutdated: false,
  path: "a.ts",
  line: 3,
  comments: {
    pageInfo: { hasNextPage: false },
    nodes: [{ author: { login: "coderabbitai" }, createdAt: "2026-11-03T09:00:00Z", url: `${URL}/pull/2#discussion_r1`, body: "A finding." }]
  },
  ...more
});

function httpError(text) {
  return Object.assign(new Error(text), { stderr: text });
}

// A fake `gh` and `git` for one state of GitHub. `fail(args)` makes a call throw.
function fakes(state) {
  const calls = [];
  const paged = (items) => JSON.stringify(state.pageSize ? chunk(items, state.pageSize) : [items]);
  const gh = (args) => {
    calls.push(args.join(" "));
    if (state.fail?.("gh", args)) {
      throw httpError("gh: HTTP 500");
    }
    const target = args[args.length - 1];
    if (args[1] === "graphql" && args.some((arg) => arg.startsWith("id="))) {
      // The comments of one thread: its `allComments`, `threadPage` to a page.
      const id = args.find((arg) => arg.startsWith("id=")).slice(3);
      const all = Object.values(state.threads ?? {}).flat().find((item) => item.id === id).allComments;
      const from = Number(args.find((arg) => arg.startsWith("after="))?.slice(6) ?? 0);
      const size = state.threadPage ?? all.length;
      const hasNextPage = from + size < all.length;
      return JSON.stringify({
        data: { node: { comments: { pageInfo: { hasNextPage, endCursor: hasNextPage ? String(from + size) : null }, nodes: all.slice(from, from + size) } } }
      });
    }
    if (args[1] === "graphql") {
      const number = Number(args.find((arg) => arg.startsWith("n=")).slice(2));
      const all = state.threads?.[number] ?? [];
      if (state.noThreads) {
        return JSON.stringify({ data: { repository: { pullRequest: null } } });
      }
      // With `threadPage`, the threads come that many to a page; the cursor is the next index.
      const from = Number(args.find((arg) => arg.startsWith("after="))?.slice(6) ?? 0);
      const size = state.threadPage ?? all.length;
      const nodes = all.slice(from, from + size);
      const hasNextPage = from + size < all.length;
      return JSON.stringify({
        data: { repository: { pullRequest: { reviewThreads: { pageInfo: { hasNextPage, endCursor: hasNextPage ? (state.threadCursor ?? String(from + size)) : null }, nodes } } } }
      });
    }
    const api = target.replace(`repos/${REPO}/`, "");
    if (api.startsWith("issues/comments")) {
      return paged(state.comments ?? []);
    }
    const commented = /^issues\/(\d+)\/comments/.exec(api);
    if (commented) {
      return paged((state.comments ?? []).filter((item) => item.issue_url.endsWith(`/${commented[1]}`)));
    }
    if (api.startsWith("issues?")) {
      return paged([...(state.issues ?? []), ...(state.pulls ?? []).map((item) => ({ ...item, pull_request: {} }))]);
    }
    if (api.startsWith("pulls?")) {
      return paged(state.pulls ?? []);
    }
    let match = /^pulls\/(\d+)\/(files|reviews)/.exec(api);
    if (match) {
      const list = match[2] === "files" ? state.files?.[match[1]] : state.reviews?.[match[1]];
      return paged(match[2] === "files" ? (list ?? []).map((file) => (typeof file === "string" ? { filename: file } : file)) : list ?? []);
    }
    if (api.startsWith("releases")) {
      return paged(state.releases ?? []);
    }
    match = /^git\/ref\/tags\/(.+)$/.exec(api);
    if (match) {
      const tag = state.tags?.[match[1]];
      if (!tag) {
        throw httpError("gh: Not Found (HTTP 404)");
      }
      if (tag === "list") {
        // GitHub's answer when other tags start with this name.
        return JSON.stringify([{ ref: `refs/tags/${match[1]}.1`, object: { type: "commit", sha: SHA("e") } }]);
      }
      return JSON.stringify({ ref: `refs/tags/${decodeURIComponent(match[1])}`, object: typeof tag === "string" ? { type: "commit", sha: tag } : { type: "tag", sha: tag.object } });
    }
    match = /^git\/tags\/(.+)$/.exec(api);
    if (match) {
      // A tag object points to a commit, or (with `tag`) to another tag object.
      const objects = Object.values(state.tags).flatMap(function chain(item) {
        return typeof item === "object" ? [item, ...(item.tag ? chain(item.tag) : [])] : [];
      });
      const tag = objects.find((item) => item.object === match[1]);
      return JSON.stringify({ object: tag.tag ? { type: "tag", sha: tag.tag.object } : { type: "commit", sha: tag.commit } });
    }
    throw new Error(`unexpected gh call: ${args.join(" ")}`);
  };
  const git = (args) => {
    calls.push(`git ${args.join(" ")}`);
    if (state.fail?.("git", args)) {
      throw httpError("git: fatal");
    }
    if (args[0] === "fetch" || args[0] === "ls-files") {
      return "";
    }
    if (args[0] === "ls-tree" && args.includes("--full-tree")) {
      // The export base reader: a path that the ref does not have lists nothing, as in git.
      const file = args.at(-1).replace(/^:\(literal\)/, "");
      return state.base?.[file] === undefined ? "" : `100644 blob ${SHA("0")}\t${file}\0`;
    }
    if (args[0] === "ls-tree") {
      return state.noPackage?.includes(args[1]) ? "" : `100644 blob ${SHA("0")}\tpackage.json\n`;
    }
    if (args[0] === "ls-remote") {
      return (state.remoteTags ?? []).map((tag) => `${SHA("0")}\trefs/tags/${tag}\n`).join("");
    }
    if (args[0] === "merge-base") {
      return "branch-start\n";
    }
    if (args[0] === "check-ignore") {
      throw new Error("not ignored");
    }
    if (args[0] === "diff") {
      return (state.changed ?? []).join("\0");
    }
    if (args[0] === "show") {
      const [ref, file] = args[1].split(/:(.*)/);
      if (file === "package.json") {
        if (state.badPackage) {
          return "not json";
        }
        return JSON.stringify({ version: state.versions?.[ref] ?? "0.1.0" });
      }
      if (state.base?.[file] === undefined) {
        throw new Error("no such file at the ref");
      }
      return state.base[file];
    }
    throw new Error(`unexpected git call: ${args.join(" ")}`);
  };
  return { gh, git, calls };
}

function chunk(items, size) {
  const pages = [];
  for (let at = 0; at < items.length; at += size) {
    pages.push(items.slice(at, at + size));
  }
  return pages.length > 0 ? pages : [[]];
}

// GitHub moves `updated_at` of an item with each change to it or to its comments and reviews. The
// fixtures change an item with no new time, so this gives the time that GitHub would give. With
// `still` in the state, each item keeps the time that the test wrote.
const served = new Map();
function withTimes(root, state) {
  if (state.still) {
    return state;
  }
  const seen = served.get(root) ?? served.set(root, new Map()).get(root);
  const timed = (item) => {
    const comments = (state.comments ?? []).filter((one) => one.issue_url.endsWith(`/${item.number}`));
    const print = JSON.stringify([item, comments, state.reviews?.[item.number], state.threads?.[item.number]]);
    const last = seen.get(item.number);
    let at = item.updated_at;
    if (last !== undefined && at <= last.at) {
      at = last.print === print ? last.at : new Date(Date.parse(last.at) + 1000).toISOString().replace(".000Z", "Z");
    }
    seen.set(item.number, { print, at });
    return { ...item, updated_at: at };
  };
  return { ...state, issues: state.issues?.map(timed), pulls: state.pulls?.map(timed) };
}

function runExport(root, state, more = {}) {
  const log = [];
  const { gh, git, calls } = fakes(withTimes(root, state));
  const code = exportHistory({ root, gh, git, log: (line) => log.push(line), ...more });
  return { code, log: log.join("\n"), calls };
}

const read = (root, file) => fs.readFileSync(path.join(root, file), "utf8");
const exists = (root, file) => fs.existsSync(path.join(root, file));
const DEVELOPMENT = "docs/development.md";
// A repo root with the one hand-written file that the generated pages link to.
function makeRoot() {
  const root = makeTempDir();
  fs.mkdirSync(path.join(root, "docs"));
  fs.writeFileSync(path.join(root, DEVELOPMENT), "# Development\n");
  return root;
}
// The files that the command wrote.
const tree = (root) =>
  fs
    .readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
    .filter((file) => file !== DEVELOPMENT)
    .sort();
const snapshot = (root) => Object.fromEntries(tree(root).map((file) => [file, read(root, file)]));
// The text of a raw copy without GitHub's "updated" time, which moves also when a change is undone.
const untimed = (text) => text.replace(/^updated_at: .*\n/m, "");

// The entry text with one field set by hand.
const setField = (text, name, value) => text.replace(new RegExp(`(## ${name}\\n\\n)[^\\n]*`), (_, start) => `${start}${value}`);

// One ticket: issue 1, merged PR 2.
const ONE = () => ({ issues: [issue(1)], pulls: [pull(2)], threads: { 2: [thread()] } });
const ENTRY = "docs/history/2026/11/ticket-001.md";
const RAW_PULL = "docs/history/github/2026/11/pull-002.md";
const RAW_ISSUE = "docs/history/github/2026/11/issue-001.md";
// The place of a find in the fixture release, which was made at 2026-11-03T13:00:00Z.
const RELEASE_PLACE = `${URL}/releases (the release that was created at 2026-11-03T13:00:00Z)`;
const CLEANED_RELEASE = "docs/history/github/2026/11/release-v1.0-[removed: private term].md";

// Made-up values, built from parts so that no file in the repo holds a real-looking secret.
const TOKEN = ["gh", "p_", "a1B2".repeat(9)].join("");
const TOKEN_2 = ["gh", "p_", "z9Y8".repeat(9)].join("");
const EMAIL = ["jane.doe", "corp.example.io"].join("@");
const EMAIL_2 = ["john.roe", "corp.example.io"].join("@");

// ---------------------------------------------------------------------------------------------
// Raw copies

test("the top block reads back to the same values", () => {
  const values = { kind: "issue", number: 7, title: 'A "title": with\\odd text', labels: ["bug"], closed_at: null };
  assert.deepEqual(parseTop(`${renderTop(values)}\nbody`), values);
});

test("a broken top block is an error", () => {
  assert.throws(() => parseTop("# no block\n"), /top block/);
  assert.throws(() => parseTop("---\nkind: \"issue\"\n"), /no end line/);
  assert.throws(() => parseTop("---\nkind: issue\n---\n"), /not JSON/);
  assert.throws(() => parseTop("---\nnumber: 1\n---\n"), /no `kind`/);
  // The message names the line by its number, and never repeats its text.
  assert.throws(
    () => parseTop(`---\nkind: "issue"\nToken ${TOKEN}\n---\n`),
    (error) => /^line 3 of the top block is not `key: value`$/.test(error.message) && !error.message.includes(TOKEN)
  );
});

test("a title with Markdown link text makes no link in the built pages", () => {
  const root = makeRoot();
  const title = "Fix [label](missing.md) rendering";
  const state = {
    // A label can hold the same text: a type label goes into an entry, each label into open.md.
    issues: [
      issue(1, { title, labels: [{ name: "bug" }, { name: "a](missing.md)" }] }),
      issue(5, { title, state: "open", closed_at: null, labels: [{ name: "a](missing.md)" }] })
    ],
    pulls: [pull(2), pull(3, { title: `Show ${title}` })]
  };
  assert.equal(runExport(root, state).code, 0);
  assert.deepEqual(check(root), []);
  assert.match(read(root, "docs/history/open.md"), /Fix \\\[label\\\]\(missing\.md\) rendering\]\(/);
  // Nor does `]:` (a definition after the list mark), or a backslash at the end of a title.
  const titles = ["[bug]: crash on startup", "Fix path ending with \\", "Support `[ref]: url` lines", "a \\`[x](gone.md) \\` b", "Use ``` fences and `[a](gone.md)`", "Fix ` parsing", "Handle `]` in names", "Count the items in #", "Count the items in\t#", "Count the items in # ", "Line\u2028and paragraph\u2029marks"];
  for (const other of titles) {
    const more = makeRoot();
    const labels = [{ name: "a](missing.md)" }, { name: "a` [x](gone.md) `b" }];
    const titled = { issues: [issue(1, { title: other }), issue(5, { title: other, labels, state: "open", closed_at: null })], pulls: [pull(2, { title: other })] };
    assert.equal(runExport(more, titled).code, 0);
    assert.deepEqual(check(more), [], other);
    // The top block gives the title back as it was.
    assert.equal(parseTop(read(more, "docs/history/github/2026/11/issue-001.md")).title, other);
    // Each backtick, backslash and bracket is escaped, so the link around the title holds.
    if (other === "Handle `]` in names") {
      assert.ok(read(more, "docs/history/open.md").includes("- [#5 Handle \\`\\]\\` in names](github/"), read(more, "docs/history/open.md"));
    }
    if (other.startsWith("Count the items in")) {
      // The heading of the entry keeps the # at the end, also after a tab or before a space.
      const heading = read(more, "docs/history/2026/11/pr-002.md").split("\n").find((line) => line.startsWith("# "));
      assert.match(heading, /^# PR #2 Count the items in[ \t]\\#[ \t]*$/, heading);
    }
  }
  // A label is in a code span, where check reads no link: its text stays exact.
  assert.ok(read(root, "docs/history/open.md").includes("(`a](missing.md)`)"));
});

// The clock on the wall also counts other programs, the disk and a computer that stands still.
function cpuMs(fn) {
  const before = process.cpuUsage();
  fn();
  const { user, system } = process.cpuUsage(before);
  return (user + system) / 1000;
}

test("a problem that check returns never holds sensitive text of a file", () => {
  const root = makeRoot();
  assert.equal(runExport(root, ONE()).code, 0);
  fs.mkdirSync(path.join(root, "docs/decisions"), { recursive: true });
  const record = "docs/decisions/0001-x.md";
  // The third target only looks like a path in the history folder: it names no file, so it is
  // cleaned like other text.
  fs.writeFileSync(
    path.join(root, record),
    `# 0001. X\n\nSee [a](missing.md) and\n[b](${["/Users", "janedoe"].join("/")}/notes.md) and\n[c](../../docs/history/${TOKEN}).\n`
  );
  const problems = check(root).filter((problem) => problem.startsWith(`${record}: `));
  assert.ok(!problems.join("\n").includes(TOKEN));

  // A target with a `..` part that leaves the history folders, and one that only ends like a
  // history path, are cleaned too, also when the file that the text names exists.
  fs.mkdirSync(path.join(root, "acme-client"));
  fs.writeFileSync(path.join(root, "acme-client/none.md"), "x\n");
  fs.writeFileSync(path.join(root, "docs/history/none.md"), "x\n");
  // The same for a listed word and for a secret pattern that end inside such a path.
  const keyed = `${["pass", "word="].join("")}docs/history/Zx81kq00aa11`;
  fs.writeFileSync(
    path.join(root, record),
    "# 0001. X\n\n[d](docs/history/../../acme-client/none.md) and [e](../acmedocs/history/none.md) and\n" +
      `[f](../acme+docs/history/none.md) and [g](notes.md#${keyed}).\n`
  );
  const listed = check(root, { terms: ["acme-client", "acmedocs", "acme+docs"] }).filter((problem) => problem.includes("points to no file"));
  assert.equal(listed.length, 4);
  assert.ok(!listed.join("\n").includes("acme") && !listed.join("\n").includes("Zx81kq00aa11"), listed.join("\n"));

  // A path is cleaned as any text: a listed word in it is replaced, also when it names a file.
  // (One `..` too many makes the link dead.)
  fs.writeFileSync(path.join(root, record), "# 0001. X\n\n[h](../../../docs/history/none.md).\n");
  const named = check(root, { terms: ["none"] }).filter((problem) => problem.startsWith(`${record}: the link to`));
  assert.equal(named.length, 1);
  assert.ok(!named[0].includes("none") && named[0].includes("[removed: private term]"), named[0]);
  assert.ok(problems.includes(`${record}: the link to missing.md points to no file`));
  // A link that leaves the repo is dead, also when a file is there on this disk (a worktree sits
  // inside the main checkout).
  const outside = `${path.basename(root)}-outside.md`;
  fs.writeFileSync(path.join(root, "..", outside), "x\n");
  try {
    // Out and back in by the name of the root folder is outside too.
    fs.writeFileSync(path.join(root, record), `# 0001. X\n\n[o](../../../${outside}) [b](../../../${path.basename(root)}/${record})\n`);
    assert.deepEqual(check(root).filter((problem) => problem.startsWith(`${record}: the link to`)), [
      `${record}: the link to ../../../${outside} points outside the repo`,
      `${record}: the link to ../../../${path.basename(root)}/${record} points outside the repo`
    ]);
  } finally {
    fs.rmSync(path.join(root, "..", outside), { force: true });
  }
  // A link that starts with a slash is from the root of the repo; a name in another letter case
  // is no file on GitHub; a name that starts with two dots is in the repo.
  fs.writeFileSync(path.join(root, "docs/decisions/..notes.md"), "x\n");
  fs.writeFileSync(path.join(root, record), `# 0001. X\n\n[r](/${record}) [s](/${path.posix.basename(record)}) [c](${path.posix.basename(record).toUpperCase()}) [d](..notes.md)\n`);
  assert.deepEqual(check(root).filter((problem) => problem.startsWith(`${record}: the link to`)), [
    `${record}: the link to /${path.posix.basename(record)} points to no file`,
    `${record}: the link to ${path.posix.basename(record).toUpperCase()} points to no file`
  ]);
  fs.rmSync(path.join(root, "docs/decisions/..notes.md"));
  // A link that starts with two slashes names another site, and one with a drive letter a disk.
  fs.writeFileSync(path.join(root, record), `# 0001. X\n\n[h](//${record}) [w](C:/${record}) [f](file:///C:/${record}) [u](https://example.com/x)\n`);
  assert.deepEqual(check(root).filter((problem) => problem.startsWith(`${record}: the link to`)), [
    `${record}: the link to //${record} points outside the repo`,
    `${record}: the link to C:/${record} points outside the repo`,
    `${record}: the link to file:///C:/${record} points outside the repo`
  ]);
  // A line of many nested marks with no fence is read in linear time.
  const marksMs = cpuMs(() => filled(`${"> ".repeat(5000)}x\n${"-  ".repeat(5000)}x\n`));
  assert.ok(marksMs < 2000, `${marksMs} ms`);
  // A link in a fenced code block is an example, not a link.
  fs.writeFileSync(path.join(root, record), "# 0001. X\n\n```markdown\n[a](gone.md)\n```\n\n~~~\n[b](gone.md)\n~~~\n\n[c](gone.md)\n");
  assert.deepEqual(check(root).filter((problem) => problem.startsWith(`${record}: the link to`)), [`${record}: the link to gone.md points to no file`]);
  // A backtick after a line or paragraph mark (U+2028, U+2029) still makes the line no fence.
  fs.writeFileSync(path.join(root, record), "# 0001. X\n\n```a `b\n[c](gone.md)\n");
  assert.equal(check(root).filter((problem) => problem.startsWith(`${record}: the link to`)).length, 1);
  // A link target that holds one of those marks is read whole, inline or in a reference
  // definition: its first part names a file that exists, the whole target does not.
  fs.writeFileSync(path.join(root, "docs/decisions/real"), "x\n");
  for (const line of ["[c](real .md)", "[c]: real .md"]) {
    fs.writeFileSync(path.join(root, record), `# 0001. X\n\n${line}\n`);
    assert.equal(check(root).filter((problem) => problem.startsWith(`${record}: the link to`)).length, 1, JSON.stringify(line));
  }
  // A backslash escapes nothing in a code span, and an escaped backslash escapes no backtick.
  for (const line of ["Run `C:\\` then [c](gone.md) and `x`.", "Use \\\\`code` [c](gone.md) `y`."]) {
    fs.writeFileSync(path.join(root, record), `# 0001. X\n\n${line}\n`);
    assert.equal(check(root).filter((problem) => problem.startsWith(`${record}: the link to`)).length, 1, line);
  }
  // A backslash in a link target stays, a span runs on to the next line, and a link with a
  // title, in angle brackets or in a reference definition is read too.
  for (const line of ["[a](docs\\guide.md)", "[x](a\\_b.md)", "Use `foo\nbar` [c](gone.md) `x`.", "[a](gone.md \"t\")", "[a](<gone.md>)", "[a]: gone.md"]) {
    fs.writeFileSync(path.join(root, record), `# 0001. X\n\n${line}\n`);
    assert.equal(check(root).filter((problem) => problem.startsWith(`${record}: the link to`)).length, 1, line);
  }
  // A code span ends where its paragraph does: at a list item, a heading or a table row too.
  // A title may hold an escaped quote or sit on the next line, and so may a reference target.
  for (const line of ["- stray ` here\n- [c](gone.md) and `y`", "Stray ` here\n## [c](gone.md) `y`", "| stray ` | x |\n| [c](gone.md) | `y` |", "[a](gone.md \"t \\\" x\")", "[a](gone.md\n\"t\")", "[a]:\n  gone.md"]) {
    fs.writeFileSync(path.join(root, record), `# 0001. X\n\n${line}\n`);
    assert.equal(check(root).filter((problem) => problem.startsWith(`${record}: the link to`)).length, 1, line);
  }
  // A backslash that GitHub keeps in the URL is reported, also when the file exists on this disk.
  fs.mkdirSync(path.join(root, "docs/decisions/sub"), { recursive: true });
  fs.writeFileSync(path.join(root, "docs/decisions/sub/guide.md"), "# Guide\n");
  fs.writeFileSync(path.join(root, record), "# 0001. X\n\n[a](sub\\guide.md)\n");
  assert.ok(check(root).some((problem) => problem === `${record}: the link to sub\\guide.md holds a backslash, which GitHub keeps in the URL`), check(root).join("\n"));
  // An escaped mark in a target is the mark; an escaped ] starts no link; a footnote is no link.
  fs.writeFileSync(path.join(root, "docs/decisions/a_b.md"), "# A\n");
  fs.writeFileSync(path.join(root, record), "# 0001. X\n\n[a](a\\_b.md) and [b\\](gone.md) and a note.[^1]\n\n[^1]: Some note here.\n");
  assert.deepEqual(check(root).filter((problem) => problem.startsWith(`${record}:`)), []);
  fs.rmSync(path.join(root, "docs/decisions/sub"), { recursive: true });
  fs.rmSync(path.join(root, "docs/decisions/a_b.md"));
  // A file in the decisions folder with a name like a release run entry is no run entry: its
  // links are checked too.
  for (const name of ["release-run-notes.md", "Release-Run-notes.md"]) {
    const notes = `docs/decisions/${name}`;
    fs.writeFileSync(path.join(root, notes), "# Notes\n\n[a](gone.md)\n");
    assert.ok(check(root).some((problem) => problem.startsWith(`${notes}: the link to gone.md`)), check(root).join("\n"));
    fs.rmSync(path.join(root, notes));
  }
  // A span that the reader would pair in another way than GitHub, around a link: the link is
  // read. A reference definition after a quote or list mark is read too.
  for (const line of ["Use `x and\n===\n[c](gone.md) and `y`.", "> Use `foo\n> bar` and [c](gone.md) and `x`.", "Run `cmd\n| grep x` then [c](gone.md) and `y`.", "Text `code\n2. more` and [c](gone.md) and `x`.", "> [a]: gone.md\n\n[a]", "- [a]: gone.md"]) {
    fs.writeFileSync(path.join(root, record), `# 0001. X\n\n${line}\n`);
    assert.ok(check(root).some((problem) => problem.startsWith(`${record}: the link to gone.md`)), line);
  }
  // A long row of quote marks, or of spaces after a label, does not make check slow.
  fs.writeFileSync(path.join(root, record), `# 0001. X\n\n${"> ".repeat(40)}x\n\n[a]:${" ".repeat(200_000)}\n\n[b](${" ".repeat(200_000)}\n`);
  const checkMs = cpuMs(() => check(root));
  assert.ok(checkMs < 2000, `check took ${checkMs} ms`);
  // A `](` that check cannot read is reported.
  fs.writeFileSync(path.join(root, record), "# 0001. X\n\n[a](two words.md)\n");
  assert.ok(check(root).some((problem) => problem.startsWith(`${record}: a link that check cannot read, at line 3`)), check(root).join("\n"));
  // An escaped backtick opens no code span: the link after it is read.
  fs.writeFileSync(path.join(root, record), "# 0001. X\n\nUse \\`[c](gone.md) and `x`.\n");
  assert.equal(check(root).filter((problem) => problem.startsWith(`${record}: the link to`)).length, 1);
  // Code spans pair runs of the same length: a link between them is read.
  fs.writeFileSync(path.join(root, record), "# 0001. X\n\nRun ``a`b`` and [c](gone.md) `x`.\n");
  assert.equal(check(root).filter((problem) => problem.startsWith(`${record}: the link to`)).length, 1);
  // A backtick line with a backtick after its opener opens no code block: later links are read.
  fs.writeFileSync(path.join(root, record), "# 0001. X\n\n```npm test``` runs the tests.\n\n[c](gone.md)\n");
  assert.equal(check(root).filter((problem) => problem.startsWith(`${record}: the link to`)).length, 1);
  assert.ok(problems.some((problem) => /the link to .*\[removed: home folder path\].* points to no file$/.test(problem)), problems.join("\n"));
  assert.ok(!problems.join("\n").includes("janedoe"));
});

test("more read and write failures give exit 2 and leave the files as they were", () => {
  // A package.json that is no JSON, and an answer with no review threads.
  for (const [more, message] of [
    [{ badPackage: true }, /package\.json at a+ is not JSON/],
    [{ noThreads: true }, /gh gave no review threads for #2/]
  ]) {
    const root = makeRoot();
    const result = runExport(root, { ...ONE(), ...more });
    assert.equal(result.code, 2);
    assert.match(result.log, message);
    assert.deepEqual(tree(root), []);
  }

  // A kept copy on disk with a broken top block.
  const root = makeRoot();
  const state = { issues: [issue(1), issue(5)], pulls: [pull(2)] };
  assert.equal(runExport(root, state).code, 0);
  const kept = "docs/history/github/2026/11/issue-005.md";
  fs.writeFileSync(path.join(root, kept), read(root, kept).replace('kind: "issue"', "kind: issue"));
  const before = snapshot(root);
  const broken = runExport(root, { ...state, issues: [issue(1)] });
  assert.equal(broken.code, 2);
  assert.match(broken.log, /issue-005\.md: the value of `kind` in the top block is not JSON/);
  assert.deepEqual(snapshot(root), before);
  fs.rmSync(path.join(root, kept));

  // The marker file cannot be written: every pending file goes, and no old file changes.
  const whole = snapshot(root);
  const noMarker = runExport(root, { ...state, issues: [issue(1, { title: "A new title" })] }, {
    write: (full, text) => {
      if (full.endsWith(".all-pending-files-are-complete")) {
        throw new Error("disk full");
      }
      defaultWrite(full, text);
    }
  });
  assert.equal(noMarker.code, 2);
  assert.match(noMarker.log, /cannot write docs\/history\/\.all-pending-files-are-complete: disk full/);
  assert.deepEqual(snapshot(root), whole);

  // A marker that holds no list.
  fs.writeFileSync(path.join(root, "docs/history/.all-pending-files-are-complete"), "{}");
  const noList = runExport(root, state);
  assert.equal(noList.code, 2);
  assert.match(noList.log, /cannot read docs\/history\/\.all-pending-files-are-complete: it holds no list/);
});

test("a raw copy whose top block gives another kind than its file name is a build error", () => {
  const root = makeRoot();
  assert.equal(runExport(root, ONE()).code, 0);
  fs.writeFileSync(path.join(root, RAW_ISSUE), read(root, RAW_ISSUE).replace(/^kind: "issue"$/m, "kind: \"issues\""));
  assert.ok(check(root).some((problem) => problem.startsWith(`${RAW_ISSUE}: the top block gives the kind`)));
  // And for another number.
  const kept = read(root, RAW_ISSUE);
  fs.writeFileSync(path.join(root, RAW_ISSUE), kept.replace(/^kind: "issues"$/m, 'kind: "issue"').replace(/^number: 1$/m, "number: 3"));
  assert.ok(check(root).includes(`${RAW_ISSUE}: the top block names another item than the file name`), check(root).join("\n"));
  fs.writeFileSync(path.join(root, RAW_ISSUE), kept);
  // A copy with no list of headings is named, and check still reads the other files.
  const pullText = read(root, RAW_PULL);
  fs.writeFileSync(path.join(root, RAW_PULL), pullText.replace(/^headings: .*\n/m, ""));
  assert.ok(check(root).includes(`${RAW_PULL}: the top block has no valid \`headings\``), check(root).join("\n"));
  assert.ok(check(root).some((problem) => problem.startsWith(`${RAW_ISSUE}:`)));
  // So is one with no merge commit or merge date, and a run entry with no date.
  for (const key of ["merged_at", "merge_commit"]) {
    fs.writeFileSync(path.join(root, RAW_PULL), pullText.replace(new RegExp(`^${key}: .*\n`, "m"), ""));
    assert.ok(check(root).includes(`${RAW_PULL}: the top block has no valid \`${key}\``), check(root).join("\n"));
  }
  for (const key of ["merged_at", "merge_commit"]) {
    fs.writeFileSync(path.join(root, RAW_PULL), pullText.replace(new RegExp(`^${key}: .*$`, "m"), `${key}: null`));
    assert.ok(check(root).includes(`${RAW_PULL}: the top block of a merged PR has no \`merged_at\` or no \`merge_commit\``), check(root).join("\n"));
  }
  fs.writeFileSync(path.join(root, RAW_PULL), pullText);
  // The export stops on it too, before the copy could go as the old path of another item: here
  // the issue is gone on GitHub, and its copy says `pull`, which PR 1 is.
  fs.writeFileSync(path.join(root, RAW_ISSUE), read(root, RAW_ISSUE).replace(/^kind: "issues"$/m, "kind: \"pull\""));
  const before = snapshot(root);
  const stopped = runExport(root, { issues: [], pulls: [pull(1, { ticket: 1 }), pull(2)], threads: { 2: [thread()] } });
  assert.equal(stopped.code, 2);
  assert.ok(stopped.log.includes(`${RAW_ISSUE}: the top block gives another kind than the file name`), stopped.log);
  assert.deepEqual(snapshot(root), before);
  // The same for another number: the copy of issue 1 says issue 3, which is on GitHub.
  fs.writeFileSync(path.join(root, RAW_ISSUE), read(root, RAW_ISSUE).replace(/^kind: "pull"$/m, 'kind: "issue"').replace(/^number: 1$/m, "number: 3"));
  const renumbered = snapshot(root);
  const numbered = runExport(root, { issues: [issue(3)], pulls: [pull(2)], threads: { 2: [thread()] } });
  assert.equal(numbered.code, 2);
  assert.ok(numbered.log.includes(`${RAW_ISSUE}: the top block names another item than the file name`), numbered.log);
  assert.deepEqual(snapshot(root), renumbered);
});

test("a release whose tag starts with run- is a release copy, not a release run entry", () => {
  const root = makeRoot();
  assert.equal(runExport(root, { ...ONE(), releases: [release("run/1", { id: 61, body: "Notes of 61." })] }).code, 0);
  const copy = "docs/history/github/2026/11/release-run-1.md";
  assert.equal(parseTop(read(root, copy)).kind, "release");
  assert.deepEqual(check(root), []);
  // The release is deleted, and another release would take its file name: the kept copy stays.
  const clash = runExport(root, { ...ONE(), releases: [release("run-1", { id: 62 })] });
  assert.equal(clash.code, 2);
  assert.match(read(root, copy), /Notes of 61\./);
  // Deleted with no other release: the copy is kept and marked gone, once.
  assert.equal(runExport(root, ONE()).code, 0);
  assert.equal(parseTop(read(root, copy)).gone, true);
  assert.deepEqual(check(root), []);
});

test("headings outside code fences are found", () => {
  assert.deepEqual(headings("## One\r\ntext\n```\n## not this\n```\n##  Two  \n### three"), ["One", "Two"]);
});

test("an export writes the raw copies with LF and is the same on a second run", () => {
  const root = makeRoot();
  const state = ONE();
  state.issues[0].body = "## Problem\r\n\r\nLine.\r\n";
  state.comments = [comment(1, { body: `First\r\ncomment.\n<!-- ${"Ab0+/_-=".repeat(125)} -->\n${"x".repeat(999)}` })];
  state.reviews = { 2: [{ user: { login: "copilot" }, state: "COMMENTED", submitted_at: "2026-11-03T09:30:00Z", commit_id: SHA("b"), html_url: `${URL}/pull/2#r1`, body: "" }] };
  assert.equal(runExport(root, state).code, 0);
  const text = read(root, RAW_ISSUE);
  assert.ok(!text.includes("\r"));
  assert.equal(parseTop(text).title, "Issue 1");
  assert.deepEqual(parseTop(text).headings, ["Problem"]);
  assert.match(text, /\*\*Comment\*\* by `tmathura`, 2026-11-03T12:00:00Z/);
  // Encoded text that nobody can read is left out; a shorter run stays.
  assert.match(text, /<!-- \[left out: 1000 characters of encoded text\] -->\nx{999}\n/);
  const pullText = read(root, RAW_PULL);
  assert.equal(parseTop(pullText).merge_commit, SHA("a"));
  assert.match(pullText, /Review thread on `a\.ts` line 3 \(resolved\)/);
  assert.match(pullText, /_\(empty\)_/);
  const before = snapshot(root);
  assert.equal(runExport(root, state).code, 0);
  assert.deepEqual(snapshot(root), before);
});

test("the reader takes every page, and a PR in the issues list is no issue", () => {
  const root = makeRoot();
  const state = { pageSize: 1, issues: [issue(1), issue(3), issue(5)], pulls: [pull(2), pull(4)] };
  assert.equal(runExport(root, state).code, 0);
  const files = tree(root).filter((file) => file.includes("/github/"));
  assert.deepEqual(
    files.map((file) => path.basename(file)),
    ["README.md", "issue-001.md", "issue-003.md", "issue-005.md", "pull-002.md", "pull-004.md"]
  );
});

for (const [name, fail] of [
  ["a failed read", (tool, args) => tool === "gh" && args.at(-1).includes("releases")],
  ["a failed git fetch", (tool, args) => tool === "git" && args[0] === "fetch"],
  ["a failed git show of the merge commit", (tool, args) => tool === "git" && args[1] === `${SHA("a")}:package.json`],
  ["a failed git show of its parent", (tool, args) => tool === "git" && args[1] === `${SHA("a")}^:package.json`],
  ["a failed read of the PR file list", (tool, args) => tool === "gh" && args.at(-1).includes("/files")]
]) {
  test(`${name} gives exit 2 and leaves the files of an earlier run as they were`, () => {
    const root = makeRoot();
    const state = ONE();
    state.pulls.push(pull(9, { ticket: 1, head: { ref: "export/1-history", repo: { full_name: REPO } }, title: "[#1] Export the history of #1" }));
    state.files = { 9: ["docs/history/README.md"] };
    assert.equal(runExport(root, state).code, 0);
    const before = snapshot(root);
    state.issues.push(issue(5));
    // All is read: the version of a PR that has its copy needs no git call else.
    const result = runExport(root, { ...state, fail }, { full: true });
    assert.equal(result.code, 2);
    assert.deepEqual(snapshot(root), before);
  });
}

test("after a changed title of an open export PR is set back, removing the copy it caused leaves a clean record", () => {
  const root = makeRoot();
  const state = ONE();
  const exportPull = pull(9, {
    ticket: 1,
    head: { ref: "export/1-history", repo: { full_name: REPO } },
    title: "Changed title",
    state: "open",
    closed_at: null,
    merged_at: null,
    merge_commit_sha: null
  });
  state.pulls.push(exportPull);
  state.files = { 9: ["docs/history/README.md"] };
  const history = path.join(root, "docs/history");
  const named = (pattern) =>
    fs.readdirSync(history, { recursive: true }).filter((name) => pattern.test(name.replace(/\\/g, "/")));
  assert.equal(runExport(root, state).code, 0);
  const copy = named(/^github\/.*\/pull-009\.md$/);
  assert.equal(copy.length, 1);
  // An open PR has no entry.
  assert.ok(!named(/\.md$/).some((name) => !name.startsWith("github") && fs.readFileSync(path.join(history, name), "utf8").includes("- PR: [#9]")));
  // EXPORT.md step 11: the title is set back, and the export removes the copy, also when `main`
  // holds it (another export merged it while the title was another); step 10 then passes.
  const copyPath = `docs/history/${copy[0].replace(/\\/g, "/")}`;
  const copyText = read(root, copyPath);
  exportPull.title = "[#1] Export the history of #1";
  assert.equal(runExport(root, state).code, 0);
  assert.deepEqual(named(/pull-009\.md$/), []);
  const proof = runExport(root, { ...state, base: { [copyPath]: copyText }, changed: [copyPath] }, { exportBase: "origin/main" });
  assert.equal(proof.code, 0, proof.log);
  assert.deepEqual(check(root), []);

  // An export PR copied while it was open and its title was another, then set back and merged:
  // an entry can be built from its copy, so the copy stays, written again from GitHub (merged,
  // with its title, not gone). A hand edit is written over, and step 10 passes.
  Object.assign(exportPull, { title: "Changed title" });
  assert.equal(runExport(root, state).code, 0);
  assert.equal(named(/^github\/.*\/pull-009\.md$/).length, 1);
  Object.assign(exportPull, { title: "[#1] Export the history of #1", state: "closed", closed_at: "2026-11-04T10:00:00Z", merged_at: "2026-11-04T10:00:00Z", merge_commit_sha: SHA("c") });
  const merged = named(/^github\/.*\/pull-009\.md$/);
  const mergedPath = `docs/history/${merged[0].replace(/\\/g, "/")}`;
  const openCopy = read(root, mergedPath);
  fs.appendFileSync(path.join(root, mergedPath), "Added by hand.\n");
  assert.equal(runExport(root, state).code, 0);
  assert.deepEqual(named(/^github\/.*\/pull-009\.md$/), merged);
  const mergedText = read(root, mergedPath);
  assert.match(mergedText, /^state: "merged"$/m);
  assert.match(mergedText, /Export the history of #1/);
  assert.ok(!mergedText.includes("gone: true") && !mergedText.includes("Added by hand."), mergedText);
  assert.ok(!read(root, `${path.posix.dirname(mergedPath)}/README.md`).includes("no longer on GitHub"));
  const mergedProof = runExport(root, { ...state, changed: [mergedPath] }, { exportBase: "origin/main" });
  assert.equal(mergedProof.code, 0, mergedProof.log);
  // Step 10 also passes when `main` holds the copy made while the PR was open.
  const baseProof = runExport(root, { ...state, base: { [mergedPath]: openCopy }, changed: [mergedPath] }, { exportBase: "origin/main" });
  assert.equal(baseProof.code, 0, baseProof.log);
  assert.deepEqual(check(root), []);
  // A run that was cut off before its renames left the copy as a `.pending` file and the marker:
  // the next run still counts that copy, so it is written again and not marked gone.
  const full = path.join(root, mergedPath);
  fs.renameSync(full, `${full}.pending`);
  fs.writeFileSync(path.join(root, "docs/history/.all-pending-files-are-complete"), "[]");
  assert.equal(runExport(root, state).code, 0);
  assert.equal(read(root, mergedPath), mergedText);
  assert.deepEqual(check(root), []);
  // A copy that the marker lists for deletion does not count: the cut-off run removed it, so no
  // copy is written again, as after a run that finished. That run removed the copy while the PR
  // was open, so no entry was built from it.
  fs.rmSync(path.join(root, "docs/history/2026/11/pr-009.md"));
  fs.writeFileSync(path.join(root, "docs/history/.all-pending-files-are-complete"), JSON.stringify([mergedPath]));
  assert.equal(runExport(root, state).code, 0);
  assert.deepEqual(named(/^github\/.*\/pull-009\.md$/), []);
  // Step 10 accepts that delete also when `main` holds the old copy.
  const dropProof = runExport(root, { ...state, base: { [mergedPath]: openCopy }, changed: [mergedPath] }, { exportBase: "origin/main" });
  assert.equal(dropProof.code, 0, dropProof.log);
});

test("text that is not JSON gives exit 2 and no file; threads and their comments are read page by page", () => {
  // A thread with three comments, one to a page: each is copied once, and a secret on a later
  // page holds the export.
  {
    const comment = (n, body) => ({ author: { login: "coderabbitai" }, createdAt: "2026-11-03T09:00:00Z", url: `${URL}/pull/2#discussion_r${n}`, body });
    const long = (last) => ({
      ...ONE(),
      threadPage: 1,
      threads: { 2: [thread({ id: "T1", comments: { pageInfo: { hasNextPage: true }, nodes: [comment(1, "One.")] }, allComments: [comment(1, "One."), comment(2, "Two."), comment(3, last)] })] }
    });
    const root = makeRoot();
    assert.equal(runExport(root, long("Three.")).code, 0);
    for (const body of ["One.", "Two.", "Three."]) {
      assert.equal(read(root, RAW_PULL).split(body).length - 1, 1, body);
    }
    const before = snapshot(root);
    const held = runExport(root, long(`Token ${TOKEN}.`));
    assert.equal(held.code, 4, held.log);
    assert.deepEqual(snapshot(root), before);
  }
  // Three threads, one to a page: each is copied once, as with one page.
  {
    const threads = { 2: [thread({ path: "a.mjs" }), thread({ path: "b.mjs" }), thread({ path: "c.mjs" })] };
    const one = makeRoot();
    const paged = makeRoot();
    assert.equal(runExport(one, { ...ONE(), threads }).code, 0);
    assert.equal(runExport(paged, { ...ONE(), threads, threadPage: 1 }).code, 0);
    assert.deepEqual(snapshot(paged), snapshot(one));
    const copy = Object.entries(snapshot(paged)).find(([file]) => /pull-002\.md$/.test(file))[1];
    for (const name of ["a.mjs", "b.mjs", "c.mjs"]) {
      assert.equal(copy.split(name).length - 1, 1, name);
    }
    // A next page with no cursor, or with the same cursor again, is exit 2, not a loop.
    for (const threadCursor of ["", "1"]) {
      const root = makeRoot();
      const result = runExport(root, { ...ONE(), threads, threadPage: 1, threadCursor });
      assert.equal(result.code, 2, threadCursor);
      assert.match(result.log, /no next page of review threads/);
      assert.deepEqual(tree(root), []);
    }
  }
  // `main` is fetched after the PRs are listed, so a PR merged in between has its commit here.
  {
    const root = makeRoot();
    const { gh, git, calls } = fakes(ONE());
    assert.equal(exportHistory({ root, gh, git, log: () => {} }), 0);
    const listing = calls.findIndex((call) => call.includes("pulls?state=all"));
    const fetch = calls.indexOf("git fetch origin main");
    assert.ok(listing !== -1 && fetch > listing, calls.join("\n"));
  }
  {
    const root = makeRoot();
    const { git } = fakes(ONE());
    const log = [];
    assert.equal(exportHistory({ root, gh: () => "<html>", git, log: (line) => log.push(line) }), 2);
    assert.match(log.join("\n"), /not JSON/);
    assert.deepEqual(tree(root), []);
  }
});

test("an unresolved thread on a closed PR that was not merged is exported with its state", () => {
  const root = makeRoot();
  const state = { pulls: [pull(2, { merged_at: null })], threads: { 2: [thread({ isResolved: false, isOutdated: true })] } };
  assert.equal(runExport(root, state).code, 0);
  assert.match(read(root, RAW_PULL), /\(not resolved, outdated\)/);
  assert.equal(parseTop(read(root, RAW_PULL)).state, "closed");
  assert.ok(!exists(root, ENTRY));
});

test("an export PR gives no file and no entry; a hand-written PR on an export branch gets both", () => {
  const exportPull = (more = {}) =>
    pull(9, { ticket: 1, head: { ref: "export/1-history", repo: { full_name: REPO } }, title: "[#1] Export the history of #1", merged_at: "2026-11-04T10:00:00Z", merge_commit_sha: SHA("c"), ...more });
  const generated = ["docs/history/README.md", "docs/decisions/README.md"];
  const cases = [
    [exportPull(), generated, false],
    [exportPull({ title: "[#1] Fix the export" }), generated, true],
    [exportPull(), [...generated, "scripts/history.mjs"], true],
    // A file that was moved into the history folder from outside it.
    [exportPull(), [...generated, { filename: "docs/history/notes.md", previous_filename: "CLAUDE.md" }], true]
  ];
  for (const [item, files, exported] of cases) {
    const root = makeRoot();
    assert.equal(runExport(root, { issues: [issue(1)], pulls: [pull(2), item], files: { 9: files } }).code, 0);
    assert.equal(exists(root, "docs/history/github/2026/11/pull-009.md"), exported);
    assert.equal(exists(root, "docs/history/2026/11/pr-009.md"), exported);
  }
  // A hand-written file on the second page of the file list still counts.
  const root = makeRoot();
  const state = { pageSize: 1, issues: [issue(1)], pulls: [pull(2), exportPull()], files: { 9: ["docs/history/README.md", "CLAUDE.md"] } };
  assert.equal(runExport(root, state).code, 0);
  assert.ok(exists(root, "docs/history/github/2026/11/pull-009.md"));
});

// ---------------------------------------------------------------------------------------------
// Releases and release runs

test("the tag commit decides the release state", () => {
  const cases = [
    [{}, {}, "merged, not a release"],
    [{ versions: { [SHA("a")]: "0.2.0" }, releases: [release("v0.2.0")], tags: { "v0.2.0": SHA("a") } }, {}, /^released as v0\.2\.0 \(\[release\]\(\.\.\/\.\.\/github\/2026\/11\/release-v0\.2\.0\.md\), no release run table on the PR\)$/],
    // The target is a branch name; the tag commit still decides.
    [{ versions: { [SHA("a")]: "0.2.0" }, releases: [release("v0.2.0", { target_commitish: "main" })], tags: { "v0.2.0": SHA("a") } }, {}, /^released as v0\.2\.0/],
    // An annotated tag points to its commit through the tag object.
    [{ versions: { [SHA("a")]: "0.2.0" }, releases: [release("v0.2.0")], tags: { "v0.2.0": { object: SHA("9"), commit: SHA("a") } } }, {}, /^released as v0\.2\.0/],
    // An annotated tag that points to another annotated tag is followed to its commit.
    [{ versions: { [SHA("a")]: "0.2.0" }, releases: [release("v0.2.0")], tags: { "v0.2.0": { object: SHA("9"), tag: { object: SHA("8"), commit: SHA("a") } } } }, {}, /^released as v0\.2\.0/],
    [{ versions: { [SHA("a")]: "0.2.0" }, releases: [release("v0.2.0", { draft: true, published_at: null })] }, {}, "merged with version 0.2.0, not released"],
    [{ versions: { [SHA("a")]: "0.2.0" }, releases: [release("v0.2.0")], tags: { "v0.2.0": SHA("f") } }, {}, "merged with version 0.2.0, not released"],
    // The tag is not found (HTTP 404): no tag commit, and no failed export.
    [{ versions: { [SHA("a")]: "0.2.0" }, releases: [release("v0.2.0")] }, {}, "merged with version 0.2.0, not released"],
    // A list of other tags that start with the name: no tag commit either.
    [{ versions: { [SHA("a")]: "0.2.0" }, releases: [release("v0.2.0")], tags: { "v0.2.0": "list" } }, {}, "merged with version 0.2.0, not released"],
    [{ versions: { [SHA("a")]: "0.2.0" } }, {}, "merged with version 0.2.0, not released"]
  ];
  for (const [more, , want] of cases) {
    const root = makeRoot();
    assert.equal(runExport(root, { ...ONE(), ...more }).code, 0);
    const state = /^- State: (.*)$/m.exec(read(root, ENTRY))[1];
    if (typeof want === "string") {
      assert.equal(state, want);
    } else {
      assert.match(state, want);
    }
  }
});

test("a draft release is checked as text that is not public and gets no copy; once published it is copied in the month it was made", () => {
  const root = makeRoot();
  const out = makeTempDir();
  const finds = path.join(out, "finds.json");
  const draft = release("v0.2.0", { draft: true, published_at: null, body: `Draft notes with ${TOKEN}.` });
  // A second draft with no tag yet, and a third whose tag holds a secret that GitHub has no tag for.
  const noTag = release("", { draft: true, published_at: null, created_at: "2026-11-04T13:00:00Z" });
  const badTag = release(`v9-${TOKEN_2}`, { draft: true, published_at: null, created_at: "2026-11-05T13:00:00Z" });
  const state = { ...ONE(), versions: { [SHA("a")]: "0.2.0" }, releases: [draft, noTag, badTag] };
  const first = runExport(root, state, { finds });
  assert.equal(first.code, 0, first.log);
  assert.ok(!first.calls.some((call) => call.includes("git/ref/tags")));
  const file = "docs/history/github/2026/11/release-v0.2.0.md";
  assert.ok(!exists(root, file));
  assert.ok(!tree(root).some((name) => name.includes("release-")));
  assert.match(read(root, ENTRY), /- State: merged with version 0\.2\.0, not released/);
  const listed = JSON.parse(fs.readFileSync(finds, "utf8"));
  assert.deepEqual(
    listed.map((find) => [find.kind, find.public]),
    [["GitHub token", false], ["GitHub token", false]]
  );
  assert.ok(!fs.readFileSync(finds, "utf8").includes(TOKEN) && !first.log.includes(TOKEN_2));

  // A tag that GitHub has is public, also while its release is a draft: its secret stops the export.
  state.remoteTags = [`v9-${TOKEN_2}`];
  assert.equal(runExport(root, state, { finds }).code, 4);
  state.remoteTags = [];
  state.releases = [{ ...draft, body: "Notes.", draft: false, published_at: "2026-12-02T09:00:00Z" }];
  state.tags = { "v0.2.0": SHA("a") };
  assert.equal(runExport(root, state).code, 0);
  assert.equal(parseTop(read(root, file)).tag_commit, SHA("a"));
  assert.ok(!exists(root, "docs/history/github/2026/12/release-v0.2.0.md"));
  assert.match(read(root, ENTRY), /- State: released as v0\.2\.0/);
});

test("the release run table of the owner becomes an entry; the newest wins; a moved one leaves no old file", () => {
  const root = makeRoot();
  const table = "Release run v0.2.0\r\n\r\n| Step | Result |\n| --- | --- |\n| 1 | pass |";
  const state = {
    ...ONE(),
    versions: { [SHA("a")]: "0.2.0" },
    comments: [
      comment(2, { id: 1, body: table }),
      comment(2, { id: 2, user: { login: "someone" }, created_at: "2026-11-05T12:00:00Z", body: "Release run v0.2.0\n\nfake" }),
      comment(1, { id: 3, body: "Release run v0.9.9\n\nnot on a PR" }),
      comment(2, { id: 5, body: "Release run v0.3.0\n\na version that this PR did not set" })
    ]
  };
  assert.equal(runExport(root, state).code, 0);
  assert.ok(!exists(root, "docs/history/2026/11/release-run-v0.3.0.md"));
  const runFile = "docs/history/2026/11/release-run-v0.2.0.md";
  const top = parseTop(read(root, runFile));
  assert.deepEqual([top.kind, top.version, top.pr, top.ticket, top.merge_commit], ["release-run", "v0.2.0", 2, 1, SHA("a")]);
  assert.match(read(root, runFile), /\| 1 \| pass \|/);
  assert.ok(!read(root, runFile).includes("fake"));
  assert.ok(!exists(root, "docs/history/2026/11/release-run-v0.9.9.md"));
  assert.match(read(root, ENTRY), /not released \(\[release run\]\(release-run-v0\.2\.0\.md\)\)/);
  assert.match(read(root, "docs/history/2026/11/README.md"), /\[Release run v0\.2\.0\]\(release-run-v0\.2\.0\.md\), PR #2\./);

  state.comments.push(comment(2, { id: 4, created_at: "2026-12-01T08:00:00Z", body: "Release run v0.2.0\n\n| 1 | fail |" }));
  // A newer table in a later month replaces the text. The file stays in the month of the
  // merge of its PR, so a link to it from another entry or a decision record stays good.
  assert.equal(runExport(root, state).code, 0);
  assert.match(read(root, runFile), /\| 1 \| fail \|/);
  assert.equal(parseTop(read(root, runFile)).date, "2026-12-01T08:00:00Z");
  assert.ok(!exists(root, "docs/history/2026/12/release-run-v0.2.0.md"));
  assert.match(read(root, ENTRY), /\(\[release run\]\(release-run-v0\.2\.0\.md\)\)/);
  fs.writeFileSync(path.join(root, ENTRY), setField(read(root, ENTRY), "Left open", "See [the run](release-run-v0.2.0.md)."));
  assert.deepEqual(check(root), []);
  // As the workflow reads it: in the same second, the higher id is the newer; a first line with
  // a space at its end is no table.
  state.comments.push(comment(2, { id: 7, created_at: "2026-12-01T08:00:00Z", body: "Release run v0.2.0\n\n| 1 | pass again |" }));
  state.comments.push(comment(2, { id: 6, created_at: "2026-12-01T08:00:00Z", body: "Release run v0.2.0\n\n| 1 | older |" }));
  state.comments.push(comment(2, { id: 8, created_at: "2026-12-02T08:00:00Z", body: "Release run v0.2.0 \n\n| 1 | not a table |" }));
  assert.equal(runExport(root, state).code, 0);
  assert.match(read(root, runFile), /\| 1 \| pass again \|/);

  // The table comment is deleted on GitHub: the entry file stays, marked gone, and no longer counts.
  state.comments = [];
  assert.equal(runExport(root, state).code, 0);
  assert.equal(parseTop(read(root, runFile)).gone, true);
  assert.match(read(root, ENTRY), /- State: merged with version 0\.2\.0, not released$/m);
  assert.match(read(root, "docs/history/2026/11/README.md"), /Release run v0\.2\.0\]\([^)]+\), PR #2, no longer on GitHub\./);
  assert.deepEqual(check(root), []); // the hand-written link to the run file still holds
});

// ---------------------------------------------------------------------------------------------
// Entries

test("an entry points to the sections of the PR body, or says not recorded", () => {
  const root = makeRoot();
  const state = ONE();
  state.pulls[0].body = "## Problem\n\nP.\n\n## Change\n\nC.";
  assert.equal(runExport(root, state).code, 0);
  const text = read(root, ENTRY);
  assert.match(text, /^# #1 Issue 1\n/);
  assert.match(text, /- Issue: \[#1\]\(\.\.\/\.\.\/github\/2026\/11\/issue-001\.md\), label `enhancement`/);
  assert.match(text, /- PR: \[#2\]\(\.\.\/\.\.\/github\/2026\/11\/pull-002\.md\), merged 2026-11-03/);
  assert.match(text, new RegExp(`- Commit on \`main\`: \`${SHA("a")}\``));
  assert.match(text, /- Planning notes: none in the repo/);
  const { fields, notes } = parseEntry(text);
  assert.equal(notes, "");
  assert.equal(fields["What changed"], "See `## Change` in [PR #2](../../github/2026/11/pull-002.md).");
  assert.equal(fields["Why"], "See `## Problem` and `## Change` in [PR #2](../../github/2026/11/pull-002.md).");
  for (const name of ["Options dropped", "What was checked", "Review result", "Left open"]) {
    assert.equal(fields[name], NOT_RECORDED);
  }
  const gaps = read(root, "docs/history/gaps.md");
  assert.equal(gaps.match(/ticket-001\.md/g).length, 4);
  assert.match(gaps, /\[#1 Issue 1\]\(2026\/11\/ticket-001\.md\): Left open/);
});

test("a second build keeps hand-written text and note lines, and refreshes generated fields and the header", () => {
  const root = makeRoot();
  const state = { ...ONE(), versions: { [SHA("a")]: "0.2.0" } };
  state.pulls[0].body = "## Problem\n\nP.";
  assert.equal(runExport(root, state).code, 0);
  assert.equal(parseEntry(read(root, ENTRY)).fields["Why"], "See `## Problem` in [PR #2](../../github/2026/11/pull-002.md).");
  const edited = read(root, ENTRY)
    .replace(FIELDS_MARK, `${FIELDS_MARK}\n- Backfilled: 2026-11-15. Sources: the PR.`)
    .replace(`## Left open\n\n${NOT_RECORDED}`, "## Left open\n\nNothing was left open (source: session transcript, 2026-11-14).");
  fs.writeFileSync(path.join(root, ENTRY), edited);

  state.pulls[0].body = "## Change\n\nC.\n\n## Testing\n\nT.";
  state.releases = [release("v0.2.0")];
  state.tags = { "v0.2.0": SHA("a") };
  assert.equal(runExport(root, state).code, 0);
  const { fields, notes } = parseEntry(read(root, ENTRY));
  assert.equal(notes, "- Backfilled: 2026-11-15. Sources: the PR.");
  assert.equal(fields["Left open"], "Nothing was left open (source: session transcript, 2026-11-14).");
  assert.equal(fields["What changed"], "See `## Change` in [PR #2](../../github/2026/11/pull-002.md).");
  assert.equal(fields["Why"], "See `## Change` in [PR #2](../../github/2026/11/pull-002.md).");
  assert.equal(fields["What was checked"], "See `## Testing` in [PR #2](../../github/2026/11/pull-002.md).");
  assert.match(read(root, ENTRY), /- State: released as v0\.2\.0/);
  assert.deepEqual(check(root), []);

  // The section is removed again: the pointer goes back to `not recorded`.
  state.pulls[0].body = "## Change\n\nC.";
  assert.equal(runExport(root, state).code, 0);
  assert.equal(parseEntry(read(root, ENTRY)).fields["What was checked"], NOT_RECORDED);
});

test("a fenced heading in a field is text, a subfolder of the records is skipped, and a stray raw copy is an error", () => {
  const root = makeRoot();
  const state = ONE();
  assert.equal(runExport(root, state).code, 0);
  const fenced = "Quoted:\n\n```markdown\n## Change\n```";
  fs.writeFileSync(path.join(root, ENTRY), read(root, ENTRY).replace(/## Left open\n\n[^\n]*/, `## Left open\n\n${fenced}`));
  assert.equal(parseEntry(read(root, ENTRY)).fields["Left open"], fenced);
  assert.equal(runExport(root, state).code, 0);
  assert.equal(parseEntry(read(root, ENTRY)).fields["Left open"], fenced);

  // A fence after a list mark is refused with a clear message.
  const listed = read(root, ENTRY).replace(/## Left open\n\n[\s\S]*$/, "## Left open\n\n- ```sh\n  npm test\n  ```\n");
  assert.throws(() => parseEntry(listed), /code fence after a list or quote mark/);
  // Inside a fence at the margin, such a line is code, and the field is read.
  const quoted = "````md\n- ```sh\nnpm test\n```\n````";
  const kept = read(root, ENTRY).replace(/## Left open\n\n[\s\S]*$/, `## Left open\n\n${quoted}\n`);
  assert.equal(parseEntry(kept).fields["Left open"], quoted);

  // An indented generated value is still generated.
  fs.writeFileSync(path.join(root, ENTRY), read(root, ENTRY).replace(/## Left open\n\n[\s\S]*$/, `## Left open\n\n  ${NOT_RECORDED}\n`));
  assert.equal(parseEntry(read(root, ENTRY)).fields["Left open"], NOT_RECORDED);

  // An indented fence line is code, not a fence: its indent stays over two builds.
  const indented = "    ```\n    ## Change";
  fs.writeFileSync(path.join(root, ENTRY), read(root, ENTRY).replace(/## Left open\n\n[\s\S]*$/, `## Left open\n\n${indented}\n`));
  assert.equal(parseEntry(read(root, ENTRY)).fields["Left open"], indented);
  assert.equal(runExport(root, state).code, 0);
  assert.equal(runExport(root, state).code, 0);
  assert.equal(parseEntry(read(root, ENTRY)).fields["Left open"], indented);

  // A record in a subfolder is no record of the list, and the build does not stop on it.
  fs.mkdirSync(path.join(root, "docs/decisions/drafts"), { recursive: true });
  fs.writeFileSync(path.join(root, "docs/decisions/drafts/0008-a-draft.md"), "# 0008. A draft\n");
  assert.equal(runExport(root, state).code, 0);
  assert.ok(!read(root, "docs/decisions/README.md").includes("0008"));

  // A raw copy outside a YYYY/MM folder of an item that GitHub still has is an old path: it goes.
  const old = "docs/history/github/issue-001.md";
  fs.writeFileSync(path.join(root, old), read(root, "docs/history/github/2026/11/issue-001.md"));
  assert.equal(runExport(root, state).code, 0);
  assert.ok(!exists(root, old));

  // One of an item that GitHub no longer has is named once, not put in a month that does not
  // exist, and the export stops on it before it writes a file.
  const stray = "docs/history/github/issue-009.md";
  fs.writeFileSync(
    path.join(root, stray),
    read(root, "docs/history/github/2026/11/issue-001.md").replace(/^number: 1$/m, "number: 9").replace(/issues\/1"/, 'issues/9"')
  );
  assert.throws(() => build(root), /docs\/history\/github\/issue-009\.md: a raw copy that is not in a YYYY\/MM folder/);
  assert.ok(!exists(root, "docs/history/issue-0/README.md"));
  assert.equal(check(root).filter((problem) => problem.startsWith(`${stray}:`)).length, 1);
  const before = snapshot(root);
  const result = runExport(root, state);
  assert.equal(result.code, 2);
  assert.match(result.log, /issue-009\.md: a raw copy that is not in a YYYY\/MM folder/);
  assert.deepEqual(snapshot(root), before);
});

test("the old text of a copy that is written again, or of an old path, is checked first", () => {
  const root = makeRoot();
  const state = ONE();
  assert.equal(runExport(root, state).code, 0);
  const copy = "docs/history/github/2026/11/issue-001.md";
  const clean = read(root, copy);
  // The text on GitHub no longer holds the token, but the copy in `main` does.
  fs.writeFileSync(path.join(root, copy), `${clean}\n${TOKEN}\n`);
  const before = snapshot(root);
  const rewritten = runExport(root, state);
  assert.equal(rewritten.code, 4, rewritten.log);
  assert.ok(!rewritten.log.includes(TOKEN));
  assert.deepEqual(snapshot(root), before);
  fs.writeFileSync(path.join(root, copy), clean);
  // The same for a copy of the item at an old path.
  const old = "docs/history/github/issue-001.md";
  fs.writeFileSync(path.join(root, old), `${clean}\n${TOKEN}\n`);
  assert.equal(runExport(root, state).code, 4);
  assert.ok(exists(root, old));
  fs.rmSync(path.join(root, old));
  // A heading name in the block that is no heading of the body is checked where it is.
  assert.match(clean, /^headings: \[/m);
  fs.writeFileSync(path.join(root, copy), clean.replace(/^headings: \[/m, `headings: [${JSON.stringify(TOKEN)}, `));
  const heading = runExport(root, state);
  assert.equal(heading.code, 4, heading.log);
  assert.ok(!heading.log.includes(TOKEN));
  // A copy that cannot be read is not written again: the export stops before any write.
  fs.writeFileSync(path.join(root, copy), clean);
  const before2 = snapshot(root);
  const readFileSync = fs.readFileSync;
  fs.readFileSync = (target, ...rest) => {
    if (String(target).replace(/\\/g, "/").endsWith(copy)) {
      throw Object.assign(new Error(`EACCES: permission denied, open '${target}'`), { code: "EACCES", syscall: "open" });
    }
    return readFileSync(target, ...rest);
  };
  let unreadable;
  try {
    unreadable = runExport(root, state);
  } finally {
    fs.readFileSync = readFileSync;
  }
  assert.equal(unreadable.code, 2, unreadable.log);
  assert.ok(unreadable.log.includes(`${copy}: cannot read the file (EACCES)`));
  assert.deepEqual(snapshot(root), before2);
  // A copy in another encoding could hide a secret from the check: it stops the export too.
  fs.writeFileSync(path.join(root, copy), Buffer.from(clean, "utf16le"));
  const before3 = snapshot(root);
  const wide = runExport(root, state);
  assert.equal(wide.code, 2, wide.log);
  assert.ok(wide.log.includes(`${copy}: it is not plain UTF-8 text`), wide.log);
  assert.deepEqual(snapshot(root), before3);
  // A UTF-8 byte order mark is still UTF-8: the export goes on.
  fs.writeFileSync(path.join(root, copy), Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(clean, "utf8")]));
  assert.equal(runExport(root, state).code, 0);
  // A secret in UTF-16 with no mark is still found: exit 4.
  fs.writeFileSync(path.join(root, copy), Buffer.from(`${clean}token ${TOKEN}\n`, "utf16le"));
  assert.equal(runExport(root, state).code, 4);
  // UTF-16 with its mark is no plain UTF-8 either, and a secret in a Latin-1 copy still gives exit 4.
  fs.writeFileSync(path.join(root, copy), Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(clean, "utf16le")]));
  assert.equal(runExport(root, state).code, 2);
  fs.writeFileSync(path.join(root, copy), Buffer.from(`${clean}caf\xe9 token ${TOKEN}\n`, "latin1"));
  const latin = runExport(root, state);
  assert.equal(latin.code, 4, latin.log);
  assert.ok(!latin.log.includes(TOKEN));
});

test("a link in the record folders is a problem of check", () => {
  const root = makeRoot();
  assert.equal(runExport(root, ONE()).code, 0);
  try {
    fs.symlinkSync(path.join(root, ENTRY), path.join(root, "docs/history/2026/11/link.md"));
  } catch {
    return; // Windows can refuse a link without extra rights.
  }
  assert.ok(check(root).includes("docs/history/2026/11/link.md: a link, not a file"));
});

test("export and build write nothing through a folder that is a link", () => {
  const root = makeRoot();
  assert.equal(runExport(root, ONE()).code, 0);
  // The month folder becomes a link (a junction on Windows) to a folder outside the repo.
  const outside = path.join(makeTempDir(), "month");
  fs.renameSync(path.join(root, "docs/history/2026/11"), outside);
  fs.symlinkSync(outside, path.join(root, "docs/history/2026/11"), "junction");
  // Leftovers of a cut-off run in that folder, and its marker with an old path in it: they are
  // neither deleted nor renamed through the link, and the marker stays.
  fs.writeFileSync(path.join(outside, "notes.md.partial"), "partial\n");
  fs.writeFileSync(path.join(outside, "plan.md.pending"), "pending\n");
  const marker = path.join(root, "docs/history/.all-pending-files-are-complete");
  fs.writeFileSync(marker, JSON.stringify(["docs/history/2026/11/old.md"]));
  fs.writeFileSync(path.join(outside, "old.md"), "old\n");
  const before = Object.fromEntries(fs.readdirSync(outside).map((name) => [name, fs.readFileSync(path.join(outside, name), "utf8")]));
  // A new issue: the export would write into that folder.
  const state = ONE();
  state.issues.push(issue(5));
  const result = runExport(root, state);
  assert.equal(result.code, 2, result.log);
  assert.ok(result.log.includes("docs/history/2026/11: a link, not a folder"), result.log);
  assert.throws(() => build(root), /a link, not a folder/);
  assert.deepEqual(Object.fromEntries(fs.readdirSync(outside).map((name) => [name, fs.readFileSync(path.join(outside, name), "utf8")])), before);
  assert.ok(fs.existsSync(marker));
  // With no leftover in the linked folder, a delete that the marker lists through it stops the
  // run too, and the marker stays for the run after the fix.
  fs.rmSync(path.join(outside, "notes.md.partial"));
  fs.rmSync(path.join(outside, "plan.md.pending"));
  assert.throws(() => build(root), /a link, not a folder, on the way to docs\/history\/2026\/11\/old\.md/);
  assert.ok(fs.existsSync(path.join(outside, "old.md")) && fs.existsSync(marker));
});

test("the end of a cut-off run changes nothing through a linked history or decisions folder", () => {
  for (const folder of ["docs/decisions", "docs/history"]) {
    const root = makeRoot();
    assert.equal(runExport(root, ONE()).code, 0);
    const outside = path.join(makeTempDir(), "linked");
    fs.renameSync(path.join(root, folder), outside);
    fs.symlinkSync(outside, path.join(root, folder), "junction");
    // Only a marker in the history folder, and a pending index of the decision records.
    fs.writeFileSync(path.join(root, "docs/history/.all-pending-files-are-complete"), "[]");
    fs.writeFileSync(path.join(root, "docs/decisions/README.md.pending"), "pending\n");
    const before = tree(outside).map((name) => [name, fs.readFileSync(path.join(outside, name), "utf8")]);
    assert.throws(() => build(root), new RegExp(`${folder}: a link, not a folder`), folder);
    assert.deepEqual(tree(outside).map((name) => [name, fs.readFileSync(path.join(outside, name), "utf8")]), before, folder);
  }
});

test("a release copy with no publish time is dated by the time it was made", () => {
  const root = makeRoot();
  assert.equal(runExport(root, { ...ONE(), releases: [release("v0.1.0")] }).code, 0);
  const copy = Object.keys(snapshot(root)).find((file) => /\/github\/.*release-/.test(file));
  fs.writeFileSync(path.join(root, copy), read(root, copy).replace(/^published_at: .*$/m, "published_at: null"));
  build(root);
  assert.match(read(root, "docs/history/current-state.md"), /- Last release: .*v0\.1\.0.*, published \d{4}-\d{2}-\d{2}/);
  // A time that is not a time is no newest event.
  fs.writeFileSync(path.join(root, copy), read(root, copy).replace(/^published_at: .*$/m, 'published_at: "unknown"'));
  build(root);
  assert.match(read(root, "docs/history/current-state.md"), /- Newest event in the raw copies: \d{4}-\d{2}-\d{2}T/);
});

test("two releases with one publish time: the one with the higher number is the last", () => {
  for (const order of [["v0.1.0", "v0.2.0"], ["v0.2.0", "v0.1.0"]]) {
    const root = makeRoot();
    const ids = { "v0.1.0": 71, "v0.2.0": 72 };
    assert.equal(runExport(root, { ...ONE(), releases: order.map((tag) => release(tag, { id: ids[tag] })) }).code, 0);
    assert.match(read(root, "docs/history/current-state.md"), /- Last release: .*v0\.2\.0/);
  }
});

test("a find in a release is placed by the number of the release, so two releases on one commit stay apart", () => {
  const root = makeRoot();
  const finds = path.join(makeTempDir(), "finds.json");
  const state = { ...ONE(), releases: [release("v0.1.0", { id: 71, body: `Mail ${EMAIL}` }), release("v0.2.0", { id: 72, body: `Mail ${EMAIL}` })] };
  assert.equal(runExport(root, state, { finds }).code, 0);
  assert.deepEqual(
    JSON.parse(fs.readFileSync(finds, "utf8")).map((find) => find.place).sort(),
    [`${URL}/releases (the release with GitHub's number 71)`, `${URL}/releases (the release with GitHub's number 72)`]
  );
});

test("planning notes come from the repo's folders, else from the issue's plan comparison", () => {
  for (const [folder, issueBody, want] of [
    [".specify/specs/001-some-feature", "", /\[`\.specify\/specs\/001-some-feature\/`\]\(\.\.\/\.\.\/\.\.\/\.\.\/\.specify\/specs\/001-some-feature\)/],
    [".specify/bugs/001-some-bug", "", /\[`\.specify\/bugs\/001-some-bug\/`\]/],
    [".specify/specs/010-other", "## Plan comparison\n\nx", /the `## Plan comparison` of \[issue #1\]\(\.\.\/\.\.\/github\/2026\/11\/issue-001\.md\)/],
    [".specify/specs/010-other", "", /none in the repo/]
  ]) {
    const root = makeRoot();
    fs.mkdirSync(path.join(root, folder), { recursive: true });
    const state = ONE();
    state.issues[0].body = issueBody;
    assert.equal(runExport(root, state).code, 0);
    assert.match(/^- Planning notes: (.*)$/m.exec(read(root, ENTRY))[1], want);
    assert.deepEqual(check(root), []);
  }
});

test("a merged PR with no ticket gets a pr entry that points to the PR text", () => {
  const root = makeRoot();
  const state = { pulls: [pull(3, { title: "build(deps): Bump a from 1 to 2", body: "Bumps a.", user: { login: "dependabot[bot]" } })] };
  assert.equal(runExport(root, state).code, 0);
  const file = "docs/history/2026/11/pr-003.md";
  const text = read(root, file);
  assert.match(text, /^# PR #3 build\(deps\): Bump a from 1 to 2\n/);
  assert.match(text, /- Issue: none \(a PR with no ticket\)/);
  assert.match(text, /- Planning notes: none$/m);
  const { fields } = parseEntry(text);
  assert.equal(fields["What changed"], "See the text of [PR #3](../../github/2026/11/pull-003.md).");
  assert.equal(fields["Why"], "See the text of [PR #3](../../github/2026/11/pull-003.md).");
  assert.equal(read(root, "docs/history/gaps.md").match(/pr-003\.md/g).length, 4);
  assert.deepEqual(check(root), []);
});

test("the generated pages list the entries, the open items and the state", () => {
  const root = makeRoot();
  const open = Array.from({ length: 17 }, (_, index) =>
    issue(20 + index, { state: "open", closed_at: null, labels: index === 16 ? [{ name: "bug" }, { name: "question" }] : [] })
  );
  const state = {
    issues: [issue(1), ...open],
    pulls: [pull(2), pull(60, { ticket: 59, state: "open", merged_at: null, merge_commit_sha: null, closed_at: null, updated_at: "2026-11-09T08:00:00Z" })],
    versions: { [SHA("a")]: "0.2.0" },
    releases: [release("v0.2.0")],
    tags: { "v0.2.0": SHA("a") }
  };
  fs.mkdirSync(path.join(root, "docs/decisions"), { recursive: true });
  fs.writeFileSync(path.join(root, "docs/decisions/0001-keep-history.md"), "# 0001. Keep history\n\n- Status: accepted\n- Date: 2026-11-15\n");
  assert.equal(runExport(root, state).code, 0);

  const current = read(root, "docs/history/current-state.md");
  // The newest event, not GitHub's "updated" time (2026-11-09 in the open PR of this fixture).
  assert.match(current, /- Newest event in the raw copies: 2026-11-03T13:00:00Z/);
  assert.ok(!current.includes("updated_at") && !current.includes("2026-11-09"));
  assert.match(current, /- Last release: \[v0\.2\.0\]\(github\/2026\/11\/release-v0\.2\.0\.md\), published 2026-11-03/);
  assert.match(current, /- Decision records: 1 /);
  assert.match(current, /- 2026-11-03: \[#1 Issue 1\]\(2026\/11\/ticket-001\.md\), released as v0\.2\.0 \(release, no release run table on the PR\)/);
  // One list of the 10 newest open items, issues and PRs together, so the page fits on one screen.
  assert.match(current, /## Open \(17 issues, 1 PRs\)\n\n- \[PR #60 [^\n]*\n- \[#36 Issue 36\][^\n]*`question`\): waits for the owner\n- \[#35 /);
  assert.equal(current.match(/^- \[(?:PR )?#\d+ /gm).length, 10);
  assert.match(current, /The newest 10 of 18\. All of them: \[open issues and PRs\]\(open\.md\)\./);
  assert.ok(!current.includes("#27 Issue 27"));
  assert.equal(read(root, "docs/history/open.md").match(/^- \[#\d+ Issue/gm).length, 17);
  assert.match(read(root, "docs/history/2026/11/README.md"), /- 2026-11-03: \[#1 Issue 1\]\(ticket-001\.md\)\. Commit `aaaaaaa`, PR #2, released as v0\.2\.0/);
  assert.match(read(root, "docs/history/README.md"), /\[2026-11\]\(2026\/11\/README\.md\): 1 merged change, 0 release runs; \[21 raw copies\]/);
  assert.match(read(root, "docs/decisions/README.md"), /- \[0001\. Keep history\]\(0001-keep-history\.md\): accepted, 2026-11-15/);
  assert.deepEqual(check(root), []);
});

test("an item that GitHub no longer has keeps its raw copy, marked gone, and is no longer open", () => {
  const root = makeRoot();
  const state = { issues: [issue(1), issue(5, { state: "open", closed_at: null, created_at: "2026-10-01T10:00:00Z" })], pulls: [pull(2)] };
  assert.equal(runExport(root, state).code, 0);
  const file = "docs/history/github/2026/10/issue-005.md";
  const before = read(root, file);
  assert.match(read(root, "docs/history/open.md"), /#5 Issue 5/);

  const gone = { ...state, issues: [issue(1)] };
  assert.equal(runExport(root, gone).code, 0);
  assert.equal(read(root, file), before.replace("\n---\n\n#", "\ngone: true\n---\n\n#"));
  assert.ok(!read(root, "docs/history/open.md").includes("#5 Issue 5"));
  assert.match(read(root, "docs/history/github/2026/10/README.md"), /issue-005\.md\), no longer on GitHub/);
  assert.deepEqual(check(root), []);

  // The proof for an export PR: the kept file may differ from the base only by the gone line.
  assert.equal(runExport(root, { ...gone, base: { [file]: before, [ENTRY]: read(root, ENTRY) } }, { exportBase: "origin/main" }).code, 0);
  // A base file saved with a UTF-8 byte order mark is the same file: the export writes it without.
  assert.equal(runExport(root, { ...gone, base: { [file]: `﻿${before}`, [ENTRY]: read(root, ENTRY) } }, { exportBase: "origin/main" }).code, 0);
  const edited = runExport(root, { ...gone, base: { [file]: before.replace("Text.", "Other text."), [ENTRY]: read(root, ENTRY) } }, { exportBase: "origin/main" });
  assert.equal(edited.code, 5);
  assert.match(edited.log, /issue-005\.md: GitHub no longer has this item/);

  // A secret in the kept copy that no earlier export found (a pattern that is new): it is
  // listed with its GitHub source and its file line as its place, the export stops, and no file
  // changes. A file with a broken top block has no source: its path is the place. The secret is in
  // a value of the top block. A kept file with a broken top block that is read before it (exit
  // 2 alone) does not hide it, and the text of that broken file is checked too.
  const marked = read(root, file);
  fs.writeFileSync(path.join(root, file), marked.replace(/^title: .*$/m, `title: ${JSON.stringify(`Issue ${TOKEN}`)}`));
  const broken = "docs/history/github/2026/10/issue-004.md";
  fs.writeFileSync(path.join(root, broken), `---\nkind: "issue"\nno value\n---\nToken ${TOKEN}\n`);
  // A second broken file: one run names every file to repair.
  const second = "docs/history/github/2026/10/issue-003.md";
  fs.writeFileSync(path.join(root, second), '---\nkind: "issue"\nno value\n---\n');
  const finds = path.join(makeTempDir(), "finds.json");
  const withSecret = snapshot(root);
  const stopped = runExport(root, gone, { finds });
  assert.equal(stopped.code, 4);
  assert.ok(!stopped.log.includes(TOKEN));
  assert.ok(stopped.log.includes(`${broken}: line 3 of the top block`) && stopped.log.includes(`${second}: line 3 of the top block`));
  assert.deepEqual(
    JSON.parse(fs.readFileSync(finds, "utf8")).map((find) => [find.kind, find.place, find.line]).sort(),
    [["GitHub token", `${URL}/issues/5`, 4], ["GitHub token", `the kept copy ${broken}`, 5]]
  );
  assert.deepEqual(snapshot(root), withSecret);
  // A secret in the stored URL itself: the URL is not the place, so the finds file does not hold it.
  const beforeUrl = read(root, file);
  fs.writeFileSync(path.join(root, file), beforeUrl.replace(/^url: .*$/m, `url: ${JSON.stringify(`${URL}/issues/5?${TOKEN}`)}`));
  const urlFinds = path.join(makeTempDir(), "finds.json");
  assert.equal(runExport(root, gone, { finds: urlFinds }).code, 4);
  const urlText = fs.readFileSync(urlFinds, "utf8");
  assert.ok(!urlText.includes(TOKEN) && JSON.parse(urlText).some((find) => find.place === `the kept copy ${file}`), urlText);
  fs.writeFileSync(path.join(root, file), beforeUrl);

  // A kept copy that cannot be read, after the secret: the finds are still reported, and exit 4
  // wins. The log names the file, not the error text of the system, which holds the full path.
  const readFileSync = fs.readFileSync;
  fs.readFileSync = (target, ...rest) => {
    if (String(target).replace(/\\/g, "/").endsWith(second)) {
      throw Object.assign(new Error(`EACCES: permission denied, open '${target}'`), { code: "EACCES", syscall: "open" });
    }
    return readFileSync(target, ...rest);
  };
  let unreadable;
  try {
    unreadable = runExport(root, gone, { finds: path.join(makeTempDir(), "finds.json") });
  } finally {
    fs.readFileSync = readFileSync;
  }
  assert.equal(unreadable.code, 4, unreadable.log);
  assert.ok(unreadable.log.includes(`${second}: cannot read the file (EACCES)`));
  assert.ok(!unreadable.log.includes("permission denied"));
  assert.deepEqual(snapshot(root), withSecret);
  fs.rmSync(path.join(root, broken));
  fs.rmSync(path.join(root, second));
  fs.writeFileSync(path.join(root, file), marked);

  // The item comes back: the mark goes away.
  assert.equal(runExport(root, state).code, 0);
  assert.equal(read(root, file), before);
});

test("a find on GitHub and a find in a kept copy in one run: the second message gives the total", () => {
  const out = makeTempDir();
  const terms = path.join(out, "terms.txt");
  const finds = path.join(out, "finds.json");
  const root = makeRoot();
  const state = { issues: [issue(1), issue(5, { body: "About Acme." })], pulls: [pull(2)] };
  assert.equal(runExport(root, state).code, 0);
  fs.writeFileSync(terms, "acme\n");
  const result = runExport(root, { ...state, issues: [issue(1, { body: "Acme again." })] }, { finds, terms });
  assert.equal(result.code, 0, result.log);
  assert.match(result.log, /^1 new sensitive find \(0 secret, 1 private\)/m);
  assert.match(result.log, /^2 new sensitive finds in all, with the kept copies \(0 secret, 2 private\)/m);
  assert.equal(JSON.parse(fs.readFileSync(finds, "utf8")).length, 2);
});

test("a title cleaned of a home folder path gives no find in the built pages, with home listed", () => {
  const out = makeTempDir();
  const terms = path.join(out, "terms.txt");
  fs.writeFileSync(terms, "home\n");
  const root = makeRoot();
  const state = { issues: [issue(1, { title: `Fails in ${["/ho", "me/alice/work"].join("")}` })], pulls: [pull(2)] };
  const result = runExport(root, state, { finds: path.join(out, "finds.json"), terms });
  assert.equal(result.code, 0, result.log);
  assert.match(read(root, ENTRY), /\\\[removed: home folder path\\\]/);
  assert.deepEqual(check(root, { terms: ["home"] }), []);
});

test("a month folder that lost its last entry loses its index", () => {
  const root = makeRoot();
  const state = ONE();
  assert.equal(runExport(root, state).code, 0);
  const stale = "docs/history/2026/09/README.md";
  fs.mkdirSync(path.dirname(path.join(root, stale)), { recursive: true });
  fs.writeFileSync(path.join(root, stale), "# old\n");
  assert.ok(check(root).some((problem) => problem.startsWith(`${stale}: a file that \`build\` would remove`)));
  build(root);
  assert.ok(!exists(root, stale));
  assert.deepEqual(check(root), []);
});

// ---------------------------------------------------------------------------------------------
// check

test("check finds a stale page, a broken raw file, a malformed entry and a dead link", () => {
  const make = () => {
    const root = makeRoot();
    const state = ONE();
    state.issues[0].body = "See [details](docs/example.md).\n\n```md\n[x](missing.md)\n```";
    assert.equal(runExport(root, state).code, 0);
    assert.deepEqual(check(root), []); // copied text with relative links does not fail
    return root;
  };
  const edit = (root, file, change) => fs.writeFileSync(path.join(root, file), change(read(root, file)));

  let root = make();
  edit(root, "docs/history/current-state.md", (text) => `${text}\nextra\n`);
  assert.deepEqual(check(root), ["docs/history/current-state.md: stale; run `npm run history -- build`"]);

  root = make();
  edit(root, RAW_PULL, (text) => text.replace('kind: "pull"', "kind: pull"));
  assert.ok(check(root).some((problem) => /pull-002\.md: the value of `kind` in the top block is not JSON/.test(problem)));
  // The entry of that PR gets no second message: the message on its raw copy is the one to act on.
  assert.ok(!check(root).some((problem) => problem.includes("an entry with no merged PR")), check(root).join("\n"));

  root = make();
  edit(root, ENTRY, (text) => text.replace(FIELDS_MARK, ""));
  assert.ok(check(root).includes(`${ENTRY}: a marker line is missing`));

  root = make();
  edit(root, ENTRY, (text) => text.replace("## Why", "## Reason"));
  assert.ok(check(root).some((problem) => problem.startsWith(`${ENTRY}: the fields are not`)));

  root = make();
  edit(root, ENTRY, (text) => setField(text, "Left open", "See [the notes](../notes.md), [a part](ticket-001.md#why) and [the folder](../11)."));
  assert.deepEqual(check(root), [`${ENTRY}: the link to ../notes.md points to no file`]);

  root = make();
  fs.writeFileSync(path.join(root, "docs/history/2026/11/notes.txt"), "x");
  fs.writeFileSync(path.join(root, "docs/history/2026/11/ticket-044.md"), read(root, ENTRY).replace("- PR: [#2]", "- PR: [#77]"));
  assert.deepEqual(check(root), [
    "docs/history/2026/11/notes.txt: a file name that the history folder does not use",
    "docs/history/2026/11/ticket-044.md: an entry with no merged PR in the raw copies"
  ]);
});

test("check finds a stale generated field, but not a field that was completed by hand", () => {
  const root = makeRoot();
  assert.equal(runExport(root, ONE()).code, 0);
  const lose = (text) => text.replace('"Problem","Change"', '"Problem"');
  fs.writeFileSync(path.join(root, RAW_PULL), lose(read(root, RAW_PULL)));
  // The gap list and the state page count the new gap, so they are stale too.
  assert.ok(check(root).includes(`${ENTRY}: stale; run \`npm run history -- build\``));
  build(root);
  assert.equal(parseEntry(read(root, ENTRY)).fields["Why"], "See `## Problem` in [PR #2](../../github/2026/11/pull-002.md).");
  assert.equal(parseEntry(read(root, ENTRY)).fields["What changed"], NOT_RECORDED);
  fs.writeFileSync(path.join(root, ENTRY), setField(read(root, ENTRY), "What changed", "The band got a part."));
  build(root); // the gap list loses the gap that was filled by hand
  assert.equal(parseEntry(read(root, ENTRY)).fields["What changed"], "The band got a part.");
  assert.deepEqual(check(root), []);
});

test("check finds two decision records with one number, and sensitive text", () => {
  const root = makeRoot();
  assert.equal(runExport(root, ONE()).code, 0);
  fs.mkdirSync(path.join(root, "docs/decisions"), { recursive: true });
  fs.writeFileSync(path.join(root, "docs/decisions/0001-a.md"), "# 0001. A\n\n- Status: accepted\n- Date: 2026-11-15\n");
  fs.writeFileSync(path.join(root, "docs/decisions/0001-b.md"), `# 0001. B\n\n- Status: accepted\n- Date: 2026-11-15\n\nMail ${EMAIL}.\n`);
  assert.throws(() => build(root), /have the same number 0001/); // `build` writes nothing while a number is double
  const problems = check(root);
  assert.ok(problems.includes("docs/decisions: 0001-a.md and 0001-b.md have the same number 0001"));
  assert.ok(problems.includes("docs/decisions/0001-b.md:6: email address"));
  assert.ok(!problems.join("\n").includes(EMAIL));
  assert.deepEqual(check(root, { terms: ["0001. a"] }).filter((problem) => problem.endsWith("private term")), [
    "docs/decisions/0001-a.md:1: private term"
  ]);
});

test("check reads UTF-16 with its mark, and reports a file in another encoding", () => {
  const root = makeRoot();
  assert.equal(runExport(root, ONE()).code, 0);
  const entry = Object.keys(snapshot(root)).find((file) => /\/ticket-\d+\.md$/.test(file));
  const entryText = read(root, entry);
  const cut = entryText.indexOf("\n");
  fs.writeFileSync(path.join(root, entry), Buffer.from(`${entryText.slice(0, cut)} caf\xe9${entryText.slice(cut)}`, "latin1"));
  assert.ok(check(root).includes(`${entry}: it is not UTF-8 or UTF-16 text; check it by hand`), check(root).join("\n"));
  fs.writeFileSync(path.join(root, entry), entryText);
  // A level-one heading in a hand-written field is text of that field: the entry still parses.
  fs.writeFileSync(path.join(root, entry), entryText.replace(/^## Left open\n\n/m, "## Left open\n\nSteps to try:\n\n# Linux\n\n"));
  assert.ok(!check(root).some((problem) => problem.startsWith(`${entry}: `)), check(root).join("\n"));
  fs.writeFileSync(path.join(root, entry), entryText);
  // A folder at the path of an entry is named too, not left out with no word.
  fs.rmSync(path.join(root, entry));
  fs.mkdirSync(path.join(root, entry));
  assert.ok(check(root).some((problem) => problem.startsWith(`${entry}: `)), check(root).join("\n"));
  fs.rmSync(path.join(root, entry), { recursive: true });
  fs.writeFileSync(path.join(root, entry), entryText);
  fs.mkdirSync(path.join(root, "docs/decisions"), { recursive: true });
  const record = `# 0001. A\n\n- Status: accepted\n- Date: 2026-11-15\n\nMail ${EMAIL}.\n`;
  fs.writeFileSync(path.join(root, "docs/decisions/0001-a.md"), Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(record, "utf16le")]));
  assert.ok(check(root).includes("docs/decisions/0001-a.md:6: email address"));
  fs.writeFileSync(path.join(root, "docs/decisions/0001-a.md"), Buffer.from(record, "utf16le")); // no mark
  const problems = check(root);
  assert.ok(problems.includes("docs/decisions/0001-a.md: it is not UTF-8 or UTF-16 text; check it by hand"), problems.join("\n"));
  assert.equal(problems.filter((problem) => problem.startsWith("docs/decisions/0001-a.md: it is not")).length, 1);
});

test("check --export-base accepts generated changes only", () => {
  const root = makeRoot();
  assert.equal(runExport(root, ONE()).code, 0);
  const base = read(root, ENTRY);
  const run = (changed, baseFiles) =>
    check(root, {
      exportBase: "origin/main",
      changedPaths: () => changed,
      gitShow: (ref, file) => baseFiles[file] ?? null
    });
  assert.deepEqual(run([ENTRY, "docs/decisions/README.md"], {}), []);
  assert.deepEqual(run(["CLAUDE.md"], {}), ["CLAUDE.md: changed, but an export changes only docs/history/ and docs/decisions/README.md"]);

  const byHand = setField(base, "Left open", "A note by hand.");
  fs.writeFileSync(path.join(root, ENTRY), byHand);
  assert.deepEqual(run([ENTRY], {}), [`${ENTRY}: the field "Left open" changed by hand`]); // a new entry
  assert.deepEqual(run([ENTRY], { [ENTRY]: base }), [`${ENTRY}: the field "Left open" changed by hand`]); // an entry the base has
  assert.deepEqual(run([ENTRY], { [ENTRY]: byHand }), []); // the base has the same hand-written text

  fs.writeFileSync(path.join(root, ENTRY), base.replace(FIELDS_MARK, `${FIELDS_MARK}\n- Backfilled: today.`));
  assert.deepEqual(run([ENTRY], { [ENTRY]: base }), [`${ENTRY}: the note lines changed by hand`]);

  // A person's citation in the generated form, but of another PR or another section, is
  // hand-written: the build keeps it, and an export that drops it is refused.
  const own = Number(/^- PR: \[#(\d+)\]/m.exec(base)[1]);
  const ownCopy = /\]\(([^)]*pull-0*\d+\.md)\)/.exec(base)[1];
  for (const cite of [
    `See \`## State\` in [PR #${own + 1}](../../github/2026/11/pull-${own + 1}.md).`,
    `See \`## Change\` in [PR #${own}](x.md).`,
    `See \`## State\` in [PR #${own}](${ownCopy}#state).`,
    `See \`## State\` in [PR #${own}](https://example.com/archive/${ownCopy.split("/").pop()}).`,
    `See \`## State\` in [PR #${own}](../${ownCopy}).`,
    // Indented, a citation that is not generated keeps its indent too. (An indented copy of the
    // own pointer is generated: the build writes the same pointer, with no indent.)
    `    See \`## State\` in [PR #${own}](${ownCopy}#state).`
  ]) {
    const cited = setField(base, "Left open", cite);
    fs.writeFileSync(path.join(root, ENTRY), cited);
    build(root);
    assert.equal(read(root, ENTRY), cited, cite);
    fs.writeFileSync(path.join(root, ENTRY), base);
    assert.deepEqual(run([ENTRY], { [ENTRY]: cited }), [`${ENTRY}: the field "Left open" changed by hand`], cite);
  }
  // The entry's PR is read from its header only: a `- PR:` line in a field does not stand in
  // for a header line that is gone.
  fs.writeFileSync(path.join(root, ENTRY), setField(base.replace(/^- PR: .*\n/m, ""), "Left open", `\`\`\`\n- PR: [#${own}](x.md)\n\`\`\``));
  assert.ok(check(root).some((problem) => problem.startsWith(`${ENTRY}: `)), check(root).join("\n"));
  // With a marker line gone, a second `- PR:` line in a field does not hide that fault.
  fs.writeFileSync(path.join(root, ENTRY), setField(base, "Left open", `\`\`\`\n- PR: [#${own}](x.md)\n\`\`\``).replace(`${FIELDS_MARK}\n`, ""));
  assert.ok(check(root).includes(`${ENTRY}: a marker line is missing`), check(root).join("\n"));
  fs.writeFileSync(path.join(root, ENTRY), base);
});

// ---------------------------------------------------------------------------------------------
// Sensitive text

test("each pattern kind is found, and the allowed forms are not", () => {
  const join = (...parts) => parts.join("");
  const cases = [
    ["private key", join("-----BEGIN RSA ", "PRIVATE KEY-----\nMIIEow\n", "-----END RSA ", "PRIVATE KEY-----")],
    ["Anthropic key", join("sk-", "ant-", "abc123DEF456ghi789JKL0")],
    ["OpenAI key", join("sk-", "proj-", "abc123DEF456ghi789JKL0")],
    ["GitHub token", TOKEN],
    ["GitHub token", join("github_", "pat_", "11ABCDEFG0abcdefghijkl_mnop")],
    ["AWS key id", join("AK", "IA", "ABCDEFGHIJKLMNOP")],
    ["Google key", join("AI", "za", "SyA1234567890abcdefghijklmnopqrstuv")],
    ["Slack token", join("xo", "xb-", "123456789012-abcdefghij")],
    ["JWT", join("ey", "JhbGciOiJIUzI1NiJ9", ".ey", "JzdWIiOiIxMjM0NTY3ODkwIn0", ".abcdefghijklmnop")],
    ["URL with a password", join("postgres://", "admin:", "hunter2pass", "@db.internal/app")],
    ["signed URL", join("https://x.example.com/file?X-Amz-", "Signature=", "0123456789abcdef0123")],
    ["cookie", join("Set-", "Coo", "kie: session=", "abcdef0123456789")],
    ["connection string", join("Server=x;", "Pass", "word=", "s3cretValue;")],
    ["password or key value", join("pass", "word = ", "'correct-horse-9'")],
    ["password or key value", join("api_", "key: ", "abcDEF123456xyz")],
    // Punctuation inside the value is part of it, also before its 8th character.
    ["password or key value", join("pass", "wd=", "ab$cdefgh")],
    ["password or key value", join("sec", 'ret="', 'a,b;cdefgh12"')],
    ["password or key value", join("client_", "secret=", "x{y}(z)|w[v]u")],
    ["connection string", join("Server=x;", "Pwd=", "ab$c{d}ef;")],
    // A quoted value is found whole, spaces too.
    ["password or key value", join("pass", 'wd="', 'correct horse battery"')],
    ["password or key value", join("pass", 'wd="', 'abcdefghij\\"rest-of-it"')],
    ["email address", EMAIL],
    ["phone number", join("+31 ", "6 1234 ", "5678")],
    ["home folder path", join("C:", "\\Users\\", "janedoe", "\\work")],
    ["home folder path", join("C:", "/Users/", "janedoe")],
    ["home folder path", join("/c/", "Users/", "janedoe", "/x")],
    ["home folder path", join("/home/", "janedoe", "/.config")],
    ["home folder path", join("/Users/", "janedoe")],
    // A path inside JSON text has doubled separators.
    ["home folder path", join("C:", "\\\\Users\\\\", "janedoe", "\\\\work")],
    ["bearer token", join("Authorization: Bear", "er ", "abcdefghijklmnop1234567890")],
    ["bearer token", join("authorization: bear", "er ", "abcdefghijklmnop1234567890")],
    ["bearer token", join('{"authorization": "bear', "er ", 'abcdefghijklmnop1234567890"}')],
    ["bearer token", join("headers: { authorization: 'bear", "er ", "abcdefghijklmnop1234567890' }")],
    ["bearer token", join("AUTHORIZATION: bear", "er ", "abcdefghijklmnop1234567890")],
    ["home folder path", join("/c/", "/Users//", "janedoe", "/x")],
    // A person's address at GitHub is private; only GitHub's own addresses are allowed.
    ["email address", join("jane.doe", "@github.com")]
  ];
  for (const [kind, value] of cases) {
    const finds = findSensitive(`before ${value} after`);
    assert.deepEqual(finds.map((find) => find.kind), [kind], value.slice(0, 12));
    // The whole value is found, so no part of it stays after the redaction.
    if (kind === "password or key value") {
      assert.ok(value.endsWith(finds[0].value.slice(-4)), value.slice(0, 12));
    }
    const cleaned = redact(`before ${value} after`, finds);
    assert.ok(!cleaned.includes(finds[0].value), kind);
    assert.ok(cleaned.startsWith("before ") && cleaned.includes(`[removed: ${kind}]`) && cleaned.endsWith(" after"), cleaned);
  }
  const fine = [
    "noreply@anthropic.com",
    "49699333+dependabot[bot]@users.noreply.github.com",
    "git@github.com:tmathura/copilot-plugin-cc.git",
    "noreply@github.com",
    "git config user.email action@github.com",
    "the Bearer\nauthentication/authorization-header text",
    "uses bearer authentication/authorization-header checks",
    "the Authorization: Bearer \$TOKEN header, and a Bearer token",
    "tests@example.com",
    "copilot@tmathura-copilot and actions/checkout@v7.0.1",
    "the secret: removing the text does not make it safe",
    "`password=` and `api_key=` style values",
    'const secret = path.join(outside, "secret.md");',
    "/Users/<name> and C:\\Users\\<x> and /home/runner/work",
    "https://fossil-scm.org/home/doc/trunk/www/bugtheory.wiki",
    "run 43582747667 and +1 more",
    "task-force-one-two-three-four-five"
  ];
  for (const text of fine) {
    assert.deepEqual(findSensitive(text), [], text);
  }
  // A key inside a value that is let pass, and a key-like word in quotes with more text, are found.
  for (const text of [
    join("sec", 'ret: "use api_', 'key=AbC123def456ghi for tests"'),
    join('"sec', 'ret": "rotate my_', 'token=AbC123def456ghi weekly"'),
    join("sec", "ret: off,client_sec", "ret=abcdefghijkl"),
    join("api_", 'key: "AbC123def456ghi ', '# rotated"'),
    // A backslash before the closing quote is a plain character when no other quote closes it.
    join("pass", 'word = "correct horse battery\\', '"'),
    join("PASS", "WORD='correct horse\\", "' # note"),
    // The inner key's value closes the outer quote: the whole outer value is the find, so the
    // cleaned text has nothing left to find.
    join("sec", 'ret: "x api_', 'key="Abc123def456ghi" then build 20261211abcd"'),
    // One level deeper: a value let pass inside the outer one runs past its end.
    join("sec", 'ret: "a pass', 'wd: "b api_', 'key="Abc123def456ghi" then build 20261211abcd"')
  ]) {
    assert.deepEqual(findSensitive(text).map((find) => find.kind), ["password or key value"], text.slice(0, 12));
    assert.deepEqual(findSensitive(redact(text, findSensitive(text))), [], text.slice(0, 12));
  }
  assert.deepEqual(findSensitive("line one\nthe Acme project", ["acme", ""]).map((find) => [find.kind, find.line, find.value]), [["private term", 2, "Acme"]]);
  // A listed word inside a marker that the script writes is no find; the same word in text is.
  const marked = "[removed: home folder path] and [removed: private term] and [left out: 1200 characters of encoded text] at home";
  assert.deepEqual(findSensitive(marked, ["home", "term", "encoded"]).map((find) => find.value), ["home"]);
  assert.equal(redact(marked, findSensitive(marked, ["home"])), marked.replace(/home$/, "[removed: private term]"));
  // A built page escapes the brackets of a title: the marker is still the script's own.
  const escaped = marked.replace(/[\\[\]]/g, "\\$&");
  assert.deepEqual(findSensitive(escaped, ["home", "term", "encoded"]).map((find) => find.value), ["home"]);
  // A marker with another kind is not the script's own, so a word in it is still found.
  assert.equal(findSensitive("[removed: home town]", ["home"]).length, 1);
});

test("scan gives exit 0, 1 and 2, and never prints the value", () => {
  const dir = makeTempDir();
  const clean = path.join(dir, "clean.md");
  const dirty = path.join(dir, "dirty.md");
  const terms = path.join(makeTempDir(), "terms.txt"); // outside the folder that the command runs in
  fs.writeFileSync(clean, "Nothing here, only Acme.\n");
  fs.writeFileSync(dirty, `one\ntoken ${TOKEN}\n`);
  fs.writeFileSync(terms, "\nacme\n\n");
  const scan = (...args) => run(process.execPath, [SCRIPT, "scan", ...args], { cwd: dir, timeout: 30_000 });

  assert.equal(scan(clean).status, 0);
  const found = scan(clean, dirty);
  assert.equal(found.status, 1);
  assert.equal(found.stdout.trim(), `${dirty}:2: GitHub token`);
  assert.ok(!found.stdout.includes(TOKEN) && !found.stderr.includes(TOKEN));
  // UTF-16 with a byte order mark is read as text; other text that is not UTF-8 stops the scan.
  const wide = path.join(dir, "wide.txt");
  fs.writeFileSync(wide, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(`one\ntoken ${TOKEN}\n`, "utf16le")]));
  assert.equal(scan(wide).stdout.trim(), `${wide}:2: GitHub token`);
  const wideBig = path.join(dir, "wide-be.txt");
  fs.writeFileSync(wideBig, Buffer.concat([Buffer.from([0xfe, 0xff]), Buffer.from(`token ${TOKEN}\n`, "utf16le").swap16()]));
  assert.equal(scan(wideBig).status, 1);
  // UTF-16 with no mark and UTF-32 hold a NUL character: not text that the scan can check.
  const noMark = path.join(dir, "no-mark.txt");
  fs.writeFileSync(noMark, Buffer.from(`token ${TOKEN}\n`, "utf16le"));
  assert.equal(scan(noMark).status, 2);
  const wider = path.join(dir, "utf32.txt");
  fs.writeFileSync(wider, Buffer.concat([Buffer.from([0xff, 0xfe, 0, 0]), Buffer.from("t\0\0\0o\0\0\0", "latin1")]));
  assert.equal(scan(wider).status, 2);
  // A --terms file is read the same way: UTF-16 with its mark works, Latin-1 stops the scan.
  const wideTerms = path.join(makeTempDir(), "wide-terms.txt");
  fs.writeFileSync(wideTerms, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from("acme\n", "utf16le")]));
  assert.equal(scan("--terms", wideTerms, clean).stdout.trim(), `${clean}:1: private term`);
  const latinTerms = path.join(makeTempDir(), "latin-terms.txt");
  fs.writeFileSync(latinTerms, Buffer.from("Acm\xe9\n", "latin1"));
  assert.equal(scan("--terms", latinTerms, clean).status, 2);
  const broken = path.join(dir, "broken.bin");
  fs.writeFileSync(broken, Buffer.from([0x74, 0x6f, 0xc3, 0x28, 0x0a]));
  const notText = scan(broken);
  assert.equal(notText.status, 2);
  assert.ok(notText.stderr.includes("not UTF-8 or UTF-16 text"), notText.stderr);
  const withTerms = scan("--terms", terms, clean);
  assert.equal(withTerms.status, 1);
  assert.equal(withTerms.stdout.trim(), `${clean}:1: private term`);
  assert.equal(scan().status, 2);
  assert.equal(scan(path.join(dir, "missing.md")).status, 2);
  assert.equal(scan("--terms", path.join(dir, "missing.txt"), clean).status, 2);
  assert.equal(scan("--finds", terms, clean).status, 2);
  fs.writeFileSync(path.join(dir, "terms.txt"), "acme\n");
  assert.equal(scan("--terms", path.join(dir, "terms.txt"), clean).status, 2); // a list inside the repo
  assert.equal(run(process.execPath, [SCRIPT, "nothing"], { cwd: dir, timeout: 30_000 }).status, 2);
});

test("a private detail is replaced and listed once; a later value in the same place is new", () => {
  const root = makeRoot();
  const out = makeTempDir();
  const finds = path.join(out, "finds.json");
  const acknowledged = path.join(out, "acknowledged.json");
  const terms = path.join(out, "terms.txt");
  fs.writeFileSync(terms, "Acme Corp\n\n");
  const state = ONE();
  state.comments = [comment(1, { id: 7, body: `Ask ${EMAIL} at Acme Corp.` })];
  const first = runExport(root, state, { finds, terms });
  assert.equal(first.code, 0);
  const text = read(root, RAW_ISSUE);
  assert.match(text, /Ask \[removed: email address\] at \[removed: private term\]\./);
  const place = `${URL}/issues/1#issuecomment-7`;
  const listed = JSON.parse(fs.readFileSync(finds, "utf8"));
  assert.deepEqual(listed, [
    { kind: "email address", group: "private", place, sha256: sha256(EMAIL), public: true },
    { kind: "private term", group: "private", place, sha256: sha256("Acme Corp"), public: true }
  ]);
  assert.ok(![first.log, fs.readFileSync(finds, "utf8"), ...Object.values(snapshot(root))].join("\n").includes(EMAIL));
  assert.deepEqual(check(root), []);

  // The owner was told: the finds are acknowledged, and a run with the same text lists nothing.
  // The list is saved with a UTF-8 byte order mark, as an editor on Windows can save it.
  fs.writeFileSync(acknowledged, `﻿${JSON.stringify(listed)}`);
  fs.rmSync(finds);
  assert.equal(runExport(root, state, { finds, acknowledged, terms }).code, 0);
  assert.ok(!fs.existsSync(finds));
  // `scan` reads it the same way.
  const commentText = path.join(out, "comment.txt");
  fs.writeFileSync(commentText, `Ask ${EMAIL} at Acme Corp.\n`);
  const scanned = run(process.execPath, [SCRIPT, "scan", "--place", place, "--public", "true", "--acknowledged", acknowledged, "--terms", terms, commentText], { cwd: root, timeout: 30_000 });
  assert.equal(scanned.status, 0, scanned.stdout + scanned.stderr);

  // Another address in the same comment gives the same replaced text, and is still a new find.
  state.comments[0].body = `Ask ${EMAIL_2} at Acme Corp.`;
  const before = read(root, RAW_ISSUE);
  assert.equal(runExport(root, state, { finds, acknowledged, terms }).code, 0);
  assert.equal(untimed(read(root, RAW_ISSUE)), untimed(before));
  assert.deepEqual(JSON.parse(fs.readFileSync(finds, "utf8")), [{ kind: "email address", group: "private", place, sha256: sha256(EMAIL_2), public: true }]);
});

test("a public secret stops the export until that exact value is acknowledged", () => {
  const root = makeRoot();
  const out = makeTempDir();
  const finds = path.join(out, "finds.json");
  const acknowledged = path.join(out, "acknowledged.json");
  const state = ONE();
  state.pulls[0].body = `${FULL_BODY}\n\nThe token was ${TOKEN}.`;
  const stopped = runExport(root, state, { finds });
  assert.equal(stopped.code, 4);
  assert.deepEqual(tree(root), []);
  const listed = JSON.parse(fs.readFileSync(finds, "utf8"));
  assert.deepEqual(listed, [{ kind: "GitHub token", group: "secret", place: `${URL}/pull/2`, sha256: sha256(TOKEN), public: true }]);
  assert.ok(!stopped.log.includes(TOKEN) && !fs.readFileSync(finds, "utf8").includes(TOKEN));

  fs.writeFileSync(acknowledged, JSON.stringify(listed));
  assert.equal(runExport(root, state, { finds, acknowledged }).code, 0);
  assert.match(read(root, RAW_PULL), /The token was \[removed: GitHub token\]\./);
  assert.ok(!Object.values(snapshot(root)).join("\n").includes(TOKEN));
  const done = snapshot(root);

  for (const body of [
    `${FULL_BODY}\n\nThe token was ${TOKEN_2}.`, // another token in the same place
    `${FULL_BODY}\n\nThe token was ${TOKEN}. And ${TOKEN_2}.` // a second one of the same kind
  ]) {
    state.pulls[0].body = body;
    assert.equal(runExport(root, state, { finds, acknowledged }).code, 4);
    assert.deepEqual(snapshot(root), done);
  }
  state.pulls[0].body = `${FULL_BODY}\n\nThe token was ${TOKEN}.`;
  state.comments = [comment(1, { id: 8, body: `Also ${TOKEN}.` })]; // the same token in another place
  assert.equal(runExport(root, state, { finds, acknowledged }).code, 4);
});

test("option files inside the repo, or missing, give exit 2", () => {
  const root = makeRoot();
  const out = makeTempDir();
  for (const more of [
    { finds: path.join(root, "finds.json") },
    { acknowledged: path.join(root, "acknowledged.json") },
    { terms: path.join(root, "terms.txt") },
    { acknowledged: path.join(out, "missing.json") },
    { terms: path.join(out, "missing.txt") }
  ]) {
    assert.equal(runExport(root, ONE(), more).code, 2, JSON.stringify(Object.keys(more)));
    assert.deepEqual(tree(root), []);
  }

  // A folder in the repo whose name starts with two dots is inside the repo.
  fs.mkdirSync(path.join(root, "..local"));
  assert.equal(runExport(root, ONE(), { finds: path.join(root, "..local", "finds.json") }).code, 2);
  fs.rmdirSync(path.join(root, "..local"));
  assert.deepEqual(tree(root), []);

  // A path through a link to the repo folder is inside the repo too.
  const alias = path.join(out, "alias");
  fs.symlinkSync(root, alias, "junction");
  assert.equal(runExport(root, ONE(), { finds: path.join(alias, "finds.json") }).code, 2);
  assert.deepEqual(tree(root), []);
  // A link in the repo that points to a file outside it: a write would put a file in the repo.
  const outside = path.join(out, "finds.json");
  fs.writeFileSync(outside, "[]\n");
  try {
    fs.symlinkSync(outside, path.join(root, "finds.json"));
  } catch {
    return; // this system does not let the test make a link to a file
  }
  assert.equal(runExport(root, ONE(), { finds: path.join(root, "finds.json") }).code, 2);
  // The link is still a link, and no history file was written.
  assert.ok(fs.lstatSync(path.join(root, "finds.json")).isSymbolicLink());
  assert.deepEqual(tree(root), []);
});

test("a finds file that cannot be written gives exit 2, no history file, and the place without the value", () => {
  const root = makeRoot();
  const out = makeTempDir();
  const finds = path.join(out, "finds.json");
  const state = ONE();
  state.issues[0].body = `Mail ${EMAIL}.`;
  const result = runExport(root, state, {
    finds,
    write: () => {
      throw new Error("disk full");
    }
  });
  assert.equal(result.code, 2);
  assert.match(result.log, new RegExp(`find: email address \\(private\\) at ${URL}/issues/1`));
  assert.ok(!result.log.includes(EMAIL));
  assert.deepEqual(tree(root), []);
  assert.equal(runExport(root, state).code, 2); // no --finds file at all
  assert.deepEqual(tree(root), []);
});

test("a write that fails part of the way gives exit 2, and a second run completes the tree", () => {
  const clean = makeRoot();
  const state = { issues: [issue(1), issue(3)], pulls: [pull(2)] };
  assert.equal(runExport(clean, state).code, 0);

  const root = makeRoot();
  let writes = 0;
  const result = runExport(root, state, {
    write: (full, text) => {
      writes += 1;
      if (writes === 3) {
        throw new Error("disk full");
      }
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, text);
    }
  });
  assert.equal(result.code, 2);
  assert.match(result.log, /^cannot write docs\/history\/.+: disk full$/m);
  assert.deepEqual(tree(root), []); // no target file is touched before every new file is written
  assert.equal(runExport(root, state).code, 0);
  assert.deepEqual(snapshot(root), snapshot(clean));
});

// ---------------------------------------------------------------------------------------------
// Cases from the review rounds

test("a merge or a release run in a month with no new item gives an index with no dead link", () => {
  const root = makeRoot();
  const state = {
    issues: [issue(1)],
    pulls: [pull(2, { merged_at: "2026-12-01T09:00:00Z", closed_at: "2026-12-01T09:00:00Z" })],
    versions: { [SHA("a")]: "0.2.0" },
    comments: [comment(2, { id: 1, created_at: "2027-01-02T09:00:00Z", body: "Release run v0.2.0\n\n| 1 | pass |" })]
  };
  assert.equal(runExport(root, state).code, 0);
  assert.ok(exists(root, "docs/history/2026/12/ticket-001.md"));
  assert.ok(!read(root, "docs/history/2026/12/README.md").includes("raw copies of this month"));
  // The run table was posted in January; its entry is in the month of the merge.
  assert.ok(exists(root, "docs/history/2026/12/release-run-v0.2.0.md") && !exists(root, "docs/history/2027"));
  assert.ok(!exists(root, "docs/history/github/2026/12/README.md"));
  // November holds the raw copies and no merge, so it has only the raw index.
  assert.ok(exists(root, "docs/history/github/2026/11/README.md") && !exists(root, "docs/history/2026/11/README.md"));
  assert.match(read(root, "docs/history/README.md"), /- 2026-11: no merged change; \[2 raw copies\]/);
  assert.deepEqual(check(root), []);
});

test("a count of one has the singular, and every other count the plural", () => {
  assert.deepEqual([0, 1, 2].map((n) => countOf(n, "release run")), ["0 release runs", "1 release run", "2 release runs"]);
  assert.deepEqual([0, 1, 2].map((n) => countOf(n, "raw copy", "raw copies")), ["0 raw copies", "1 raw copy", "2 raw copies"]);
});

test("the index line of a month with one of each has the singular", () => {
  const root = makeRoot();
  const state = {
    issues: [issue(1, { created_at: "2026-10-31T10:00:00Z" })],
    pulls: [pull(2)],
    versions: { [SHA("a")]: "0.2.0" },
    comments: [comment(2, { body: "Release run v0.2.0\n\n| 1 | pass |" })]
  };
  assert.equal(runExport(root, state).code, 0);
  assert.match(
    read(root, "docs/history/README.md"),
    /\[2026-11\]\(2026\/11\/README\.md\): 1 merged change, 1 release run; \[1 raw copy\]/
  );
});

test("--export-base compares with the start of the branch, and a hand-written field of the base must stay", () => {
  const root = makeRoot();
  const state = ONE();
  state.pulls[0].body = "## Problem\n\nP.";
  assert.equal(runExport(root, state).code, 0);
  const generated = read(root, ENTRY);
  const withFact = setField(generated, "Left open", "A fact with its source.");
  const seen = [];
  const problems = check(root, {
    exportBase: "branch-start",
    changedPaths: (ref) => (seen.push(ref), []),
    gitShow: (ref, file) => (seen.push(ref), file === ENTRY ? withFact : null)
  });
  assert.deepEqual(problems, [`${ENTRY}: the field "Left open" changed by hand`]); // the export removed the fact
  assert.deepEqual([...new Set(seen)], ["branch-start"]);

  // The command asks git where the branch left the ref, and compares with that commit.
  const result = runExport(root, { ...state, base: { [ENTRY]: generated } }, { exportBase: "origin/main" });
  assert.equal(result.code, 0);
  assert.ok(result.calls.includes("git merge-base origin/main HEAD"));
  assert.ok(result.calls.includes("git diff --name-only --no-renames -z branch-start"));
  assert.ok(!result.calls.some((call) => call.includes("--no-renames origin/main")));
  const failed = runExport(root, { ...state, fail: (tool, args) => tool === "git" && args[0] === "merge-base" }, { exportBase: "origin/main" });
  assert.equal(failed.code, 2);
});

test("a public secret gives exit 4 also when the finds file cannot be written", () => {
  for (const more of [{}, { finds: path.join(makeTempDir(), "finds.json"), write: () => { throw new Error("disk full"); } }]) {
    const root = makeRoot();
    const state = ONE();
    state.issues[0].body = `The token was ${TOKEN}.`;
    const result = runExport(root, state, more);
    assert.equal(result.code, 4);
    assert.match(result.log, new RegExp(`find: GitHub token \\(secret\\) at ${URL}/issues/1`));
    assert.ok(!result.log.includes(TOKEN));
    assert.deepEqual(tree(root), []);
  }
  // A secret in a kept copy gives exit 4 too, when GitHub has only a private find and the finds
  // file cannot be written, and when two releases on GitHub have one file name.
  const listed = path.join(makeTempDir(), "terms.txt");
  fs.writeFileSync(listed, "acme\n");
  for (const [change, more] of [
    [(state) => (state.issues[0].body = "About Acme."), { terms: listed }],
    [(state) => (state.issues[0].body = "About Acme."), { terms: listed, finds: path.join(makeTempDir(), "finds.json"), write: () => { throw new Error("disk full"); } }],
    [(state) => (state.releases = [release("v1/rc1", { id: 5 }), release("v1-rc1", { id: 6 })]), {}]
  ]) {
    const root = makeRoot();
    assert.equal(runExport(root, { ...ONE(), issues: [issue(1), issue(5)] }).code, 0);
    const kept = tree(root).find((file) => file.endsWith("/issue-005.md"));
    fs.writeFileSync(path.join(root, kept), `${read(root, kept)}\nToken ${TOKEN}\n`);
    const before = snapshot(root);
    const state = ONE();
    change(state);
    const result = runExport(root, state, more);
    assert.equal(result.code, 4, result.log);
    assert.ok(!result.log.includes(TOKEN));
    assert.deepEqual(snapshot(root), before);
  }
  // The first write of the finds file fails and the second, after the kept copies, works: the
  // file holds every find, so the export goes on.
  {
    const root = makeRoot();
    assert.equal(runExport(root, { ...ONE(), issues: [issue(1), issue(5)] }).code, 0);
    const kept = tree(root).find((file) => file.endsWith("/issue-005.md"));
    fs.writeFileSync(path.join(root, kept), `${read(root, kept)}\nAbout Acme.\n`);
    const out = makeTempDir();
    const finds = path.join(out, "finds.json");
    const terms = path.join(out, "terms.txt");
    fs.writeFileSync(terms, "acme\n");
    let first = true;
    const write = (file, text) => {
      if (file === path.resolve(finds) && first) {
        first = false;
        throw new Error("locked for a moment");
      }
      defaultWrite(file, text);
    };
    const state = ONE();
    state.issues[0].body = "Acme again.";
    const result = runExport(root, state, { finds, terms, write });
    assert.equal(result.code, 0, result.log);
    assert.equal(JSON.parse(fs.readFileSync(finds, "utf8")).length, 2);
  }
  // After a failed render the kept copies are checked, but no other file is named to repair.
  {
    const root = makeRoot();
    assert.equal(runExport(root, ONE()).code, 0);
    const copy = tree(root).find((file) => file.endsWith("/issue-001.md"));
    fs.renameSync(path.join(root, copy), path.join(root, "docs/history/github/issue-001.md"));
    const clash = runExport(root, { ...ONE(), releases: [release("v1/rc1", { id: 5 }), release("v1-rc1", { id: 6 })] });
    assert.equal(clash.code, 2, clash.log);
    assert.ok(!clash.log.includes("issue-001.md"), clash.log);
    // A broken file is not named either (the run after the fix names it), but its text is
    // still checked: a secret in it gives exit 4.
    const broken = "docs/history/github/2026/10/issue-004.md";
    fs.mkdirSync(path.join(root, "docs/history/github/2026/10"), { recursive: true });
    fs.writeFileSync(path.join(root, broken), '---\nkind: "issue"\nno value\n---\n');
    const both = runExport(root, { ...ONE(), releases: [release("v1/rc1", { id: 5 }), release("v1-rc1", { id: 6 })] });
    assert.equal(both.code, 2, both.log);
    assert.ok(!both.log.includes(broken), both.log);
    fs.writeFileSync(path.join(root, broken), `---\nkind: "issue"\nno value\n---\nToken ${TOKEN}\n`);
    assert.equal(runExport(root, { ...ONE(), releases: [release("v1/rc1", { id: 5 }), release("v1-rc1", { id: 6 })] }).code, 4);
  }
});

test("a private word that overlaps a secret does not hide it, and a letter that grows in lower case does not move a find", () => {
  const value = ["corp-pass", "word=", "hunter2hunter2"].join("");
  const finds = findSensitive(`see ${value} now`, ["corp-pass"]);
  assert.deepEqual(finds.map((find) => [find.kind, find.group]), [["connection string", "secret"]]);
  // The two finds become one over the whole span, so no part of the private word stays either.
  assert.equal(redact(`see ${value} now`, finds), "see [removed: connection string] now");

  // A value that holds `[` is still found as a whole.
  for (const withBracket of [["Server=x;Pass", "word=ab[c]Sup3rSecret99;"], ["Pw", "d=[Sup3r]SecretValue"], ["Coo", "kie: sid=ab[cdefghijklmnop"]]) {
    const line = withBracket.join("");
    const found = findSensitive(line);
    assert.equal(found.length, 1, line);
    assert.ok(!redact(line, found).includes("Sup3r") && !redact(line, found).includes("cdefgh"), line);
  }
  // Text that an earlier pass replaced is not read as the value of a secret.
  for (const cleaned of ["Pwd=[removed: phone number]", "Pwd=x[removed: private term]", "password=[removed: private term]", "Cookie: id=[removed: private term]"]) {
    assert.deepEqual(findSensitive(cleaned), [], cleaned);
  }

  const text = "İİİ then Acme here";
  assert.equal(redact(text, findSensitive(text, ["acme"])), "İİİ then [removed: private term] here");
});

test("a pending review is left out, and a PR that merged into another branch needs no local commit", () => {
  const root = makeRoot();
  const review = (state, body) => ({ user: { login: "tmathura" }, state, submitted_at: state === "PENDING" ? null : "2026-11-03T09:30:00Z", commit_id: SHA("b"), html_url: `${URL}/pull/2#r`, body });
  const state = {
    ...ONE(),
    reviews: { 2: [review("PENDING", "An unsent draft."), review("COMMENTED", "A sent review.")] }
  };
  state.pulls.push(pull(4, { ticket: 3, base: { ref: "feature/1-change" }, merge_commit_sha: SHA("d") }));
  const result = runExport(root, state);
  assert.equal(result.code, 0);
  assert.ok(read(root, RAW_PULL).includes("A sent review.") && !read(root, RAW_PULL).includes("An unsent draft."));
  assert.ok(!result.calls.some((call) => call.includes(SHA("d"))));
  assert.equal(parseTop(read(root, "docs/history/github/2026/11/pull-004.md")).version_set, null);
  // It has a raw copy and no entry, because its change is not on `main`.
  assert.deepEqual(tree(root).filter((file) => /\/(ticket|pr)-\d+\.md$/.test(file)), [ENTRY]);
  assert.ok(!read(root, "docs/history/current-state.md").includes("#3 "));
  assert.deepEqual(check(root), []);
});

test("a ticket whose first PR merged into a feature branch gets its entry from the PR into main", () => {
  const root = makeRoot();
  const state = {
    issues: [issue(1)],
    pulls: [
      pull(2, { base: { ref: "feature/9-big" }, merge_commit_sha: SHA("d") }),
      pull(5, { ticket: 1, merged_at: "2026-11-06T10:00:00Z", merge_commit_sha: SHA("e") })
    ]
  };
  assert.equal(runExport(root, state).code, 0);
  assert.match(read(root, ENTRY), /- PR: \[#5\]/);
  assert.match(read(root, ENTRY), new RegExp(`- Commit on \`main\`: \`${SHA("e")}\``));
  assert.ok(!exists(root, "docs/history/2026/11/pr-002.md") && !exists(root, "docs/history/2026/11/pr-005.md"));
});

test("a pending inline comment is left out, and a thread with nothing else too", () => {
  const root = makeRoot();
  const node = (body, state) => ({ author: { login: "tmathura" }, createdAt: "2026-11-03T09:00:00Z", url: `${URL}/pull/2#d`, body, state });
  const comments = (...nodes) => ({ pageInfo: { hasNextPage: false }, nodes });
  const state = {
    ...ONE(),
    threads: {
      2: [
        thread({ path: "sent.ts", comments: comments(node("A sent comment.", "SUBMITTED"), node("An unsent reply.", "PENDING")) }),
        thread({ path: "draft.ts", comments: comments(node("An unsent first comment.", "PENDING")) })
      ]
    }
  };
  assert.equal(runExport(root, state).code, 0);
  const text = read(root, RAW_PULL);
  assert.ok(text.includes("A sent comment.") && !text.includes("unsent") && !text.includes("draft.ts"));
});

test("a private key is replaced as a whole, and another key in the same place is a new find", () => {
  const key = (body) => ["-----BEGIN OPENSSH ", "PRIVATE KEY-----\n", body, "\n-----END OPENSSH ", "PRIVATE KEY-----"].join("");
  const one = key("AAAAB3NzaC1yc2EAAAADAQABAAABAQ\nC7vbqajDhA");
  const text = `before\n${one}\nafter`;
  assert.equal(redact(text, findSensitive(text)), "before\n[removed: private key]\nafter");
  // No end line: everything from the first line to the end of the text goes. A key line can
  // be indented, quoted or cut, so no text after the first line is safe to keep.
  for (const body of ["AAAAB3NzaC1yc2EA".repeat(4), "    AAAAB3NzaC1yc2EAAAADAQ", "> AAAAB3Nza\n> C7vbqajDhA", "Proc-Type: 4,ENCRYPTED\n\nAAAAB3"]) {
    const open = `x ${one.split("\n")[0]}\n${body}\n\nMore text follows.`;
    assert.equal(redact(open, findSensitive(open)), "x [removed: private key]", body);
  }
  // A value that only stands next to a marker is still a secret.
  const next = ["Pw", "d=Sup3rSecretValue", "[removed:x"].join("");
  assert.deepEqual(findSensitive(next).map((find) => find.kind), ["connection string"]);

  const root = makeRoot();
  const out = makeTempDir();
  const finds = path.join(out, "finds.json");
  const acknowledged = path.join(out, "acknowledged.json");
  const state = ONE();
  state.issues[0].body = text;
  assert.equal(runExport(root, state, { finds }).code, 4);
  fs.copyFileSync(finds, acknowledged);
  assert.equal(runExport(root, state, { finds, acknowledged }).code, 0);
  assert.ok(!read(root, RAW_ISSUE).includes("AAAAB3"));
  state.issues[0].body = `before\n${key("BBBBB3NzaC1yc2EAAAADAQABAAABAQ")}\nafter`;
  assert.equal(runExport(root, state, { finds, acknowledged }).code, 4);
});

test("a release that GitHub no longer has is not a release, and a run table counts only for its own PR", () => {
  const root = makeRoot();
  const state = { ...ONE(), versions: { [SHA("a")]: "0.2.0" }, releases: [release("v0.2.0")], tags: { "v0.2.0": SHA("a") } };
  state.pulls.push(pull(8, { ticket: 7, merge_commit_sha: SHA("e"), merged_at: "2026-11-04T10:00:00Z" }));
  state.comments = [comment(8, { id: 1, body: "Release run v0.2.0\n\n| 1 | pass |" })]; // on another PR
  assert.equal(runExport(root, state).code, 0);
  assert.match(read(root, ENTRY), /- State: released as v0\.2\.0 \(\[release\]\([^)]+\), no release run table on the PR\)/);
  assert.equal(runExport(root, { ...state, releases: [] }).code, 0);
  assert.match(read(root, ENTRY), /- State: merged with version 0\.2\.0, not released$/m);
  assert.match(read(root, "docs/history/current-state.md"), /- Last release: none/);
  assert.deepEqual(check(root), []);
});

test("sensitive text in a label, a branch name or a thread path is found too", () => {
  const out = makeTempDir();
  const finds = path.join(out, "finds.json");
  const terms = path.join(out, "terms.txt");
  fs.writeFileSync(terms, "acme\n");
  const root = makeRoot();
  const state = ONE();
  state.issues[0].labels = [{ name: "customer-acme" }];
  state.pulls[0].head = { ref: "feature/1-acme-fix" };
  state.threads = { 2: [thread({ path: "src/acme/a.ts" })] };
  assert.equal(runExport(root, state, { finds, terms }).code, 0);
  assert.ok(!Object.values(snapshot(root)).join("\n").toLowerCase().includes("acme"));
  assert.deepEqual(parseTop(read(root, RAW_ISSUE)).labels, ["customer-[removed: private term]"]);
  assert.deepEqual(JSON.parse(fs.readFileSync(finds, "utf8")).map((find) => find.place).sort(), [`${URL}/issues/1`, `${URL}/pull/2`, `${URL}/pull/2#discussion_r1`]);
  assert.deepEqual(check(root, { terms: ["acme"] }), []);

  // A private word in a release tag: the tag names the release, its file and its URL, so it
  // cannot be replaced. The export stops and writes nothing; the message does not hold the tag.
  const third = makeRoot();
  const refused = runExport(third, { ...ONE(), releases: [release("v1.0-acme")] }, { finds, terms });
  assert.equal(refused.code, 2);
  assert.match(refused.log, /a release tag holds sensitive text: .*the release that was created at 2026-11-03T13:00:00Z/);
  assert.ok(!refused.log.toLowerCase().includes("acme"));
  assert.ok(!refused.calls.some((call) => call.toLowerCase().includes("acme"))); // the tag is not looked up
  // A secret in a kept copy wins over the refused tag, also over the old copy of that release.
  const fourth = makeRoot();
  assert.equal(runExport(fourth, { ...ONE(), releases: [release("v1.0", { id: 51 })] }).code, 0);
  const copy = "docs/history/github/2026/10/issue-009.md";
  fs.mkdirSync(path.dirname(path.join(fourth, copy)), { recursive: true });
  fs.writeFileSync(path.join(fourth, copy), `---\nkind: "issue"\nnumber: 9\nurl: "${URL}/issues/9"\n---\nToken ${TOKEN}\n`);
  const before = snapshot(fourth);
  const both = runExport(fourth, { ...ONE(), releases: [release("v1.0-acme", { id: 51 })] }, { finds: path.join(makeTempDir(), "finds.json"), terms });
  assert.equal(both.code, 4, both.log);
  assert.ok(!both.log.includes(TOKEN) && !both.log.toLowerCase().includes("acme"));
  assert.deepEqual(snapshot(fourth), before);
  // A release that went back to draft is no refused tag: its copy is kept as before.
  const draftRoot = makeRoot();
  assert.equal(runExport(draftRoot, { ...ONE(), releases: [release("v1.0", { id: 51 })] }).code, 0);
  assert.equal(runExport(draftRoot, { ...ONE(), releases: [release("v1.0", { id: 51, draft: true, published_at: null })] }).code, 0);
  const draftCopy = Object.keys(snapshot(draftRoot)).find((file) => /\/github\/.*release-/.test(file));
  assert.match(read(draftRoot, draftCopy), /^gone: true$/m);
  // A draft whose kept copy has a tag with a word on the list is named as a draft, not as gone.
  const draftTag = makeRoot();
  assert.equal(runExport(draftTag, { ...ONE(), releases: [release("v1.0-acme", { id: 53 })] }).code, 0);
  const draftStop = runExport(draftTag, { ...ONE(), releases: [release("v1.0-acme", { id: 53, draft: true, published_at: null })] }, { finds: path.join(makeTempDir(), "finds.json"), terms });
  assert.equal(draftStop.code, 2, draftStop.log);
  assert.ok(draftStop.log.includes("the kept copy of release 53, which is a draft on GitHub"), draftStop.log);
  // The same for an old copy with no id: it is matched by its tag.
  const draftCopy2 = Object.keys(snapshot(draftTag)).find((file) => /\/github\/.*release-/.test(file));
  fs.writeFileSync(path.join(draftTag, draftCopy2), read(draftTag, draftCopy2).replace(/^id: .*\n/m, ""));
  const draftNoId = runExport(draftTag, { ...ONE(), releases: [release("v1.0-acme", { id: 53, draft: true, published_at: null })] }, { finds: path.join(makeTempDir(), "finds.json"), terms });
  assert.equal(draftNoId.code, 2, draftNoId.log);
  assert.ok(draftNoId.log.includes("the kept copy of release (no number), which is a draft on GitHub"), draftNoId.log);
  // An old copy with no id of a release whose tag is refused is matched by its tag.
  const noIdRoot = makeRoot();
  assert.equal(runExport(noIdRoot, { ...ONE(), releases: [release("v1.0-acme", { id: 52 })] }).code, 0);
  const oldCopy = Object.keys(snapshot(noIdRoot)).find((file) => /\/github\/.*release-/.test(file));
  fs.writeFileSync(path.join(noIdRoot, oldCopy), read(noIdRoot, oldCopy).replace(/^id: .*\n/m, ""));
  const noId = runExport(noIdRoot, { ...ONE(), releases: [release("v1.0-acme", { id: 52 })] }, { finds: path.join(makeTempDir(), "finds.json"), terms });
  assert.equal(noId.code, 2, noId.log);
  assert.ok(!noId.log.includes("which GitHub no longer has"), noId.log);
  // A tag with a character that has a meaning in a URL is encoded in the lookup, and a
  // release with no tag does not stop the export with a crash.
  const odd = runExport(makeRoot(), { ...ONE(), releases: [release("v1#rc", { id: 41 }), release("v2", { id: 42, tag_name: null })] });
  assert.ok(odd.calls.some((call) => call.endsWith("git/ref/tags/v1%23rc")));
  assert.equal(odd.code, 2);
  // With a public secret in the same export, the secret wins over the release with no tag.
  const tagless = { ...ONE(), releases: [release("v2", { id: 42, tag_name: null })] };
  tagless.issues[0].body = `The token was ${TOKEN}.`;
  assert.equal(runExport(makeRoot(), tagless, { finds: path.join(makeTempDir(), "finds.json") }).code, 4);
  assert.match(odd.log, /release 42 has no tag/);
  assert.ok(!fs.readFileSync(finds, "utf8").toLowerCase().includes("acme")); // the place does not hold the tag
  assert.deepEqual(tree(third), []);
  // A release that targets a branch whose name holds the word: that value is replaced.
  assert.equal(runExport(third, { ...ONE(), releases: [release("v1.1", { target_commitish: "feature/acme-work", draft: true })] }, { finds, terms }).code, 0);
  assert.ok(!Object.values(snapshot(third)).join("\n").toLowerCase().includes("acme"));

  // Two tags that differ only in the case of letters are one file on Windows.
  const fifth = makeRoot();
  assert.equal(runExport(fifth, { ...ONE(), releases: [release("v1.0-RC1"), release("v1.0-rc1")] }).code, 2);
  assert.deepEqual(tree(fifth), []);

  // A Windows home path in a label: found before it is written as JSON with doubled backslashes.
  const sixth = makeRoot();
  const home = ["C:", "Users", "janedoe", "x"].join("\\");
  const labelled = ONE();
  labelled.issues[0].labels = [{ name: home }];
  assert.equal(runExport(sixth, labelled, { finds, terms }).code, 0);
  assert.ok(!Object.values(snapshot(sixth)).join("\n").includes("janedoe"));

  const second = makeRoot();
  state.issues[0].labels = [{ name: TOKEN }];
  assert.equal(runExport(second, state, { finds, terms }).code, 4);
  assert.deepEqual(tree(second), []);
});

test("a second merged PR of one ticket gets its own entry under its own number and title", () => {
  const root = makeRoot();
  const state = ONE();
  state.pulls.push(pull(6, { ticket: 1, title: "[#1] Fix the first change", merged_at: "2026-11-05T10:00:00Z", merge_commit_sha: SHA("c") }));
  assert.equal(runExport(root, state).code, 0);
  assert.match(read(root, ENTRY), /^# #1 Issue 1\n/);
  const second = read(root, "docs/history/2026/11/pr-006.md");
  assert.match(second, /^# PR #6 \\\[#1\\\] Fix the first change\n/);
  assert.match(second, /- Issue: \[#1\]\(/);
  assert.deepEqual(check(root), []);

  // The same ticket number written with a zero in front is still the same ticket.
  const padded = makeRoot();
  const twice = ONE();
  twice.pulls.push(pull(6, { ticket: 1, title: "[#01] Fix the first change", merged_at: "2026-11-05T10:00:00Z", merge_commit_sha: SHA("c") }));
  assert.equal(runExport(padded, twice).code, 0);
  assert.match(read(padded, ENTRY), /- PR: \[#2\]/);
  assert.ok(exists(padded, "docs/history/2026/11/pr-006.md"));
  assert.deepEqual(check(padded), []);
});

test("--export-base finds a history file that was deleted, unless its item moved", () => {
  const root = makeRoot();
  assert.equal(runExport(root, ONE()).code, 0);
  const before = read(root, RAW_ISSUE);
  const run = (changed) => check(root, { exportBase: "branch-start", changedPaths: () => changed, gitShow: (ref, file) => (file === RAW_ISSUE ? before : null) });
  const message = `${RAW_ISSUE}: deleted, but an export deletes only the old path of an item that moved, or the copy of an export PR`;
  fs.rmSync(path.join(root, RAW_ISSUE));
  assert.ok(run([RAW_ISSUE]).includes(message));
  // The same item at another path: the old path may go.
  const moved = "docs/history/github/2026/10/issue-001.md";
  fs.mkdirSync(path.dirname(path.join(root, moved)), { recursive: true });
  fs.writeFileSync(path.join(root, moved), before);
  assert.ok(!run([RAW_ISSUE, moved]).includes(message));
});

test("a write that stops half-way leaves the old entry whole, and a second run completes the work", () => {
  const root = makeRoot();
  const state = ONE();
  state.pulls[0].body = "## Problem\n\nP.";
  assert.equal(runExport(root, state).code, 0);
  const withFact = setField(read(root, ENTRY), "Left open", "A fact that no export can make again.");
  fs.writeFileSync(path.join(root, ENTRY), withFact);

  // The header changes (a release), so the entry is written again; that write is cut short.
  const next = { ...state, versions: { [SHA("a")]: "0.2.0" } };
  const cut = (file, text) => {
    fs.writeFileSync(file, text.slice(0, 20));
    throw new Error("disk full");
  };
  const result = runExport(root, next, {
    full: true, // a merge commit keeps its version, so only a full read sees another one
    write: (full, text) => defaultWrite(full, text, full.includes("ticket-001.md") ? cut : fs.writeFileSync)
  });
  assert.equal(result.code, 2);
  assert.equal(read(root, ENTRY), withFact);
  assert.ok(!tree(root).some((file) => /.(partial|pending)$/.test(file)));

  assert.equal(runExport(root, next, { full: true }).code, 0);
  assert.equal(parseEntry(read(root, ENTRY)).fields["Left open"], "A fact that no export can make again.");
  assert.match(read(root, ENTRY), /- State: merged with version 0\.2\.0, not released/);
  assert.deepEqual(check(root), []);
});

test("a long token is found as a secret before long encoded text is left out", () => {
  const root = makeRoot();
  const state = ONE();
  const jwt = ["ey", "JhbGciOiJIUzI1NiJ9", ".ey", "Jz".repeat(600), ".abcdefghijklmnop"].join("");
  state.issues[0].body = `The token: ${jwt}`;
  const result = runExport(root, state, { finds: path.join(makeTempDir(), "finds.json") });
  assert.equal(result.code, 4);
  assert.deepEqual(tree(root), []);
});

test("an entry moves with its hand-written text when the title of its PR is edited after the merge", () => {
  const root = makeRoot();
  const state = ONE();
  state.pulls[0].body = "## Problem\n\nP.";
  assert.equal(runExport(root, state).code, 0);
  const base = setField(read(root, ENTRY), "Left open", "A fact with its source.");
  fs.writeFileSync(path.join(root, ENTRY), base);

  state.pulls[0].title = "Change 1, with no ticket number";
  const moved = "docs/history/2026/11/pr-002.md";
  const result = runExport(root, { ...state, base: { [ENTRY]: base }, changed: [ENTRY, moved] }, { exportBase: "origin/main" });
  assert.equal(result.code, 0, result.log);
  assert.ok(!exists(root, ENTRY));
  assert.equal(parseEntry(read(root, moved)).fields["Left open"], "A fact with its source.");
  assert.match(read(root, moved), /^# PR #2 Change 1, with no ticket number\n/);
  assert.deepEqual(check(root), []);
});

test("a move to a free path that stops at the rename is finished by the next run, and the old path goes", () => {
  const root = makeRoot();
  const state = ONE();
  assert.equal(runExport(root, state).code, 0);
  fs.writeFileSync(path.join(root, ENTRY), setField(read(root, ENTRY), "Left open", "A fact of PR 2."));
  state.pulls[0].title = "[#7] Change for another ticket";
  const target = "docs/history/2026/11/ticket-007.md";
  const stopped = runExport(root, state, {
    rename: (from, to) => {
      if (to.endsWith("ticket-007.md")) {
        throw new Error("the file is locked");
      }
      fs.renameSync(from, to);
    }
  });
  assert.equal(stopped.code, 2);
  assert.ok(exists(root, ENTRY) && exists(root, `${target}.pending`));
  assert.equal(runExport(root, state).code, 0);
  assert.equal(parseEntry(read(root, target)).fields["Left open"], "A fact of PR 2.");
  assert.ok(!exists(root, ENTRY));
  assert.deepEqual(check(root), []);
});

test("in a kept copy, a word in a heading is listed once, from the body, and a secret in any value of the block is found", () => {
  const out = makeTempDir();
  const terms = path.join(out, "terms.txt");
  const finds = path.join(out, "finds.json");
  const root = makeRoot();
  const state = { issues: [issue(1), issue(5, { body: "## About Acme\n\nText." })], pulls: [pull(2)] };
  assert.equal(runExport(root, state).code, 0);
  const kept = "docs/history/github/2026/11/issue-005.md";
  fs.writeFileSync(terms, "acme\n");
  assert.equal(runExport(root, { ...state, issues: [issue(1)] }, { finds, terms }).code, 0);
  const text = read(root, kept);
  const blockEnd = text.split("\n").indexOf("---", 1) + 1;
  const listed = JSON.parse(fs.readFileSync(finds, "utf8")).filter((find) => find.place === `${URL}/issues/5`);
  assert.ok(listed.length > 0 && listed.every((find) => find.line > blockEnd), JSON.stringify(listed));
  const top = parseTop(text);
  assert.deepEqual(top.headings, ["About [removed: private term]"]);

  // A key that a person added to the block holds a token: it is public in the history of `main`.
  fs.writeFileSync(path.join(root, kept), text.replace(/^kind: /m, `note: "${TOKEN}"\nkind: `));
  const result = runExport(root, { ...state, issues: [issue(1)] }, { finds, terms });
  assert.equal(result.code, 4, result.log);
  assert.ok(!result.log.includes(TOKEN));

  // A hand-added line is checked with its key name, as `check` reads it.
  fs.writeFileSync(path.join(root, kept), text.replace(/^kind: /m, `${["pass", "word"].join("")}: "hunter2hunter2xx"\nkind: `));
  const namedBefore = snapshot(root);
  const named = runExport(root, { ...state, issues: [issue(1)] }, { finds, terms });
  assert.equal(named.code, 4, named.log);
  assert.deepEqual(snapshot(root), namedBefore);

  // A hand-added line with only a private word (here in its key) stops the export too: the
  // line is named by its number, never by its text, and no file is written.
  fs.writeFileSync(terms, "acme\njanedoe\n");
  // A key given twice names both of its lines, as either one can be the one a person added.
  for (const [added, lines] of [['janedoe_note: "x"', "2"], ['title: "Second title"', "2, 5"]]) {
    fs.writeFileSync(path.join(root, kept), text.replace(/^kind: /m, `${added}\nkind: `));
    const handBefore = snapshot(root);
    const hand = runExport(root, { ...state, issues: [issue(1)] }, { finds, terms });
    assert.equal(hand.code, 2, hand.log);
    assert.ok(hand.log.includes(`issue-005.md: line ${lines} of the top block was not written by this script`), hand.log);
    assert.ok(!hand.log.includes("janedoe"));
    assert.deepEqual(snapshot(root), handBefore);
  }
  fs.writeFileSync(terms, "acme\n");

  // Also inside an object value, and no file is written.
  fs.writeFileSync(path.join(root, kept), text.replace(/^kind: /m, `note: {"inner": ["${TOKEN}"]}\nkind: `));
  const before = snapshot(root);
  const nested = runExport(root, { ...state, issues: [issue(1)] }, { finds, terms });
  assert.equal(nested.code, 4, nested.log);
  assert.deepEqual(snapshot(root), before);
});

test("a private word that is added to the list later is also replaced in a kept copy", () => {
  const out = makeTempDir();
  const terms = path.join(out, "terms.txt");
  const finds = path.join(out, "finds.json");
  const root = makeRoot();
  const state = { issues: [issue(1), issue(5, { body: "About Acme." })], pulls: [pull(2)] };
  assert.equal(runExport(root, state).code, 0);
  const kept = "docs/history/github/2026/11/issue-005.md";
  const before = read(root, kept);

  // Issue 5 is gone from GitHub, and the word is now on the list. The export runs two times,
  // as the export PR steps do: first plain, then with the proof against the base.
  fs.writeFileSync(terms, "acme\n");
  const next = { ...state, issues: [issue(1)], base: { [kept]: before, [ENTRY]: read(root, ENTRY) }, changed: [kept] };
  assert.equal(runExport(root, next, { finds, terms }).code, 0);
  // The find in the kept copy is listed, with its GitHub source as its place.
  assert.deepEqual(
    JSON.parse(fs.readFileSync(finds, "utf8")).map((find) => [find.kind, find.place]),
    [["private term", `${URL}/issues/5`]]
  );
  const result = runExport(root, next, { finds, terms, exportBase: "origin/main" });
  assert.equal(result.code, 0, result.log);
  assert.match(read(root, kept), /About \[removed: private term\]\./);
  assert.equal(parseTop(read(root, kept)).gone, true);
  assert.ok(!Object.values(snapshot(root)).join("\n").toLowerCase().includes("acme"));
  assert.deepEqual(check(root, { terms: ["acme"] }), []);

  // A listed word that is also a key name of the top block: the block stays whole, and the
  // word goes only from the text.
  fs.writeFileSync(terms, "number\nstate\n");
  assert.equal(runExport(root, { ...next, issues: [issue(1, { body: "## Problem\n\nText." })], pulls: [pull(2, { body: "No number here." })] }, { finds, terms }).code, 0);
  const top = parseTop(read(root, kept));
  assert.deepEqual([top.kind, top.number, top.state, top.gone], ["issue", 5, "closed", true]);
  assert.deepEqual(check(root), []);
  assert.deepEqual(check(root, { terms: ["number"] }), []); // a key name is no find

  // A listed word that equals a number or a flag of the top block is no find either, but a
  // secret that a pattern finds by its name is still found in a block between two `---` lines.
  const inCopies = (words) => check(root, { terms: words }).filter((problem) => problem.includes("/github/") && !problem.includes("README"));
  assert.deepEqual(inCopies(["true"]), []); // `gone: true` is a flag
  assert.ok(inCopies(["closed"]).some((problem) => problem.startsWith(`${kept}:`))); // `state: "closed"` is text
  fs.mkdirSync(path.join(root, "docs/decisions"), { recursive: true });
  fs.writeFileSync(path.join(root, "docs/decisions/0001-x.md"), ["---", ["pass", "word: Hunter2abc123xyz"].join(""), "---", "# 0001. X", ""].join("\n"));
  assert.ok(check(root).includes("docs/decisions/0001-x.md:2: password or key value"));
  // A block that a person wrote is scanned as one text: a key name, a number, and a value on
  // the next line can all hold a find.
  fs.writeFileSync(
    path.join(root, "docs/decisions/0001-x.md"),
    ["---", "acme: true", "customer: 12345", ["api_", "key:"].join(""), ["  sk_live_", "abc123def456"].join(""), "---", "# 0001. X", ""].join("\n")
  );
  assert.deepEqual(
    check(root, { terms: ["acme", "12345"] }).filter((problem) => problem.startsWith("docs/decisions/0001-x.md")),
    ["docs/decisions/0001-x.md:2: private term", "docs/decisions/0001-x.md:3: private term", "docs/decisions/0001-x.md:4: password or key value"]
  );
  fs.rmSync(path.join(root, "docs/decisions/0001-x.md"));
  build(root);
  // A block that this script wrote is read as the export wrote it: each value decoded and on
  // its own, with one find for one place.
  const home = ["C:", "Users", "janedoe", "notes.txt"].join("\\");
  const own = "docs/history/github/2026/11/issue-077.md";
  fs.writeFileSync(
    path.join(root, own),
    renderTop({ kind: "issue", number: 77, title: `a\nb see ${home}`, labels: ["good first", "issue"], author: "acme", headings: [], state: "open", created_at: "2026-11-01T00:00:00Z", closed_at: null, url: "https://example.org/x" }) + "\nText with Acme.\n"
  );
  // The listed `77` is not found in the number of the block. The path of the problem is
  // cleaned as any text, so it holds `77` no more.
  const shown = "docs/history/github/2026/11/issue-0[removed: private term].md";
  assert.deepEqual(
    check(root, { terms: ["acme", "first issue", "kind", "77"] }).filter((problem) => problem.startsWith(`${shown}:`)),
    [`${shown}:4: home folder path`, `${shown}:6: private term`, `${shown}:14: private term`]
  );
  fs.rmSync(path.join(root, own));
  build(root);

  // A kept copy that was cut right after its top block, with no line break: one top block stays.
  const cut = read(root, kept).split("\n---\n")[0] + "\n---";
  fs.writeFileSync(path.join(root, kept), cut);
  assert.equal(runExport(root, next, { finds, terms }).code, 0);
  assert.equal(read(root, kept).match(/^kind: /gm).length, 1);
  assert.equal(parseTop(read(root, kept)).number, 5);
  assert.equal(runExport(root, next, { finds }).code, 0); // and a run with no list still works
});

test("a release tag that changes only in letter case leaves one copy, and a kept release with a listed word in its tag stops the export", () => {
  const root = makeRoot();
  const state = { ...ONE(), releases: [release("v1.0-RC1", { id: 7 })] };
  assert.equal(runExport(root, state).code, 0);
  assert.equal(runExport(root, { ...state, releases: [release("v1.0-rc1", { id: 7 })] }).code, 0);
  // One file on every kind of disk: the new copy, under one spelling.
  const copies = tree(root).filter((file) => /release-v1\.0-rc1\.md$/i.test(file));
  assert.equal(copies.length, 1);
  assert.equal(parseTop(read(root, copies[0])).tag, "v1.0-rc1");
  assert.deepEqual(check(root), []);

  // A release is deleted on GitHub, and another tag that gives the same file name comes: the
  // kept copy is not replaced.
  const clash = makeRoot();
  assert.equal(runExport(clash, { ...ONE(), releases: [release("v1/rc1", { id: 1, body: "The old notes." })] }).code, 0);
  const copy = "docs/history/github/2026/11/release-v1-rc1.md";
  const oldCopy = read(clash, copy);
  const clashed = runExport(clash, { ...ONE(), releases: [release("v1-rc1", { id: 2 })] });
  assert.equal(clashed.code, 2);
  assert.match(clashed.log, /release-v1-rc1\.md holds the copy of another release with the same file name/);
  assert.equal(read(clash, copy), oldCopy);
  // A kept copy whose top block cannot be read is not replaced either, with no secret in it.
  const damaged = oldCopy.replace(/^tag: .*$/m, "not a field");
  fs.writeFileSync(path.join(clash, copy), damaged);
  const damagedRun = runExport(clash, { ...ONE(), releases: [release("v1-rc1", { id: 2 })] });
  assert.equal(damagedRun.code, 2, damagedRun.log);
  assert.match(damagedRun.log, /release-v1-rc1\.md: its top block cannot be read/);
  assert.equal(read(clash, copy), damaged);
  fs.writeFileSync(path.join(clash, copy), oldCopy);
  // A secret in that kept copy is found before the clash stops the export: exit 4 wins.
  fs.writeFileSync(path.join(clash, copy), `${oldCopy}Token ${TOKEN}\n`);
  const clashFinds = path.join(makeTempDir(), "finds.json");
  assert.equal(runExport(clash, { ...ONE(), releases: [release("v1-rc1", { id: 2 })] }, { finds: clashFinds }).code, 4);
  assert.deepEqual(JSON.parse(fs.readFileSync(clashFinds, "utf8")).map((find) => [find.kind, find.place]), [["GitHub token", `${URL}/releases (the release with GitHub's number 1)`]]);
  // The same for a copy on disk with a broken top block, which the export would write again.
  fs.writeFileSync(path.join(clash, copy), `---\nkind: "release"\nno value\n---\nToken ${TOKEN}\n`);
  assert.equal(runExport(clash, { ...ONE(), releases: [release("v1-rc1", { id: 2 })] }, { finds: clashFinds }).code, 4);
  assert.ok(read(clash, copy).includes(TOKEN)); // no file was written
  fs.writeFileSync(path.join(clash, copy), oldCopy);
  // The same release under a renamed tag (the same number): its copy is updated.
  assert.equal(runExport(clash, { ...ONE(), releases: [release("v1-rc1", { id: 1, body: "The old notes." })] }).code, 0);
  assert.equal(parseTop(read(clash, copy)).tag, "v1-rc1");
  // Another release whose tag differs only in letter case from a kept copy: it stops too.
  const cased = makeRoot();
  assert.equal(runExport(cased, { ...ONE(), releases: [release("V1", { id: 3 })] }).code, 0);
  assert.equal(runExport(cased, { ...ONE(), releases: [release("v1", { id: 4 })] }).code, 2);
  assert.equal(parseTop(read(cased, "docs/history/github/2026/11/release-v1.md")).tag, "V1");
  // A kept copy with a capital letter in its file name stops the export before any write, and
  // check reports the name.
  const upper = makeRoot();
  assert.equal(runExport(upper, { ...ONE(), releases: [release("v1", { id: 10 })] }).code, 0);
  const lowerName = "docs/history/github/2026/11/release-v1.md";
  const upperName = "docs/history/github/2026/11/release-V1.md";
  const copyText = read(upper, lowerName);
  fs.rmSync(path.join(upper, lowerName));
  fs.writeFileSync(path.join(upper, upperName), copyText);
  const beforeUpper = snapshot(upper);
  const upperRun = runExport(upper, { ...ONE(), releases: [release("v1", { id: 10 })] });
  assert.equal(upperRun.code, 2);
  assert.ok(upperRun.log.includes(`${upperName}: a file name with a capital letter`), upperRun.log);
  // With a broken top block too, one run names both faults.
  fs.writeFileSync(path.join(upper, upperName), copyText.replace(/^---\n/, "---\nno value\n"));
  const bothRun = runExport(upper, { ...ONE(), releases: [release("v1", { id: 10 })] });
  assert.equal(bothRun.code, 2);
  assert.ok(bothRun.log.includes(`${upperName}: a file name with a capital letter`) && bothRun.log.includes(`${upperName}: line `), bothRun.log);
  fs.writeFileSync(path.join(upper, upperName), copyText);
  assert.deepEqual(snapshot(upper), beforeUpper);
  assert.ok(check(upper).includes(`${upperName}: a file name that the history folder does not use`));
  // The build names it too.
  assert.throws(() => build(upper), /release-V1\.md: the top block names another item than the file name/);
  assert.deepEqual(snapshot(upper), beforeUpper);
  // The same for a capital letter in the kind part of the name.
  const prefixName = "docs/history/github/2026/11/Release-v1.md";
  fs.rmSync(path.join(upper, upperName));
  fs.writeFileSync(path.join(upper, prefixName), copyText);
  const beforePrefix = snapshot(upper);
  const prefixRun = runExport(upper, { ...ONE(), releases: [release("v1", { id: 10 })] });
  assert.equal(prefixRun.code, 2);
  assert.ok(prefixRun.log.includes(`${prefixName}: a file name with a capital letter`), prefixRun.log);
  assert.ok(!/another kind|another item/.test(prefixRun.log), prefixRun.log);
  assert.deepEqual(snapshot(upper), beforePrefix);

  // A public secret and two releases with one file name in the same export: the secret wins.
  const both = makeRoot();
  const withSecret = { ...ONE(), releases: [release("v1/rc1", { id: 5 }), release("v1-rc1", { id: 6 })] };
  withSecret.issues[0].body = `The token was ${TOKEN}.`;
  const bothFinds = path.join(makeTempDir(), "finds.json");
  assert.equal(runExport(both, withSecret, { finds: bothFinds }).code, 4);
  assert.equal(JSON.parse(fs.readFileSync(bothFinds, "utf8"))[0].kind, "GitHub token");
  assert.deepEqual(tree(both), []);

  // A secret in the notes of a release whose tag is refused, and in a release that comes
  // after two releases with one file name: found in both cases.
  const termsFile = path.join(makeTempDir(), "terms.txt");
  fs.writeFileSync(termsFile, "acme\n");
  for (const releases of [
    [release("v1.0-acme", { id: 8, body: `Token ${TOKEN}` })],
    [release("v1/rc1", { id: 5 }), release("v1-rc1", { id: 6 }), release("v2", { id: 9, body: `Token ${TOKEN}` })]
  ]) {
    const hidden = makeRoot();
    const hiddenFinds = path.join(makeTempDir(), "finds.json");
    assert.equal(runExport(hidden, { ...ONE(), releases }, { finds: hiddenFinds, terms: termsFile }).code, 4);
    assert.ok(JSON.parse(fs.readFileSync(hiddenFinds, "utf8")).some((find) => find.kind === "GitHub token"));
  }

  // A tag that is a token: it is not looked up, no message holds it, and the export ends with exit 4.
  const tokenTag = makeRoot();
  const tagFinds = path.join(makeTempDir(), "finds.json");
  const asTag = runExport(
    tokenTag,
    { ...ONE(), releases: [release(TOKEN, { id: 31 })], fail: (tool, args) => tool === "gh" && args.at(-1).includes("git/ref/tags") },
    { finds: tagFinds }
  );
  assert.equal(asTag.code, 4);
  assert.ok(!asTag.calls.some((call) => call.includes(TOKEN)));
  assert.ok(!asTag.log.includes(TOKEN) && !fs.readFileSync(tagFinds, "utf8").includes(TOKEN));
  // A failed lookup of a plain tag names the release by its number, and its error text is cleaned.
  const failing = fakes({ ...ONE(), releases: [release("v9", { id: 32 })] });
  const lines = [];
  const code = exportHistory({
    root: tokenTag,
    git: failing.git,
    gh: (args) => {
      if (args.at(-1).includes("git/ref/tags")) {
        throw Object.assign(new Error("failed"), { stderr: `gh: HTTP 500 for a request with ${TOKEN}` });
      }
      return failing.gh(args);
    },
    log: (line) => lines.push(line)
  });
  assert.equal(code, 2);
  assert.match(lines.join("\n"), /gh failed \(the tag of release 32\): gh: HTTP 500 for a request with \[removed: GitHub token\]/);

  // A tag rename that changes the file name: the copy moves, by GitHub's number of the release.
  const renamed = makeRoot();
  assert.equal(runExport(renamed, { ...ONE(), releases: [release("v1.0-rc1", { id: 11 })] }).code, 0);
  assert.equal(runExport(renamed, { ...ONE(), releases: [release("v1.0.0", { id: 11 })] }).code, 0);
  assert.deepEqual(tree(renamed).filter((file) => /\/release-/.test(file)), ["docs/history/github/2026/11/release-v1.0.0.md"]);
  // The proof for an export PR: a release copy of the base that another release replaced at
  // the same path is reported.
  const replaced = makeRoot();
  assert.equal(runExport(replaced, { ...ONE(), releases: [release("v1", { id: 51 })] }).code, 0);
  const copyOf51 = read(replaced, "docs/history/github/2026/11/release-v1.md");
  fs.rmSync(path.join(replaced, "docs/history/github/2026/11/release-v1.md"));
  assert.equal(runExport(replaced, { ...ONE(), releases: [release("v1", { id: 52 })] }).code, 0);
  const proof = check(replaced, {
    exportBase: "branch-start",
    changedPaths: () => ["docs/history/github/2026/11/release-v1.md"],
    gitShow: (ref, file) => (file.endsWith("release-v1.md") ? copyOf51 : null)
  });
  assert.ok(proof.includes("docs/history/github/2026/11/release-v1.md: the copy of the item in branch-start is gone, and its file holds another item"));

  // A tag is renamed and a new release takes its old name; and two releases swap their tags.
  const reused = makeRoot();
  assert.equal(runExport(reused, { ...ONE(), releases: [release("v1", { id: 21, body: "Notes of 21." })] }).code, 0);
  assert.equal(runExport(reused, { ...ONE(), releases: [release("v1-old", { id: 21, body: "Notes of 21." }), release("v1", { id: 22, body: "Notes of 22." })] }).code, 0);
  assert.match(read(reused, "docs/history/github/2026/11/release-v1-old.md"), /Notes of 21\./);
  assert.match(read(reused, "docs/history/github/2026/11/release-v1.md"), /Notes of 22\./);
  assert.equal(runExport(reused, { ...ONE(), releases: [release("v1", { id: 21, body: "Notes of 21." }), release("v1-old", { id: 22, body: "Notes of 22." })] }).code, 0);
  assert.match(read(reused, "docs/history/github/2026/11/release-v1.md"), /Notes of 21\./);
  assert.match(read(reused, "docs/history/github/2026/11/release-v1-old.md"), /Notes of 22\./);
  assert.deepEqual(check(reused), []);

  // A release is deleted, and another release with the same tag comes in a later month: the
  // kept copy stays.
  assert.equal(runExport(renamed, { ...ONE(), releases: [release("v1.0.0", { id: 12, created_at: "2026-12-05T10:00:00Z" })] }).code, 0);
  assert.equal(parseTop(read(renamed, "docs/history/github/2026/11/release-v1.0.0.md")).gone, true);
  assert.ok(exists(renamed, "docs/history/github/2026/12/release-v1.0.0.md"));
  assert.deepEqual(check(renamed), []);

  // A marker that names a path outside the history folder deletes nothing there.
  fs.writeFileSync(path.join(cased, "outside.txt"), "keep");
  fs.writeFileSync(path.join(cased, "docs/history/.all-pending-files-are-complete"), JSON.stringify(["docs/history/..\\..\\outside.txt", "docs/history/../../outside.txt"]));
  assert.equal(runExport(cased, { ...ONE(), releases: [release("V1", { id: 3 })] }).code, 0);
  assert.ok(exists(cased, "outside.txt"));
  fs.rmSync(path.join(cased, "outside.txt"));

  // The release is deleted on GitHub, and its tag holds a word that is on the list now.
  const out = makeTempDir();
  const terms = path.join(out, "terms.txt");
  fs.writeFileSync(terms, "acme\n");
  const other = makeRoot();
  assert.equal(runExport(other, { ...ONE(), releases: [release("v1.0-acme")] }).code, 0);
  const before = snapshot(other);
  const result = runExport(other, ONE(), { terms, finds: path.join(out, "finds.json") });
  assert.equal(result.code, 2);
  // The release is named by its number, not by its path, which holds the tag.
  const keptRelease = "docs/history/github/2026/11/release-v1.0-acme.md";
  assert.ok(result.log.includes("a release tag holds sensitive text: the kept copy of release (no number), which GitHub no longer has"));
  assert.ok(!result.log.toLowerCase().includes("acme"));
  assert.deepEqual(snapshot(other), before);

  // A secret in the notes of that kept release is still found: exit 4 wins over the refused
  // tag, and the place of the find is the release on GitHub, by the time it was made.
  const keptText = read(other, keptRelease);
  // The same for a secret that is only in the tag value.
  for (const text of [`${keptText}Token ${TOKEN}\n`, keptText.replace(/^tag: .*$/m, `tag: ${JSON.stringify(TOKEN)}`)]) {
    fs.writeFileSync(path.join(other, keptRelease), text);
    const secretFinds = path.join(makeTempDir(), "finds.json");
    assert.equal(runExport(other, ONE(), { terms, finds: secretFinds }).code, 4);
    const listed = JSON.parse(fs.readFileSync(secretFinds, "utf8"));
    assert.ok(listed.some((find) => find.kind === "GitHub token" && find.place === RELEASE_PLACE));
  }
  // A secret in the time the release was made: that time is not used in the place.
  fs.writeFileSync(path.join(other, keptRelease), keptText.replace(/^created_at: .*$/m, `created_at: ${JSON.stringify(TOKEN)}`));
  const timeFinds = path.join(makeTempDir(), "finds.json");
  assert.equal(runExport(other, ONE(), { terms, finds: timeFinds }).code, 4);
  const timeText = fs.readFileSync(timeFinds, "utf8");
  assert.ok(!timeText.includes(TOKEN) && JSON.parse(timeText).some((find) => find.place === `the kept copy ${CLEANED_RELEASE}`), timeText);
  // A copy with a broken top block: the secret in it is found, and the place and the log name
  // the file by its cleaned path, with no other text of the file.
  fs.writeFileSync(path.join(other, keptRelease), keptText.replace(/^tag: .*$/m, "Acme Corp").concat(`Token ${TOKEN}\n`));
  const brokenFinds = path.join(makeTempDir(), "finds.json");
  const brokenRun = runExport(other, ONE(), { terms, finds: brokenFinds });
  assert.equal(brokenRun.code, 4);
  assert.ok(JSON.parse(fs.readFileSync(brokenFinds, "utf8")).some((find) => find.kind === "GitHub token" && find.place === `the kept copy ${CLEANED_RELEASE}`));
  assert.ok(brokenRun.log.includes(`${CLEANED_RELEASE}: line `));
  assert.ok(!brokenRun.log.includes("Acme Corp") && !brokenRun.log.includes(TOKEN));
});

test("a bracket placeholder is no secret, and two files for one PR at other paths are an error", () => {
  for (const text of ["Server=x;Password=[your-password];", "Pwd=[PASSWORD]", "AccountKey=[key](http://x.example.com)", ["Coo", "kie: sid=[session-id]"].join("")]) {
    assert.deepEqual(findSensitive(text), [], text);
  }
  // A real value that only ends with a bracket, or that stands in brackets itself, is a find.
  for (const parts of [["Account", "Key=abcdEFGH1234abcd==[1]"], ["Coo", "kie: sid=abcd1234==[link](http://x.example.com)"], ["Pw", "d=[S3cretValue]"]]) {
    assert.equal(findSensitive(parts.join("")).length, 1, parts.join(""));
  }
  // A header with several cookies: a short first value does not hide a long one after it, and
  // a placeholder after a short value is still no secret.
  const header = ["Coo", "kie: theme=light; session=abcDEF0123456789"].join("");
  assert.deepEqual(findSensitive(`see ${header} now`).map((find) => [find.kind, find.value]), [["cookie", header]]);
  assert.deepEqual(findSensitive(["Coo", "kie: theme=light; sid=[session-id]"].join("")), []);
  // A placeholder, a removal marker or another secret before a secret: the whole header is
  // the find, so no value of it stays after the replacement.
  for (const first of ["sid=[session-id]", "id=[removed: private term]", "id=[my id]", "a=abcDEF0123456789"]) {
    const several = ["Coo", `kie: ${first}; session=zyxWVU9876543210`].join("");
    const found = findSensitive(`${several} end`);
    assert.deepEqual(found.map((find) => [find.kind, find.value]), [["cookie", several]], first);
    assert.equal(redact(`${several} end`, found), "[removed: cookie] end");
  }
  // A pair with no value, a space before `;` and a value in quotes do not end the header.
  for (const rest of ["theme=light; flag; session=abcDEF0123456789", "theme=light ; session=abcDEF0123456789", 'a=1; session="abc DEF0123456789"']) {
    const odd = ["Coo", `kie: ${rest}`].join("");
    assert.deepEqual(findSensitive(odd).map((find) => [find.kind, find.value]), [["cookie", odd]], rest);
  }
  // The header stays on its line: a `name=value` at the start of the next line is no cookie.
  assert.deepEqual(findSensitive(["Coo", "kie: theme=light;\nTIMEOUT_SECONDS=1234567890 rest"].join("")), []);
  // In a Set-Cookie header the attributes of the cookie are no secret, and a second cookie
  // after a comma is looked at.
  assert.deepEqual(findSensitive(["Set-Coo", "kie: lang=en; Domain=www.example.com; Max-Age=31536000; HttpOnly"].join("")), []);
  assert.equal(findSensitive(["Set-Coo", "kie: lang=en; Path=/, session=abcDEF0123456789; HttpOnly"].join("")).length, 1);
  // Two headers joined with no space after the comma, and a second cookie with the name of an
  // attribute, are looked at too.
  for (const rest of ["lang=en; Path=/,session=abcDEF0123456789", "lang=en; Domain=example.com,session=abcDEF0123456789", "a=1; Path=/, Path=abcDEF0123456789"]) {
    assert.equal(findSensitive(["Set-Coo", `kie: ${rest}`].join("")).length, 1, rest);
  }
  // More forms that hold a real value: a comma or a `;` in a value, a date or a name with
  // spaces before the cookie, the value on the next line, a cookie with the name of an
  // attribute, and a value after a removal marker.
  for (const parts of [
    ["Coo", "kie: auth=user,5f4dcc3b5aa765d61d8327deb882cf99"],
    ["Coo", 'kie: session="abc,DEF;0123456"'],
    ["Set-Coo", "kie: lang=en; Expires=Wed, 21 Oct 2026 07:28:00 GMT, session=abcDEF0123456789"],
    ["Coo", "kie: name=John Smith; session=abcDEF0123456789"],
    ["Coo", "kie: \n  session=abcDEF0123456789"],
    ["Coo", "kie:\nsession=abcDEF0123456789"],
    ["Coo", 'kie: "session"="abcDEF0123456789"'],
    // The quotes count, as they did before the header was read as a whole.
    ["Coo", 'kie: sid="abcDEF0"'],
    ["Set-Coo", "kie: Path=abcDEF0123456789secret"],
    ["Coo", "kie: k=[removed: private term]abcDEF0123456789"]
  ]) {
    const line = parts.join("");
    const found = findSensitive(line);
    assert.deepEqual(found.map((find) => find.kind), ["cookie"], line);
    assert.ok(!/abcDEF|5f4dcc|0123456/.test(redact(line, found)), line);
  }

  // A marker file that cannot be read: nothing is deleted on a guess.
  const damaged = makeRoot();
  assert.equal(runExport(damaged, ONE()).code, 0);
  fs.writeFileSync(path.join(damaged, "docs/history/.all-pending-files-are-complete"), "[\"docs/hist");
  const unread = runExport(damaged, ONE());
  assert.equal(unread.code, 2);
  assert.match(unread.log, /cannot read docs\/history\/\.all-pending-files-are-complete/);
  assert.ok(exists(damaged, ENTRY));
  fs.rmSync(path.join(damaged, "docs/history/.all-pending-files-are-complete"));

  // A kept release copy with no tag line gives a clear message.
  assert.equal(runExport(damaged, { ...ONE(), releases: [release("v1.0")] }).code, 0);
  const noTagFile = "docs/history/github/2026/11/release-v1.0.md";
  fs.writeFileSync(path.join(damaged, noTagFile), read(damaged, noTagFile).replace(/^tag: .*\n/m, ""));
  // build and check name it too.
  assert.ok(check(damaged).includes(`${noTagFile}: the top block has no valid \`tag\``), check(damaged).join("\n"));
  const noTag = runExport(damaged, ONE());
  assert.equal(noTag.code, 2);
  assert.match(noTag.log, /release-v1\.0\.md: the top block of a release has no `tag`/);
  // A secret in that copy still gives exit 4, placed by the release, not by the file.
  fs.writeFileSync(path.join(damaged, noTagFile), `${read(damaged, noTagFile)}\n${TOKEN}\n`);
  const noTagFinds = path.join(makeTempDir(), "finds.json");
  const noTagSecret = runExport(damaged, ONE(), { finds: noTagFinds });
  assert.equal(noTagSecret.code, 4, noTagSecret.log);
  assert.deepEqual(
    JSON.parse(fs.readFileSync(noTagFinds, "utf8")).map((find) => find.place),
    [RELEASE_PLACE]
  );
  fs.writeFileSync(path.join(damaged, noTagFile), read(damaged, noTagFile).replace(`\n${TOKEN}\n`, ""));

  const root = makeRoot();
  const state = ONE();
  assert.equal(runExport(root, state).code, 0);
  const copy = "docs/history/2026/11/ticket-044.md";
  fs.writeFileSync(path.join(root, copy), setField(read(root, ENTRY), "Left open", "Another text."));
  state.pulls[0].title = "[#7] Change for another ticket";
  const result = runExport(root, state);
  assert.equal(result.code, 2);
  assert.match(result.log, new RegExp(`${ENTRY} and ${copy}: both are an entry of PR #2; keep one and delete the other`));
  assert.ok(exists(root, ENTRY) && exists(root, copy));

  // A file at the target path that names a PR with no entry in this build is not replaced.
  const other = makeRoot();
  const one = ONE();
  assert.equal(runExport(other, one).code, 0);
  const stray = setField(read(other, ENTRY), "Left open", "Text of a PR that is not merged.").replace("- PR: [#2]", "- PR: [#77]");
  fs.writeFileSync(path.join(other, ENTRY), stray);
  const refused = runExport(other, one);
  assert.equal(refused.code, 2);
  assert.match(refused.log, new RegExp(`${ENTRY}: the entry of PR #77 is in the way of the entry of PR #2`));
  assert.equal(read(other, ENTRY), stray);
});

test("of two PRs that set the same version, the newest run table counts; two entries of one PR with other text stop the build", () => {
  const root = makeRoot();
  const state = {
    issues: [issue(1), issue(3)],
    pulls: [pull(2), pull(4, { merge_commit_sha: SHA("c"), merged_at: "2026-11-06T10:00:00Z" })],
    versions: { [SHA("a")]: "0.3.0", [SHA("c")]: "0.3.0", [`${SHA("c")}^`]: "0.2.9" },
    comments: [
      comment(2, { id: 1, created_at: "2026-11-04T08:00:00Z", body: "Release run v0.3.0\n\n| 1 | fail |" }),
      comment(4, { id: 2, created_at: "2026-11-07T08:00:00Z", body: "Release run v0.3.0\n\n| 1 | pass |" })
    ]
  };
  assert.equal(runExport(root, state).code, 0);
  const runEntry = read(root, "docs/history/2026/11/release-run-v0.3.0.md");
  assert.equal(parseTop(runEntry).pr, 4);
  assert.match(runEntry, /\| 1 \| pass \|/);
  assert.deepEqual(check(root), []);

  // A copy of the entry with the same hand-written text is removed (a move that stopped); a
  // copy with other text stops the build, and both files stay.
  const copy = "docs/history/2026/11/ticket-044.md";
  fs.writeFileSync(path.join(root, copy), read(root, ENTRY));
  build(root);
  assert.ok(!exists(root, copy));
  fs.writeFileSync(path.join(root, copy), setField(read(root, ENTRY), "Left open", "Other text."));
  assert.throws(() => build(root), /ticket-001\.md and .*ticket-044\.md: both are an entry of PR #2 with other text/);
  assert.ok(exists(root, copy) && exists(root, ENTRY));

  // An entry that lost its PR line is refused where it is: with no other file for its PR, and
  // when its PR would move to another path. Its text is never taken for a fresh entry.
  fs.rmSync(path.join(root, copy));
  const whole = read(root, ENTRY);
  fs.writeFileSync(path.join(root, ENTRY), setField(whole, "Left open", "A fact.").replace(/^- PR: .*\n/m, ""));
  const message = new RegExp(`${ENTRY}: an entry with no \`- PR: \\[#n\\]\` line`);
  assert.throws(() => build(root), message);
  const movedState = { ...state, pulls: [pull(2, { title: "Change 1, with no ticket number" }), state.pulls[1]] };
  const refusedMove = runExport(root, movedState);
  assert.equal(refusedMove.code, 2);
  assert.match(refusedMove.log, message);
  assert.ok(!exists(root, "docs/history/2026/11/pr-002.md"));
  assert.match(read(root, ENTRY), /A fact\./);
  fs.writeFileSync(path.join(root, ENTRY), whole);
  assert.equal(runExport(root, state).code, 0);
  fs.writeFileSync(path.join(root, copy), setField(read(root, ENTRY), "Left open", "Other text."));

  // A line inside a top block that is no `key: value` line is scanned with the word list too,
  // and the scan command reads a top block as check does.
  const note = path.join(makeTempDir(), "note.md");
  const home = ["C:", "Users", "janedoe", "x"].join("\\");
  // The file has Windows line ends, as a checkout on Windows can have.
  fs.writeFileSync(note, `---\nkind: "issue"\nAuthor: Acme\ntitle: ${JSON.stringify(`see ${home}`)}\n---\ntext\n`.replace(/\n/g, "\r\n"));
  const words = path.join(makeTempDir(), "terms.txt");
  fs.writeFileSync(words, "acme\nkind\n");
  const scanned = run(process.execPath, [SCRIPT, "scan", "--terms", words, note], { cwd: makeTempDir(), timeout: 30_000 });
  assert.equal(scanned.status, 1);
  assert.deepEqual(scanned.stdout.trim().split(/\r?\n/), [`${note}:3: private term`, `${note}:4: home folder path`]);

  // In a block that this script wrote, a line with another key was added by a person: it is
  // scanned whole, with its key name; a value that is an object is scanned too.
  const added = path.join(makeTempDir(), "added.md");
  fs.writeFileSync(
    added,
    [
      "---",
      'kind: "issue"',
      ["pass", 'word: "Hunter2abc123xyz"'].join(""),
      `title: ${JSON.stringify({ mail: EMAIL })}`,
      // The JSON form doubles each backslash, so the decoded text is scanned too.
      `note: ${JSON.stringify(home)}`,
      // An object under one of this script's keys: the name inside it is part of the find.
      `labels: ${JSON.stringify([{ [["pass", "word"].join("")]: "Hunter2abc123xyz" }])}`,
      "---",
      "text",
      ""
    ].join("\n")
  );
  const addedScan = run(process.execPath, [SCRIPT, "scan", added], { cwd: makeTempDir(), timeout: 30_000 });
  assert.equal(addedScan.status, 1);
  assert.deepEqual(addedScan.stdout.trim().split(/\r?\n/), [
    `${added}:3: password or key value`,
    `${added}:4: email address`,
    `${added}:5: home folder path`,
    `${added}:6: password or key value`
  ]);

  // Each key that the export writes in a top block is one of the script's own keys.
  for (const file of tree(root).filter((name) => read(root, name).startsWith("---\n"))) {
    Object.keys(parseTop(read(root, file))).forEach((key) => assert.ok(OWN_KEYS.has(key), `${file}: ${key}`));
  }

  // A release run entry outside a month folder is an error, not a new folder, and check names
  // the file once.
  const stray = "docs/history/release-run-v9.9.9.md";
  fs.writeFileSync(path.join(root, stray), read(root, "docs/history/2026/11/release-run-v0.3.0.md").replaceAll("0.3.0", "9.9.9"));
  assert.deepEqual(
    check(root).filter((problem) => problem.startsWith(`${stray}:`)),
    [`${stray}: a release run entry that is not in a YYYY/MM folder of docs/history`]
  );
  fs.rmSync(path.join(root, stray));
  // A release run entry with no version, or a number as its version, names no item.
  const versionless = "docs/history/2026/11/release-run-v0.3.0.md";
  const runText = read(root, versionless);
  for (const version of ["", "version: 3\n"]) {
    fs.writeFileSync(path.join(root, versionless), runText.replace(/^version: .*\n/m, version));
    assert.ok(check(root).includes(`${versionless}: the top block names another item than the file name`), version);
  }
  fs.writeFileSync(path.join(root, versionless), runText.replace(/^date: .*\n/m, ""));
  assert.ok(check(root).includes(`${versionless}: the top block has no valid \`date\``), check(root).join("\n"));
  fs.writeFileSync(path.join(root, versionless), runText);

  // A failed git call for the changed paths gives exit 2.
  fs.rmSync(path.join(root, copy));
  const failed = runExport(root, { ...state, fail: (tool, args) => tool === "git" && args[0] === "diff" }, { exportBase: "origin/main" });
  assert.equal(failed.code, 2);
  assert.match(failed.log, /git failed \(the changed paths for --export-base\)/);
});

test("an export that stops at a rename is finished by the build command, old paths too", () => {
  const root = makeRoot();
  const state = ONE();
  state.comments = [comment(2, { id: 1, body: "Release run v0.2.0\n\n| 1 | fail |" })];
  state.versions = { [SHA("a")]: "0.2.0" };
  assert.equal(runExport(root, state).code, 0);
  const oldRun = "docs/history/2026/11/release-run-v0.2.0.md";
  // A second PR, merged in another month, sets the same version again and has a newer table:
  // the run entry of the version moves. The rename of one PR copy fails.
  state.issues.push(issue(3));
  state.pulls.push(pull(4, { merge_commit_sha: SHA("c"), merged_at: "2026-12-02T10:00:00Z" }));
  state.versions = { [SHA("a")]: "0.2.0", [SHA("c")]: "0.2.0", [`${SHA("c")}^`]: "0.1.9" };
  state.comments.push(comment(4, { id: 2, created_at: "2026-12-03T08:00:00Z", body: "Release run v0.2.0\n\n| 1 | pass |" }));
  const stopped = runExport(root, state, {
    rename: (from, to) => {
      if (to.endsWith("pull-004.md")) {
        throw new Error("the file is locked");
      }
      fs.renameSync(from, to);
    }
  });
  assert.equal(stopped.code, 2);
  assert.ok(exists(root, oldRun));
  build(root);
  assert.ok(!exists(root, oldRun));
  assert.match(read(root, "docs/history/2026/12/release-run-v0.2.0.md"), /\| 1 \| pass \|/);
  assert.ok(!tree(root).some((file) => /\.pending$|all-pending/.test(file)));
  assert.deepEqual(check(root), []);

  // A half-written README leftover in docs/decisions is removed too.
  fs.writeFileSync(path.join(root, "docs/decisions/README.md.pending.partial"), "half");
  build(root);
  assert.ok(!exists(root, "docs/decisions/README.md.pending.partial"));

  // Files with such names in a subfolder of docs/decisions are a person's drafts: no build
  // removes them or renames them, also with the marker of a finished set of `.pending` files.
  fs.mkdirSync(path.join(root, "docs/decisions/drafts"), { recursive: true });
  const drafts = {
    "docs/decisions/drafts/README.md": "# Drafts\n",
    "docs/decisions/drafts/README.md.pending": "draft",
    "docs/decisions/drafts/README.md.pending.partial": "draft",
    "docs/decisions/drafts/README.md.partial": "draft"
  };
  for (const [file, text] of Object.entries(drafts)) {
    fs.writeFileSync(path.join(root, file), text);
  }
  build(root);
  fs.writeFileSync(path.join(root, "docs/history/.all-pending-files-are-complete"), "[]");
  build(root);
  for (const [file, text] of Object.entries(drafts)) {
    assert.equal(read(root, file), text, file);
  }
  // A folder with such a name at the top is a person's too: it stays, and a build that has no
  // new README.md to write runs. (One that has stops, with an error that names the folder.)
  fs.mkdirSync(path.join(root, "docs/decisions/README.md.partial"));
  fs.mkdirSync(path.join(root, "docs/decisions/README.md.pending"));
  fs.writeFileSync(path.join(root, "docs/history/.all-pending-files-are-complete"), "[]");
  build(root);
  build(root);
  assert.ok(fs.statSync(path.join(root, "docs/decisions/README.md.partial")).isDirectory());
  assert.ok(fs.statSync(path.join(root, "docs/decisions/README.md.pending")).isDirectory());
});

test("an entry that moves onto the path of another entry keeps its own text, and so does the other", () => {
  const root = makeRoot();
  const state = ONE();
  state.pulls.push(pull(5, { ticket: 1, title: "[#1] Second change", merged_at: "2026-11-05T10:00:00Z", merge_commit_sha: SHA("c") }));
  assert.equal(runExport(root, state).code, 0);
  const second = "docs/history/2026/11/pr-005.md";
  const moved = "docs/history/2026/11/pr-002.md";
  const baseFirst = setField(read(root, ENTRY), "Left open", "A fact of PR 2.");
  const baseSecond = setField(read(root, second), "Left open", "A fact of PR 5.");
  fs.writeFileSync(path.join(root, ENTRY), baseFirst);
  fs.writeFileSync(path.join(root, second), baseSecond);

  // PR #2 loses its ticket number: it moves to pr-002.md, and PR #5 takes ticket-001.md.
  state.pulls[0].title = "Change 1, with no ticket number";
  const result = runExport(
    root,
    { ...state, base: { [ENTRY]: baseFirst, [second]: baseSecond }, changed: [ENTRY, second, moved] },
    { exportBase: "origin/main" }
  );
  assert.equal(result.code, 0, result.log);
  assert.equal(parseEntry(read(root, moved)).fields["Left open"], "A fact of PR 2.");
  assert.equal(parseEntry(read(root, ENTRY)).fields["Left open"], "A fact of PR 5.");
  assert.match(read(root, ENTRY), /- PR: \[#5\]/);
  assert.ok(!exists(root, second));

  // A new PR that takes a path whose file names another PR does not get that PR's text.
  const other = makeRoot();
  const first = ONE();
  assert.equal(runExport(other, first).code, 0);
  fs.writeFileSync(path.join(other, ENTRY), setField(read(other, ENTRY), "Left open", "A fact of PR 2."));
  first.pulls[0].title = "[#7] Change for another ticket";
  first.pulls.push(pull(9, { ticket: 1, merged_at: "2026-11-06T10:00:00Z", merge_commit_sha: SHA("e") }));
  assert.equal(runExport(other, first).code, 0);
  assert.equal(parseEntry(read(other, "docs/history/2026/11/ticket-007.md")).fields["Left open"], "A fact of PR 2.");
  assert.notEqual(parseEntry(read(other, ENTRY)).fields["Left open"], "A fact of PR 2.");

  // The same swap with a write that fails between the two entries: both old files stay whole.
  const swap = makeRoot();
  const pair = ONE();
  pair.pulls.push(pull(5, { ticket: 3, title: "[#3] Second change", merged_at: "2026-11-05T10:00:00Z", merge_commit_sha: SHA("c") }));
  assert.equal(runExport(swap, pair).code, 0);
  const swapped = "docs/history/2026/11/ticket-003.md";
  fs.writeFileSync(path.join(swap, ENTRY), setField(read(swap, ENTRY), "Left open", "A fact of PR 2."));
  fs.writeFileSync(path.join(swap, swapped), setField(read(swap, swapped), "Left open", "A fact of PR 5."));
  const before = snapshot(swap);
  pair.pulls[0].title = "[#3] Change 1, now for ticket 3";
  pair.pulls[1].title = "[#1] Second change, now for ticket 1";
  let entryWrites = 0;
  const stopped = runExport(swap, pair, {
    write: (full, text) => {
      if (/ticket-00[13]\.md/.test(full) && (entryWrites += 1) === 2) {
        throw new Error("disk full");
      }
      defaultWrite(full, text);
    }
  });
  assert.equal(stopped.code, 2);
  assert.equal(read(swap, ENTRY), before[ENTRY]);
  assert.equal(read(swap, swapped), before[swapped]);
  assert.equal(runExport(swap, pair).code, 0);
  assert.equal(parseEntry(read(swap, swapped)).fields["Left open"], "A fact of PR 2.");
  assert.equal(parseEntry(read(swap, ENTRY)).fields["Left open"], "A fact of PR 5.");

  // The swap back, with a rename that fails after the first entry has its new text: the other
  // entry's new text stays beside its target, and the next run finishes the work.
  const swappedState = snapshot(swap);
  pair.pulls[0].title = "[#1] Change 1";
  pair.pulls[1].title = "[#3] Second change";
  let entryRenames = 0;
  const halfway = runExport(swap, pair, {
    rename: (from, to) => {
      if (/ticket-00[13]\.md$/.test(to) && (entryRenames += 1) === 2) {
        throw new Error("the file is locked");
      }
      fs.renameSync(from, to);
    }
  });
  assert.equal(halfway.code, 2);
  assert.match(halfway.log, /Run the command again to finish/);
  assert.ok(tree(swap).some((file) => file.endsWith(".pending")));
  assert.equal(runExport(swap, pair).code, 0);
  assert.equal(parseEntry(read(swap, ENTRY)).fields["Left open"], "A fact of PR 2.");
  assert.equal(parseEntry(read(swap, swapped)).fields["Left open"], "A fact of PR 5.");
  assert.ok(!tree(swap).some((file) => /\.pending$|all-pending/.test(file)));
  assert.deepEqual(check(swap), []);
  // Put the swapped state back for the checks below.
  pair.pulls[0].title = "[#3] Change 1, now for ticket 3";
  pair.pulls[1].title = "[#1] Second change, now for ticket 1";
  assert.equal(runExport(swap, pair).code, 0);
  const texts = (files) => Object.entries(files).map(([name, text]) => [name, untimed(text)]);
  assert.deepEqual(texts(snapshot(swap)), texts(swappedState));

  // A file that is left from a run that was killed is removed by the next run. A person's own
  // draft in docs/decisions is not.
  fs.writeFileSync(path.join(swap, `${ENTRY}.pending`), "half");
  fs.writeFileSync(path.join(swap, `${RAW_ISSUE}.partial`), "---\nkind");
  fs.writeFileSync(path.join(swap, "docs/decisions/0009-draft.md.pending"), "# a draft\n");
  assert.equal(runExport(swap, pair).code, 0);
  assert.deepEqual(tree(swap).filter((file) => /\.(partial|pending)$/.test(file)), ["docs/decisions/0009-draft.md.pending"]);
  fs.rmSync(path.join(swap, "docs/decisions/0009-draft.md.pending"));

  // An entry of the base whose file now holds the entry of another PR is reported.
  const taken = check(swap, {
    exportBase: "branch-start",
    changedPaths: () => [ENTRY],
    gitShow: (ref, file) => (file === ENTRY ? before[ENTRY].replace("- PR: [#2]", "- PR: [#77]") : null)
  });
  assert.ok(taken.includes(`${ENTRY}: the entry of PR #77 is gone, and its file holds another entry`));

  // A file with no PR line at the path that a moving entry needs is not replaced in silence.
  const blocked = makeRoot();
  const one = ONE();
  assert.equal(runExport(blocked, one).code, 0);
  one.pulls[0].title = "Change 1, with no ticket number";
  const target = path.join(blocked, "docs/history/2026/11/pr-002.md");
  fs.writeFileSync(target, read(blocked, ENTRY).replace(/^- PR: .*\n/m, ""));
  const refused = runExport(blocked, one);
  assert.equal(refused.code, 2);
  assert.match(refused.log, /pr-002\.md: an entry with no `- PR: \[#n\]` line/);

  // A broken entry that would move is reported under the path where it is.
  const broken = makeRoot();
  const third = ONE();
  assert.equal(runExport(broken, third).code, 0);
  fs.writeFileSync(path.join(broken, ENTRY), read(broken, ENTRY).replace(FIELDS_MARK, ""));
  third.pulls[0].title = "Change 1, with no ticket number";
  const failed = runExport(broken, third);
  assert.equal(failed.code, 2);
  assert.match(failed.log, new RegExp(`^${ENTRY}: a marker line is missing$`, "m"));
});

test("the build and check commands work from the command line, and an option file that git ignores is allowed", () => {
  const root = makeRoot();
  assert.equal(runExport(root, ONE()).code, 0);
  initGitRepo(root);
  fs.writeFileSync(path.join(root, ".gitignore"), "local/\n");
  fs.mkdirSync(path.join(root, "local"));
  fs.writeFileSync(path.join(root, "local", "terms.txt"), "Issue 1\n");
  fs.writeFileSync(path.join(root, "terms.txt"), "Issue 1\n");
  const cli = (...args) => run(process.execPath, [SCRIPT, ...args], { cwd: root, timeout: 60_000 });

  assert.equal(cli("check").status, 0);
  assert.equal(cli("build").status, 0);
  const withTerms = cli("check", "--terms", path.join("local", "terms.txt"));
  assert.equal(withTerms.status, 1);
  assert.match(withTerms.stderr, /issue-001\.md:\d+: private term/);
  assert.equal(cli("check", "--terms", "terms.txt").status, 2); // inside the repo and not ignored

  fs.appendFileSync(path.join(root, "docs/history/open.md"), "extra\n");
  const stale = cli("check");
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /open\.md: stale/);
  assert.equal(cli("build").status, 0);
  assert.equal(cli("check").status, 0);
  assert.equal(cli("build", "extra").status, 2);
  // `--full` is an option of `export` only. The finds file in the repo stops that export before it reads GitHub.
  for (const args of [["build", "--full"], ["check", "--full"], ["scan", "--full", "terms.txt"]]) {
    assert.equal(cli(...args).status, 2, args.join(" "));
  }
  const full = cli("export", "--full", "--finds", "finds.json");
  assert.equal(full.status, 2);
  assert.match(full.stderr, /--finds must name a file outside the repo/);

  // The finds file must not be the word list: it would overwrite it.
  const local = path.join(root, "local", "terms.txt");
  const same = cli("scan", "--terms", local, "--place", "https://example.org/x", "--public", "true", "--finds", local, "open.md");
  assert.equal(same.status, 2);
  assert.match(same.stderr, /--finds must name another file than --terms, --acknowledged and the files that scan reads/);
  assert.equal(fs.readFileSync(local, "utf8"), "Issue 1\n");
  // Nor one whose `.partial` name, which the write uses first, is the word list.
  const partialTerms = path.join(root, "local", "finds.json.partial");
  fs.writeFileSync(partialTerms, "Issue 1\n");
  const partial = cli("scan", "--terms", partialTerms, "--place", "https://example.org/x", "--public", "true", "--finds", path.join(root, "local", "finds.json"), "open.md");
  assert.equal(partial.status, 2);
  assert.equal(fs.readFileSync(partialTerms, "utf8"), "Issue 1\n");
  // An existing `.partial` file that is no input stops the write too, and stays as it was.
  const other = path.join(root, "local", "other.json");
  fs.writeFileSync(`${other}.partial`, "keep\n");
  assert.throws(() => defaultWrite(other, "new\n"), { code: "EEXIST", message: /other\.json\.partial is there already: a run that stopped left it/ });
  assert.equal(fs.readFileSync(`${other}.partial`, "utf8"), "keep\n");
  assert.ok(!fs.existsSync(other));
  // Nor a file that scan reads: it would replace that file with the finds.
  const input = path.join(root, "local", "input.txt");
  fs.writeFileSync(input, "Mail jane@example.org.\n");
  // A hard link is the same file under another name.
  const linked = path.join(root, "local", "linked.txt");
  fs.linkSync(input, linked);
  const onLink = cli("scan", "--place", "https://example.org/x", "--public", "true", "--finds", linked, input);
  assert.equal(onLink.status, 2);
  assert.equal(fs.readFileSync(input, "utf8"), "Mail jane@example.org.\n");
  const onInput = cli("scan", "--place", "https://example.org/x", "--public", "true", "--finds", input, input);
  assert.equal(onInput.status, 2);
  assert.match(onInput.stderr, /--finds must name another file/);
  assert.equal(fs.readFileSync(input, "utf8"), "Mail jane@example.org.\n");
});

// ---------------------------------------------------------------------------------------------
// The fixes of the port from claude-runway

test("a version is set only when a merge raises it; a commit with no package.json has none", () => {
  assert.equal(raisedVersion(null, null), null);
  assert.equal(raisedVersion("0.1.0", null), "0.1.0");
  assert.equal(raisedVersion("1.0.10", "1.0.9"), "1.0.10");
  assert.equal(raisedVersion("1.0.9", "1.0.10"), null);
  assert.equal(raisedVersion("1.0.9", "1.0.9"), null);
  assert.equal(raisedVersion("not a version", "1.0.0"), null);
  assert.equal(raisedVersion("1.0.0", "not a version"), "1.0.0");

  // The merge and its parent have no package.json (the first PRs of this repo): no version,
  // and no `git show` that would fail.
  const root = makeRoot();
  const state = { ...ONE(), noPackage: [SHA("a"), `${SHA("a")}^`] };
  const none = runExport(root, state);
  assert.equal(none.code, 0, none.log);
  assert.ok(!none.calls.some((call) => call.startsWith("git show")));
  assert.equal(parseTop(read(root, RAW_PULL)).version_set, null);
  // The merge brought the first package.json: it set that version. (A merge commit keeps its
  // version, so a normal export takes it from the copy: these cases read all.)
  const all = { full: true };
  state.noPackage = [`${SHA("a")}^`];
  assert.equal(runExport(root, state, all).code, 0);
  assert.equal(parseTop(read(root, RAW_PULL)).version_set, "0.1.0");
  // A lowered version sets none.
  state.noPackage = [];
  state.versions = { [SHA("a")]: "1.0.0", [`${SHA("a")}^`]: "1.0.1" };
  assert.equal(runExport(root, state, all).code, 0);
  assert.equal(parseTop(read(root, RAW_PULL)).version_set, null);
  // A failed `git ls-tree` is a git failure, not "no version".
  const before = snapshot(root);
  assert.equal(runExport(root, { ...state, fail: (tool, args) => tool === "git" && args[0] === "ls-tree" }, all).code, 2);
  assert.deepEqual(snapshot(root), before);
});

test("tickets #6 to #12 and #31 link the shared port spec; another ticket with no folder has none", () => {
  const state = {
    issues: [issue(7), issue(31), issue(40)],
    pulls: [pull(8, { ticket: 7 }), pull(32, { ticket: 31 }), pull(41, { ticket: 40 })]
  };
  const root = makeRoot();
  fs.mkdirSync(path.join(root, ".specify/specs/005-copilot-plugin-port"), { recursive: true });
  assert.equal(runExport(root, state).code, 0);
  for (const number of ["007", "031"]) {
    assert.match(
      read(root, `docs/history/2026/11/ticket-${number}.md`),
      /- Planning notes: \[`\.specify\/specs\/005-copilot-plugin-port\/`\]\(\.\.\/\.\.\/\.\.\/\.\.\/\.specify\/specs\/005-copilot-plugin-port\)/
    );
  }
  assert.match(read(root, "docs/history/2026/11/ticket-040.md"), /- Planning notes: none in the repo$/m);
  // With no shared spec in the repo, #7 has none either.
  const bare = makeRoot();
  assert.equal(runExport(bare, state).code, 0);
  assert.match(read(bare, "docs/history/2026/11/ticket-007.md"), /- Planning notes: none in the repo$/m);
});

test("the current state fits on one screen, also with 30 open items", () => {
  const root = makeRoot();
  const open = Array.from({ length: 25 }, (_, index) => issue(20 + index, { state: "open", closed_at: null }));
  const openPulls = Array.from({ length: 5 }, (_, index) =>
    pull(60 + index, { ticket: 59, state: "open", merged_at: null, merge_commit_sha: null, closed_at: null })
  );
  assert.equal(runExport(root, { ...ONE(), issues: [issue(1), ...open], pulls: [pull(2), ...openPulls] }).code, 0);
  const current = read(root, "docs/history/current-state.md");
  assert.ok(current.split("\n").length <= 40, `${current.split("\n").length} lines`);
  assert.match(current, /## Open \(25 issues, 5 PRs\)/);
  assert.match(current, /The newest 10 of 30\. All of them: \[open issues and PRs\]\(open\.md\)\./);
});

test("a pending review and a pending comment are checked as text that is not public, and stop the export once sent", () => {
  const out = makeTempDir();
  const finds = path.join(out, "finds.json");
  const acknowledged = path.join(out, "acknowledged.json");
  const node = (body, state) => ({ author: { login: "tmathura" }, createdAt: "2026-11-03T09:00:00Z", url: `${URL}/pull/2#discussion_r9`, body, state });
  const state = {
    ...ONE(),
    threads: { 2: [thread({ comments: { pageInfo: { hasNextPage: false }, nodes: [node(`Draft with ${TOKEN}.`, "PENDING")] } })] }
  };
  const root = makeRoot();
  const first = runExport(root, state, { finds });
  assert.equal(first.code, 0, first.log);
  assert.ok(!Object.values(snapshot(root)).join("\n").includes("Draft with"));
  const listed = JSON.parse(fs.readFileSync(finds, "utf8"));
  assert.deepEqual(
    listed.map((find) => [find.kind, find.place, find.public]),
    [["GitHub token", `${URL}/pull/2#discussion_r9`, false]]
  );
  // The find is acknowledged while it is not public. Once the comment is sent, the same value at
  // the same place is public: the acknowledgement does not cover it.
  fs.writeFileSync(acknowledged, JSON.stringify(listed));
  assert.equal(runExport(root, state, { finds, acknowledged }).code, 0);
  state.threads[2][0].comments.nodes[0].state = "SUBMITTED";
  assert.equal(runExport(root, state, { finds, acknowledged }).code, 4);
  // A pending review body is checked the same way.
  const reviewed = { ...ONE(), reviews: { 2: [{ user: { login: "tmathura" }, state: "PENDING", submitted_at: null, commit_id: SHA("b"), html_url: `${URL}/pull/2#r`, body: `See ${TOKEN}.` }] } };
  const second = runExport(makeRoot(), reviewed, { finds });
  assert.equal(second.code, 0);
  assert.equal(JSON.parse(fs.readFileSync(finds, "utf8"))[0].public, false);
});

test("an export PR must come from this repo into main, and its text is checked before it is left out", () => {
  const files = ["docs/history/2026/11/ticket-001.md", "docs/history/github/2026/11/pull-002.md"];
  const exportPull = (more = {}) =>
    pull(9, { ticket: 1, head: { ref: "export/1-history", repo: { full_name: REPO } }, title: "[#1] Export the history of #1", merged_at: "2026-11-04T10:00:00Z", merge_commit_sha: SHA("c"), ...more });
  const copied = (more) => {
    const root = makeRoot();
    const state = { ...ONE(), files: { 9: files } };
    state.pulls.push(exportPull(more));
    assert.equal(runExport(root, state).code, 0);
    return exists(root, "docs/history/github/2026/11/pull-009.md");
  };
  assert.equal(copied({}), false);
  assert.equal(copied({ head: { ref: "export/1-history", repo: { full_name: "someone/copilot-plugin-cc" } } }), true); // a fork
  assert.equal(copied({ head: { ref: "export/1-history", repo: null } }), true); // a deleted fork
  assert.equal(copied({ base: { ref: "release" } }), true); // another base

  // A secret posted on an export PR later is public too: exit 4, and still no copy of it.
  const root = makeRoot();
  const state = { ...ONE(), files: { 9: files }, comments: [comment(9, { id: 5, body: `Oops ${TOKEN}.` })] };
  state.pulls.push(exportPull());
  const finds = path.join(makeTempDir(), "finds.json");
  assert.equal(runExport(root, state, { finds }).code, 4);
  assert.equal(JSON.parse(fs.readFileSync(finds, "utf8"))[0].place, `${URL}/issues/9#issuecomment-5`);
  assert.deepEqual(tree(root), []);
});

test("headings follow CommonMark fences", () => {
  const body = [
    "## One",
    "````",
    "## Not a heading",
    "```",
    "## Still in the fence (a shorter closer)",
    "~~~",
    "## Still in (another fence character)",
    "```` not a closer",
    "## Still in (text after the fence)",
    "````\t",
    "## Two",
    "```js and `this`",
    "## Three (a backtick in the rest of the line: no opener)",
    "``` code ``` in prose",
    "## Four"
  ].join("\n");
  assert.deepEqual(headings(body), ["One", "Two", "Three (a backtick in the rest of the line: no opener)", "Four"]);
});

test("a field points only to a section that holds text, and a gap is a field that is only `not recorded`", () => {
  assert.deepEqual(filled("## Testing\n\n[removed: email address]\n\n## Change\n\nC.\n\nCloses #1"), { headings: ["Change"], body_text: true });
  assert.deepEqual(filled("## Testing\n\nT.\n\n## Review rounds\n\nCloses #1"), { headings: ["Testing"], body_text: false });
  assert.deepEqual(filled("_(empty)_"), { headings: [], body_text: false });
  // A code block that holds only a marker has no real text: its fence lines do not count.
  assert.deepEqual(filled("## Testing\n\n```text\n[removed: email address]\n```\n\n## Notes\n\n~~~ `x`\n[removed: email address]\n~~~\n\n## Change\n\n~~~\nC.\n~~~\n"), { headings: ["Change"], body_text: true });
  // An HTML comment is not shown, and a heading may have up to three spaces before it.
  assert.deepEqual(filled("## Testing\n\n<!-- what was run -->\n\n   ## Change\n\nC.\n"), { headings: ["Change"], body_text: true });
  assert.deepEqual(filled("## Testing\n\n<!--\nwhat was run\n-->\n"), { headings: [], body_text: false });
  // A heading inside a comment is no heading, and a comment shown as code is text.
  assert.deepEqual(filled("## Change\n\nC.\n\n<!--\n## Testing\nDescribe how you tested.\n-->\n"), { headings: ["Change"], body_text: true });
  assert.deepEqual(filled("## Testing\n\n```html\n<!-- a comment -->\n```\n"), { headings: ["Testing"], body_text: false });
  assert.deepEqual(filled("## Testing\n\nRun `<!--` in a shell.\n"), { headings: ["Testing"], body_text: false });
  // Text after the end of a comment block is shown; `<!-->` ends where it starts; a code span of
  // two backticks is shown as it is.
  assert.deepEqual(filled("## Testing\n\n<!--\nhint\n--> Ran npm test.\n"), { headings: ["Testing"], body_text: false });
  assert.deepEqual(filled("## Change\n\n<!-->\n\n## Testing\n\nRan npm test.\n"), { headings: ["Testing"], body_text: false });
  // An indented line is read as text, not code: in doubt the section counts as empty (a gap).
  assert.deepEqual(filled("## Testing\n\n    <!-- in doubt, hidden -->\n"), { headings: [], body_text: false });
  assert.deepEqual(filled("## Testing\n\n``<!-- x -->``\n"), { headings: [], body_text: false });
  // A thematic break or a subheading alone is no text.
  assert.deepEqual(filled("## Testing\n\n---\n\n### Unit\n\n* * *\n"), { headings: [], body_text: false });
  assert.deepEqual(filled("## Testing\n\n### Unit\n\nRan npm test.\n"), { headings: ["Testing"], body_text: false });
  // A fence keeps its lines; a tab indent is read as text (in doubt, a gap); a heading may close
  // with # and use a tab.
  assert.deepEqual(filled("## Testing\n\n```sh\n# npm test\n---\n```\n"), { headings: ["Testing"], body_text: false });
  assert.deepEqual(filled("## Testing\n\n\t<!-- in doubt, hidden -->\n"), { headings: [], body_text: false });
  assert.deepEqual(filled("##\tTesting ##\n\nRan npm test.\n"), { headings: ["Testing"], body_text: false });
  // An empty level-two heading ends the section before it and has no name.
  assert.deepEqual(filled("## Testing\n\n## \n\nRan\n"), { headings: [], body_text: true });
  assert.deepEqual(filled("## Testing\n\n## #\n\nRan\n"), { headings: [], body_text: true });
  // A line or paragraph mark (U+2028, U+2029) is text on its line, as GitHub shows it: a heading,
  // a fence or a comment that holds one is still read as such.
  assert.deepEqual(filled("## Summary\n\n## Test plan\n\n- ran it\n"), { headings: ["Test plan"], body_text: true });
  assert.deepEqual(filled("## Summary\n\n```text x\n## Testing\nran it\n```\n"), { headings: ["Summary"], body_text: true });
  assert.deepEqual(filled("## Testing\n\n<!-- a b -->\n\n### Unit x\n"), { headings: [], body_text: false });
  // The same in a link definition's URL (on its line or the next) and in an HTML instruction or tag.
  // A definition with such a mark escaped in its title, or with an escaped bracket in its label, shows nothing too.
  for (const body of ["[a]: http://x y\n", "[a]:\nhttp://x y\n", "[a]: http://x y \"t\n", "- <?x y?>\n", "- <a b\n", "[a]: http://x \"a\\ b\"\n", "[a]: http://x\n\"a\\ b\"\n", "[a]:\nhttp://x (a\\ b)\n", "[a\\]b]: http://x\n", "[a\\]b]:\nhttp://x\n", "- [a]: http://x\n", "> [a]: http://x\n", "1. > [a]:\n   http://x \"t\"\n", "> [a]:\n> http://x\n", "> [a]: http://x\n> \"t\"\n", "- > [a]:\n  > http://x \"t\n  > u\"\n"]) {
    assert.deepEqual(filled(`## Testing\n\n${body}`), { headings: [], body_text: false }, JSON.stringify(body));
  }
  // A list or quote marker around a removed value is no text; a list item with text is.
  assert.deepEqual(filled("## Testing\n\n- [removed: email address]\n> 1. [left out: x]\n"), { headings: [], body_text: false });
  assert.deepEqual(filled("## Testing\n\n- Ran npm test.\n"), { headings: ["Testing"], body_text: false });
  // Every mark is stripped (a task box too), but not in code.
  assert.deepEqual(filled("## Testing\n\n- [ ] [removed: email address]\n- > [removed: x]\n"), { headings: [], body_text: false });
  assert.deepEqual(filled("## Testing\n\n```diff\n-\n+\n```\n"), { headings: ["Testing"], body_text: false });
  // A nested list item, and the line after a comment end, lose their marks too.
  assert.deepEqual(filled("## Testing\n\n- [removed: a]\n    - [removed: b]\n<!--\nx\n--> - [removed: c]\n"), { headings: [], body_text: false });
  // An indented line has its marks stripped too, also a nested empty task box.
  assert.deepEqual(filled("## Testing\n\n    -\n    +\n"), { headings: [], body_text: false });
  assert.deepEqual(filled("## Testing\n\n1. [removed: a]\n   [removed: b]\n    - [ ]\n"), { headings: [], body_text: false });
  assert.deepEqual(filled("## Testing\n\n- [ ]\n    <!-- x -->\n"), { headings: [], body_text: false });
  assert.deepEqual(filled("## Testing\n\n- [ ]\n  - [ ]\n    <!--\n    hint\n    -->\n"), { headings: [], body_text: false });
  // A comment block that opens after a list or quote mark shows no text either.
  assert.deepEqual(filled("## Testing\n\n- <!--\n  hint\n  -->\n"), { headings: [], body_text: false });
  assert.deepEqual(filled("## Testing\n\n> <!--\n> hint\n> -->\n"), { headings: [], body_text: false });
  // A fence line in an in-doubt comment opens no fence; a task box is a mark too; a comment that
  // closes and opens again on one line stays open, in both kinds of comment block.
  assert.deepEqual(filled("## Change\n\n- <!--\n  ```\n  -->\n\n## Testing\n\nRan npm test.\n"), { headings: ["Testing"], body_text: false });
  assert.deepEqual(filled("## Testing\n\n- [ ] <!--\n  hint\n  -->\n"), { headings: [], body_text: false });
  assert.deepEqual(filled("## Testing\n\n- <!--\n  hint --> <!--\n  more\n  -->\n"), { headings: [], body_text: false });
  assert.deepEqual(filled("## Testing\n\n<!--\nhint --> <!--\nmore\n-->\n"), { headings: [], body_text: false });
  assert.deepEqual(filled("## Testing\n\n<!--\nhint --> Ran npm test.\n"), { headings: ["Testing"], body_text: false });
  // A level-one heading ends a section: the text under it does not fill the section before it.
  assert.deepEqual(filled("## Testing\n\n# Context\n\nSome words.\n").headings, []);
  assert.deepEqual(filled("## Testing\n\nContext\n=======\n\nSome words.\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n[log]: https://example.com/log\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n[log]: https://example.com/log \"The log\"\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n[ran]: npm test passed on all\n").headings, ["Testing"]);
  assert.deepEqual(filled("## Testing\n\n[^1]: Ran npm test.\n").headings, ["Testing"]);
  assert.deepEqual(filled("## Testing\n\n[log]: <https://example.com/a b>\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n[log]: https://x \"The \\\"log\\\"\"\n").headings, []);
  // A setext level-two heading ends the section before it; a URL on the line after its label hides.
  assert.deepEqual(filled("## Testing\n\nState\n-----\n\nAll done.\n").headings, []);
  // In doubt a setext line ends the section: a thematic break, a comment or a list above it only
  // makes the section look emptier, never filled.
  assert.deepEqual(filled("## Change\n\nDone.\n\n---\nTesting\n---\nRan npm test.\n").headings, ["Change"]);
  assert.deepEqual(filled("## Testing\n\nPending <!-- fill in -->\n===\n").headings, []);
  assert.deepEqual(filled("## Testing\n\nRan npm test.\n<!--\nhint\nend --> x\n===\n").headings, []);
  assert.deepEqual(filled("## Change\n\n[x]:\n## Testing\nPassed\n").headings, ["Testing"]);
  assert.deepEqual(filled("## Testing\n\n[log]: https://x\n\"The log\"\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n[log]:\n  https://example.com/log\n").headings, []);
  // The text under such a line fills no field, also not the whole-text one; the walk takes
  // the whole paragraph, also a line that shows nothing.
  for (const body of ["## Testing\n\n- npm test\n---\nAll pass.\n", "## Testing\n---\nRan npm test.\n", "Testing\n-------\nRan npm test.\n"]) {
    assert.deepEqual(filled(body), { headings: [], body_text: false }, body);
  }
  assert.deepEqual(filled("## Testing\n\nTODO\n[x]: /y\n===\n").headings, []);
  assert.deepEqual(filled("## Testing\n\nTODO\n[ ]\n===\n").headings, []);
  // A comment that opens after text and goes on over more lines hides those lines.
  assert.deepEqual(filled("## Testing\n\n[removed: private term] <!--\nfill in the tests\n-->\n").headings, []);
  assert.deepEqual(filled("## Testing\n\nRan npm test. <!--\nhint\n-->\n").headings, ["Testing"]);
  assert.deepEqual(filled("## Testing\n\n`<!--` is kept\n").headings, ["Testing"]);
  // A backtick of an earlier line of the paragraph can pair with one on this line.
  assert.deepEqual(filled("## Testing\n\n`\n`<!--` c\nfill\n-->\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n`a`\n`<!--` c\n").headings, ["Testing"]);
  // A setext line right after an inline comment opener; a line of other white space is no blank
  // line; a code span needs backtick runs of the same length.
  assert.deepEqual(filled("## Testing\n\nTODO <!--\n===\n-->\n").headings, []);
  assert.deepEqual(filled("## Testing\n\nTODO <!--\nmore\nand more\n---\n-->\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n\\`<!--`\nfill\n-->\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n\\`` ` <!-- `\nfill\n-->\n").headings, []);
  // A fence after a list or quote mark: the rest of the text is in doubt and shows nothing, so the
  // headings in the fence and after it count as empty.
  assert.deepEqual(filled("## Change\n\nDone.\n\n- ```md\n  ## Testing\n  Ran it.\n  ```\n\n## State\n\nNothing open.\n").headings, ["Change"]);
  assert.deepEqual(filled("## Testing\n\n- ```\n\n## State\nall done\n").headings, []);
  assert.deepEqual(filled("## Change\n\n> ```\n> ## Testing\n> ```\n\n## State\nok\n").headings, []);
  assert.deepEqual(filled("## Change\n\n- ```\n  code\n<!--\n---\n## Testing\nran it\n-->\n").headings, []);
  // The lines of an inline comment that start with a letter run to its `-->`; any other line puts
  // the paragraph and the rest of the text in doubt.
  assert.deepEqual(filled("## Change\n\nTODO <!-- note\nmore -->\n\n<!--\n---\n## Testing\nran it\n-->\n").headings, ["Change"]);
  assert.deepEqual(filled("## Change\n\nTODO <!--\n```\n---\n## Testing\nran it\n```\n").headings, []);
  assert.deepEqual(filled("## Change\n\nTODO <!--\nmore\n<!-- block\n---\n## Testing\nran it\n-->\n").headings, []);
  assert.deepEqual(filled("## Testing\n\nTODO <!--\n2. step\n---\n-->\n").headings, []);
  assert.deepEqual(filled("## Change\n\nTODO <!-- hint\n\n## Testing\nran it\n").headings, ["Change", "Testing"]);
  assert.deepEqual(filled("## Testing\n\nTODO <!--\n<b>x</b>\n---\n## State\n-->\n").headings, []);
  // After a backslash before a backtick, a `<!--` in a code span counts as a comment.
  assert.deepEqual(filled("## Testing\n\n`\\` <!-- `\nfill\n-->\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n`\\` <!-- x --> `\n").headings, []);
  // A block of block tags ends at a blank line: no heading opens in it, and its text shows.
  assert.deepEqual(filled("## Change\n\nDone.\n\n<div>\n## Testing\nran it\n\n## State\nok\n").headings, ["Change", "State"]);
  assert.deepEqual(filled("## Testing\n\n<details>\n<summary>Log</summary>\n\n## State\nok\n").headings, ["Testing", "State"]);
  assert.deepEqual(filled("## Testing\n\n<p></p>\n<br>\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n<div> <!--\nfill\n-->\n").headings, []);
  assert.deepEqual(filled("## Change\n\n<div>\n- <!--\n## Testing\n-->\nmore\n").headings, []);
  // Any other line that starts with a tag puts the paragraph and the rest of the text in doubt.
  assert.deepEqual(filled("## Change\n\nDone.\n\n<pre>\n\n## Testing\nran it\n</pre>\n").headings, ["Change"]);
  assert.deepEqual(filled("## Change\n\n<span></span>\n## Testing\nran\n\nlater\n").headings, []);
  assert.deepEqual(filled("## Change\n\n<pre>\n- <!--\n## Testing\n</pre>\nmore text\n").headings, []);
  assert.deepEqual(filled("## Change\n\n<pre>\n</pre >\n## Testing\nok\n</pre>\n").headings, []);
  // A fence line ends an open link title, as it ends the paragraph.
  assert.deepEqual(filled("## Testing\n\n[a]: /u \"\n```\nTODO\n```\n\"\n").headings, ["Testing"]);
  assert.deepEqual(filled("## Testing\n\n[a]: /u \"\n```\n\"\n## State\nok\n").headings, ["Testing"]);
  // An indented fence whose list item is not known: a line that can close it or end the item puts
  // the rest in doubt.
  assert.deepEqual(filled("## Testing\n\n-\n  ```\n     ```\n<!--\nfill\n-->\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n-\n  ```\nfoo\n## State\nok\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n-\n  ```\n```\n```\n## State\nok\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n- Ran:\n\n  ```\n  npm test\n  ```\n\n## State\nok\n").headings, ["Testing", "State"]);
  // HTML tags, pieces of a tag and entities are no text; an HTML heading tag puts the rest in doubt.
  assert.deepEqual(filled("## Testing\n\n<div\n  align=\"center\">\n</div>\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n<p\n>\n</p>\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n<div title=\"a>b\"></div>\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n<table>\n  <tr><td>&nbsp;</td></tr>\n</table>\n").headings, []);
  assert.deepEqual(filled("## Change\n\n<h2>Testing</h2>\n").headings, []);
  // An HTML heading in a block, a list item or a quote is no text; one that its line does not
  // close puts the rest in doubt.
  assert.deepEqual(filled("## Change\n\n<div>\n<h2>Testing</h2>\n</div>\n").headings, []);
  assert.deepEqual(filled("## Change\n\n<div><h2>Testing</h2></div>\n").headings, []);
  assert.deepEqual(filled("## Change\n\n- <h2>Testing</h2>\n").headings, []);
  assert.deepEqual(filled("## Change\n\n> <h2>Testing</h2>\n").headings, []);
  assert.deepEqual(filled("## Change\n\n<div>\n<h2>\nTesting\n</h2>\n</div>\n").headings, []);
  assert.deepEqual(filled("## Change\n\nDone <h3>x</h3> here.\n").headings, ["Change"]);
  // A heading, a thematic break or a setext underline after a quote or list mark (also after a
  // tab) is no text, and the text above an underline is heading text.
  for (const line of ["> ### Manual", "> ---", "- ## Steps", "- ---", "-\t## Steps", ">\t### Steps", "-    ## Steps", "1.    ## Steps", ">    ## Steps", "> -    ## Steps", "> Manual\n> ---", "> Manual\n> ===", "10. Manual\n    ---"]) {
    assert.deepEqual(filled(`## Testing\n\n${line}\n`).headings, [], line);
  }
  assert.deepEqual(filled("## Testing\n\n> Ran ### it\n").headings, ["Testing"]);
  // A link shows its label: one whose whole label was removed is no text; one with a label is.
  assert.deepEqual(filled("## Testing\n\n[[removed: private term]](https://example.org/run)\n").headings, []);
  for (const link of ["(https://example.org/A_(b))", "(https://example.org \"a (b) c\")", "[1]", "[]", "(https://example.org/a\"b)", "(https://example.org 'a (b')", "(https://example.org 'a ) b')", "(https://example.org/a\\(b)"]) {
    assert.deepEqual(filled(`## Testing\n\n[[removed: private term]]${link}\n`).headings, [], link);
  }
  assert.deepEqual(filled("## Testing\n\n[the run](https://example.org/run)\n").headings, ["Testing"]);
  // A heading tag in a code span puts the rest in doubt too (an accepted gap).
  assert.deepEqual(filled("## Change\n\nThe page uses `<h2>` for each part.\n\n## Testing\n\nRan npm test.\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n&nbsp;<b title='\n`'> <h2> `\nRan it</h2>\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n> <div>\n> `<h2>`\n> Ran it\n> </h2>\n").headings, []);
  // A declaration, a processing instruction, CDATA and a broken closing tag show nothing (after a
  // list mark GitHub shows a broken closing tag as text: an accepted gap).
  for (const markup of ["<?xml version=\"1.0\"?>", "<!DOCTYPE html>", "<![CDATA[x]]>", "</ div>", "</>"]) {
    assert.deepEqual(filled(`## Testing\n\n<div>\n${markup}\n</div>\n`).headings, [], markup);
    assert.deepEqual(filled(`## Testing\n\n- ${markup}\n`).headings, [], markup);
  }
  assert.deepEqual(filled("## Testing\n\n<!-- fill in --> <br>\n").headings, []);
  // In a raw HTML block, or after a backtick in a tag, a backtick is no code: the heading tag counts.
  assert.deepEqual(filled("## Testing\n\n<div>\n`<h2>`\nRan it\n</h2>\n</div>\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n<div>`<h2>`\nRan it\n</h2>\n</div>\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n&nbsp;<b title=\"`\"> <h2> `x`\nRan it</h2>\n").headings, []);
  assert.deepEqual(filled("## Testing\n\nRan <code>npm test</code> &amp; it passed.\n").headings, ["Testing"]);
  // An empty fence indented by up to three spaces is no text.
  assert.deepEqual(filled("## Testing\n\n   ```js\n   ```\n").headings, []);
  assert.deepEqual(filled("## Change\n\nDone.\n\n```md\n\t```\n## Testing\nran it\n```\n").headings, ["Change"]);
  assert.deepEqual(filled("## Testing\n\nTODO\n\u00A0\nmore\n===\n").headings, []);
  assert.deepEqual(filled("## Testing\n\nTODO\n\u00A0\n===\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n`<!--``\nfill in the tests\n-->\n").headings, []);
  assert.deepEqual(filled("## Testing\n\nRan ``a ` b`` and `<!--`.\n").headings, ["Testing"]);
  // A link definition title over more lines shows nothing (CommonMark example 196).
  assert.deepEqual(filled("## Testing\n\n[foo]: /url '\ntitle\nline1\nline2\n'\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n[foo]: /url\n\"two\nlines\"\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n[foo]: /url 'open\n\nRan npm test.\n").headings, ["Testing"]);
  // A removed value in emphasis or code marks is no text.
  for (const only of ["**[removed: email address]**", "`[removed: token]`", "_[removed: private term]_"]) {
    assert.deepEqual(filled(`## Testing\n\n${only}\n`).headings, [], only);
  }
  assert.deepEqual(filled("## Testing\n\n**Ran** npm test.\n").headings, ["Testing"]);
  // A heading line that only starts like a mark is still a heading.
  for (const head of ["*Context*", "#162 done", "1.5 seconds", "Done <!-- x --> ok"]) {
    assert.deepEqual(filled(`## Testing\n\n${head}\n===\n\nSome words.\n`).headings, [], head);
  }
  // A setext heading takes all its paragraph lines. After a list or a comment, `===` is text on
  // GitHub, but in doubt it still ends the section: the field shows as a gap that a person checks.
  assert.deepEqual(filled("## Testing\n\nTODO\nContext\n=======\n\nSome words.\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n- Ran npm test\n===\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n<!-- hint\n-->\n===\n\nRan npm test.\n").headings, []);
  assert.deepEqual(filled("## Testing\n\n[x] Ran npm test.\n").headings, ["Testing"]);
  // With no mark of its own, only a heading at the margin ends it: in doubt the text stays hidden.
  assert.deepEqual(filled("    <!-- start\n\n ## Testing\n\nRan npm test.\n").headings, []);
  assert.deepEqual(filled("## Change\n\nDone.\n\n- item\n\n    <!--\n  ## Testing\n  hint text\n  -->\n").headings, ["Change"]);
  assert.deepEqual(filled("1. <!--\n  ## Testing\n\nRan npm test.\n").headings, ["Testing"]);
  // A heading indented into the list item stays in the comment; one at the margin ends it.
  assert.deepEqual(filled("## Change\n\n- <!--\n  ```md\n  ## Example\n  ```\n  -->\n\n## Testing\n\nRan npm test.\n"), { headings: ["Testing"], body_text: false });
  // An indented `<!--` line hides text, but no later heading: the fields are still found.
  assert.deepEqual(filled("## Change\n\n- a\n\n    ```html\n    <!-- start\n    ```\n\n## Testing\n\nRan npm test.\n"), { headings: ["Change", "Testing"], body_text: true });

  const root = makeRoot();
  const state = ONE();
  // An empty `## Testing`, and an empty last section before the footer.
  state.pulls[0].body = "## Problem\n\nP.\n\n## Change\n\nC.\n\n## Testing\n\n## Plan comparison\n\nPC.\n\n## State\n\nCloses #1";
  // A PR with no ticket whose body has only `## Testing`.
  state.pulls.push(pull(3, { title: "Bump a", body: "## Testing\n\nT.", merge_commit_sha: SHA("b") }));
  assert.equal(runExport(root, state).code, 0);
  build(root);
  const gaps = read(root, "docs/history/gaps.md");
  assert.match(gaps, /ticket-001\.md\): What was checked/);
  assert.match(gaps, /ticket-001\.md\): Left open/);
  assert.match(gaps, /pr-003\.md\): What changed/);
  assert.match(gaps, /pr-003\.md\): Why/);

  // A field completed by hand that quotes the words is no gap; a blank field is one.
  const text = setField(setField(read(root, ENTRY), "What was checked", "T ran; the old note said not recorded."), "Left open", "");
  fs.writeFileSync(path.join(root, ENTRY), text);
  assert.equal(parseEntry(text).fields["Left open"], NOT_RECORDED);
  build(root);
  const after = read(root, "docs/history/gaps.md");
  assert.ok(!/ticket-001\.md\): What was checked/.test(after));
  assert.match(after, /ticket-001\.md\): Left open/);
});

test("a body keeps the indent of its first line, and a kept copy gives the same fields as the first export", () => {
  const out = makeTempDir();
  const terms = path.join(out, "terms.txt");
  const root = makeRoot();
  const state = ONE();
  state.pulls[0].body = "    ```\n\n## Change\n\nAcme\n\n## Testing\n\nBeta\n\n## Notes\n\n***\n\n**Comment** by `x`, 2026\n\nCloses #1";
  assert.equal(runExport(root, state).code, 0);
  const first = parseTop(read(root, RAW_PULL));
  assert.deepEqual(first.headings, ["Change", "Testing", "Notes"]);
  assert.ok(!/What was checked/.test(read(root, "docs/history/gaps.md")));

  // The PR is gone, and a new word empties `## Change`: the kept copy gets its keys again.
  fs.writeFileSync(terms, "acme\n");
  assert.equal(runExport(root, { ...state, pulls: [] }, { terms, finds: path.join(out, "finds.json") }).code, 0);
  const kept = parseTop(read(root, RAW_PULL));
  assert.equal(kept.gone, true);
  assert.deepEqual(kept.headings, ["Testing", "Notes"]);
  const lines = read(root, RAW_PULL).split("\n");
  const end = lines.indexOf("---", 1);
  const body = lines.slice(end + kept.body_lines[0], end + kept.body_lines[1] + 1).join("\n");
  assert.ok(body.startsWith("    ```") && body.endsWith("Closes #1"), body);
  build(root);
  assert.ok(!/What was checked/.test(read(root, "docs/history/gaps.md")));

  // A second export of the kept copy, with a word that empties `## Testing`: its lines stay right,
  // and the field that pointed to the section is a gap.
  fs.writeFileSync(terms, "acme\nbeta\n");
  assert.equal(runExport(root, { ...state, pulls: [] }, { terms, finds: path.join(out, "finds2.json") }).code, 0);
  const again = parseTop(read(root, RAW_PULL));
  assert.equal(again.gone, true);
  assert.deepEqual(again.headings, ["Notes"]);
  const lines2 = read(root, RAW_PULL).split("\n");
  const end2 = lines2.indexOf("---", 1);
  const body2 = lines2.slice(end2 + again.body_lines[0], end2 + again.body_lines[1] + 1).join("\n");
  assert.ok(body2.startsWith("    ```") && body2.endsWith("Closes #1"), body2);
  build(root);
  assert.match(read(root, "docs/history/gaps.md"), /What was checked/);
});

test("a find in a kept copy keeps its file line, and two finds on one line stay two", () => {
  const root = makeRoot();
  const state = { issues: [issue(1), issue(5, { body: "Line one.\nLine two." })], pulls: [pull(2)] };
  assert.equal(runExport(root, state).code, 0);
  const file = "docs/history/github/2026/11/issue-005.md";
  const text = read(root, file).replace("Line one.\nLine two.", `Line one ${TOKEN}.\nLine two ${TOKEN} and ${TOKEN_2}.`);
  fs.writeFileSync(path.join(root, file), text);
  const line = (needle) => text.split("\n").findIndex((item) => item.includes(needle)) + 1;
  // The finds file cannot be written: the fallback lines give the kind, place, line and
  // `public`, and exit 4 stays.
  const more = {
    finds: path.join(makeTempDir(), "finds.json"),
    write: (full, value) => {
      if (full.endsWith("finds.json")) {
        throw new Error("disk full");
      }
      return defaultWrite(full, value);
    }
  };
  const result = runExport(root, { ...state, issues: [issue(1)] }, more);
  assert.equal(result.code, 4, result.log);
  for (const [needle, count] of [["Line one", 1], ["Line two", 2]]) {
    const shown = result.log.split("\n").filter((item) => item.includes(`at ${URL}/issues/5, line ${line(needle)}, public: true`));
    assert.equal(shown.length, count, result.log);
  }
  assert.ok(!result.log.includes(TOKEN) && !result.log.includes(TOKEN_2));

  // A draft release find and a public secret on GitHub: both lines, each with its `public`.
  const draft = release("v0.9.0", { draft: true, published_at: null, body: `Draft ${TOKEN}.` });
  const both = { ...ONE(), releases: [draft] };
  both.issues[0].body = `Token ${TOKEN_2}.`;
  const mixed = runExport(makeRoot(), both, more);
  assert.equal(mixed.code, 4);
  assert.ok(mixed.log.includes(`at ${RELEASE_PLACE}, public: false`), mixed.log);
  assert.ok(mixed.log.includes(`at ${URL}/issues/1, public: true`), mixed.log);
});

test("a prefixed credential name is found", () => {
  const value = ["Zx9", "kq00aa11"].join("");
  for (const name of ["COPILOT_PROVIDER_API_KEY", "COPILOT_PROVIDER_BEARER_TOKEN", "MY_SECRET", "GH_TOKEN", "GITHUB_TOKEN", "COPILOT_GITHUB_TOKEN"]) {
    assert.deepEqual(findSensitive(`${name}=${value}`).map((find) => find.kind), ["password or key value"], name);
  }
});

test("scan places and acknowledges a find as the export does, and reports skip words", () => {
  const dir = makeTempDir();
  initGitRepo(dir);
  const out = makeTempDir();
  const scan = (...args) => run(process.execPath, [SCRIPT, "scan", ...args], { cwd: dir, timeout: 30_000 });
  const place = `${URL}/issues/1#issuecomment-7`;
  // The text as `gh ... --jq .body` prints it: CRLF in the field, and one new line at the end.
  const key = ["-----BEGIN OPENSSH ", "PRIVATE KEY-----\r\n", "AAAAB3NzaC1yc2EAAAADAQ"].join("");
  const field = path.join(out, "field.txt");
  fs.writeFileSync(field, `Ask ${EMAIL}.\r\n${key}\n`);
  const finds = path.join(out, "finds.json");
  const first = scan("--place", place, "--public", "true", "--finds", finds, field);
  assert.equal(first.status, 1);
  assert.ok(!first.stdout.includes(EMAIL) && !first.stdout.includes("AAAAB3"));
  const listed = JSON.parse(fs.readFileSync(finds, "utf8"));
  assert.deepEqual(listed.map((find) => [find.kind, find.place, find.public]), [["email address", place, true], ["private key", place, true]]);

  // The export reads the same field from the API: one key, so the acknowledgement holds there.
  const acknowledged = path.join(out, "acknowledged.json");
  fs.writeFileSync(acknowledged, JSON.stringify(listed));
  const exportFinds = path.join(out, "export-finds.json");
  const state = ONE();
  state.comments = [comment(1, { id: 7, body: `Ask ${EMAIL}.\r\n${key}` })];
  assert.equal(runExport(makeRoot(), state, { finds: exportFinds, acknowledged }).code, 0);
  assert.ok(!fs.existsSync(exportFinds));
  const again = scan("--place", place, "--public", "true", "--acknowledged", acknowledged, field);
  assert.equal(again.status, 0, again.stdout + again.stderr);
  assert.match(again.stdout, /email address \(acknowledged\)/);
  // The same value at the same place, but not public, is another key.
  assert.equal(scan("--place", place, "--public", "false", "--acknowledged", acknowledged, field).status, 1);
  // A file that is not JSON stops the scan, and its text is not printed.
  const wrong = path.join(out, "wrong.json");
  fs.writeFileSync(wrong, "privateword\n");
  const bad = scan("--place", place, "--public", "true", "--acknowledged", wrong, field);
  assert.equal(bad.status, 2);
  assert.ok(!(bad.stdout + bad.stderr).includes("privateword"), bad.stderr);
  const badExport = runExport(makeRoot(), state, { acknowledged: wrong });
  assert.equal(badExport.code, 2);
  assert.ok(!JSON.stringify(badExport).includes("privateword"));

  // A body that starts with a pasted top block is plain text: no value is decoded from it.
  const pasted = path.join(out, "pasted.txt");
  // The block has the first line that `check` decodes, and a value that is found only decoded.
  fs.writeFileSync(pasted, `---\nkind: "issue"\ntitle: "${EMAIL.replace("@", "\\u0040")}"\n---\n${key}\n`);
  scan("--place", place, "--public", "true", "--finds", finds, pasted);
  assert.equal(JSON.parse(fs.readFileSync(finds, "utf8")).length, 1);

  // A file that cannot be read after one with a find: exit 2, and the find is still written.
  const partFinds = path.join(out, "part-finds.json");
  const partial = scan("--place", place, "--public", "true", "--finds", partFinds, field, path.join(out, "missing.txt"));
  assert.equal(partial.status, 2);
  assert.match(partial.stderr, /cannot read .*missing\.txt/);
  assert.deepEqual(JSON.parse(fs.readFileSync(partFinds, "utf8")).map((find) => find.kind), ["email address", "private key"]);

  // Skip words, only with --merge-message.
  const message = path.join(out, "message.txt");
  fs.writeFileSync(message, "Fix it [Skip CI]\n\nskip-checks:true\n");
  assert.equal(scan(message).status, 0);
  const skipped = scan("--merge-message", message);
  assert.equal(skipped.status, 1);
  assert.equal(skipped.stdout.match(/skip word/g).length, 2);

  // Refusals: exit 2.
  for (const args of [
    ["--acknowledged", acknowledged, field],
    ["--finds", finds, field],
    ["--place", place, field],
    ["--place", place, "--public", "yes", field],
    ["--place", place, "--public", "true", "--finds", path.join(dir, "finds.json"), field],
    ["--place", place, "--public", "true", "--acknowledged", path.join(dir, "acknowledged.json"), field],
    ["--unknown", field]
  ]) {
    assert.equal(scan(...args).status, 2, args.join(" "));
  }
});

// ---------------------------------------------------------------------------------------------
// The record of this repo

test("the history record of this repo is current, and #156 and #160 can be read with no network", () => {
  assert.deepEqual(check(ROOT), []);
  // The PR that set v1.0.26 has its release run table as an entry of its own.
  const run = parseTop(read(ROOT, "docs/history/2026/11/release-run-v1.0.26.md").replace(/\r\n/g, "\n"));
  assert.deepEqual([run.kind, run.pr], ["release-run", 157]);
  // The state, the fields and the file name follow GitHub, which can change (a release deleted
  // or made a draft, a tag moved, a PR body edited, a title without its ticket number): a later
  // export then rewrites them, and this test must still pass. So none is pinned: `check` above
  // fails when an entry does not match the raw copies, and the fields are checked against those
  // copies below. An entry is found by its PR, which does not change; the month folder is the
  // month of the merge.
  const month = "docs/history/2026/11";
  const entryOf = (pr) => {
    const found = fs.readdirSync(path.join(ROOT, month))
      .map((name) => `${month}/${name}`)
      // Only the header names the entry's PR: a field can cite another PR in the same form.
      .filter((file) => new RegExp(`^- PR: \\[#${pr}\\]`, "m").test(read(ROOT, file).replace(/\r\n/g, "\n").split(`\n${FIELDS_MARK}\n`)[0]));
    assert.equal(found.length, 1, `the entry of PR #${pr}`);
    return found[0];
  };
  for (const own of [157, 161]) {
    const file = entryOf(own);
    const { fields } = parseEntry(read(ROOT, file).replace(/\r\n/g, "\n"));
    for (const name of ["What changed", "Why", "What was checked"]) {
      // A field is a pointer, or hand-written text; `not recorded` only when its PR's copy has
      // none of its sections.
      if (fields[name] === NOT_RECORDED) {
        const pr = /^- PR: \[#\d+\]\(([^)]+)\)/m.exec(read(ROOT, file))[1];
        const found = parseTop(read(ROOT, path.posix.join(path.posix.dirname(file), pr)).replace(/\r\n/g, "\n")).headings;
        assert.ok(!new Map(FIELDS).get(name).some((section) => found.includes(section)), `${file}: ${name}`);
      }
      // Only a generated pointer is read here. A hand-written citation (with an anchor, of
      // another PR) is the person's: `check` above covers the file of its link, and nothing
      // checks the section it names.
      if (!isGenerated(fields[name], own, name)) {
        continue;
      }
      for (const match of fields[name].matchAll(/((?:`## [^`]+`(?: and )?)+) in \[PR #\d+\]\(([^)]+)\)/g)) {
        const raw = path.posix.join(path.posix.dirname(file), match[2]);
        const found = parseTop(read(ROOT, raw).replace(/\r\n/g, "\n")).headings;
        for (const section of match[1].matchAll(/`## ([^`]+)`/g)) {
          assert.ok(found.includes(section[1]), `${raw} has no "## ${section[1]}"`);
        }
      }
    }
  }
});

test("a command that hangs is stopped at its time limit and throws", () => {
  const started = Date.now();
  assert.throws(() => runCommand(process.execPath, 500)(["-e", "setTimeout(() => {}, 60000)"]), { code: "ETIMEDOUT" });
  assert.ok(Date.now() - started < 30000);
});

test("a base file read that fails is no missing file, unless the tree has no such path", () => {
  const timedOut = Object.assign(new Error("spawnSync git ETIMEDOUT"), { code: "ETIMEDOUT" });
  const fake = (listed) => (args) => {
    if (args[0] === "merge-base") return "base\n";
    if (args[0] === "show") throw timedOut;
    if (args[0] === "ls-tree") return listed;
    throw new Error(`unexpected git ${args[0]}`);
  };
  const file = "docs/history/github/issues/0001.md";
  assert.throws(() => baseTools(fake(`100644 blob ${SHA("a")}\t${file}\0`), "origin/main").gitShow("base", file), { code: 2 });
  assert.equal(baseTools(fake(""), "origin/main").gitShow("base", file), null);
});

test("a password value that is only a marker the script wrote is no find, so a check after the export passes", () => {
  // The names are built at run time, so that the scan of this file finds no sample.
  const name = ["pass", "word"].join("");
  const key = ["sec", "ret"].join("");
  const once = redact(`${name} = "acme"`, findSensitive(`${name} = "acme"`, ["acme"]));
  assert.equal(once, `${name} = "[removed: private term]"`);
  assert.deepEqual(findSensitive(once, ["acme"]), []);
  assert.deepEqual(findSensitive(`${key} = '[removed: email address]'`), []);
  // A built page escapes the brackets of the marker.
  assert.deepEqual(findSensitive(`${key} = "\\[removed: private term\\]"`), []);
  // A marker with a kind that the script never writes is no marker: its text is still checked.
  assert.equal(findSensitive(`${name} = "[removed: not a kind]"`).length, 1);
  // Only a real marker counts: a value of spaces is still a find, and so is text that goes on
  // right after the closing quote, as it does in a shell.
  assert.equal(findSensitive(`${name} = "        "`).length, 1);
  assert.equal(findSensitive(`${name}="[removed: private term]"rest-of-it`).length, 1);
  assert.deepEqual(findSensitive(`${name}="[removed: private term]"; next`), []);
  // Markdown often puts a backtick or a full stop right after the quote.
  assert.deepEqual(findSensitive(`\`${once}\`.`), []);
});

test("an AWS secret access key is found by its name (also secret_key), with no key id next to it", () => {
  // The sample is built at run time, so that the scan of this file finds no sample.
  const value = ["wJalrXUtnFEMI", "K7MDENG", "bPxRfiCYEXAMPLEKEY"].join("/");
  const name = ["aws", "secret", "access", "key"].join("_");
  const short = ["secret", "key"].join("_");
  for (const text of [`${name} = ${value}`, `${name.toUpperCase()}="${value}"`, `"${name}": "${value}"`, `${short} = "${value}"`]) {
    assert.deepEqual(findSensitive(text).map((find) => find.kind), ["password or key value"], text);
  }
});

// More written forms of a secret. Each sample is built from parts, so that the scan of this file finds none.
const PASS = ["pass", "word"].join("");
const API_KEY = ["api", "key"].join("_");
const SECRET = ["sec", "ret"].join("");
const PWD = ["Pw", "d="].join("");
const BEARER = ["Bear", "er "].join("");
const AUTH = ["Author", "ization"].join("");
const VALUE = ["Zx81kq00", "aa11Bv72"].join("");
const KEY_KIND = "password or key value";
const kindsOf = (text, terms) => findSensitive(text, terms).map((find) => find.kind);
const redacted = (text, terms) => redact(text, findSensitive(text, terms));
const TOK = ["tok", "en"].join("");
const BASIC = ["Ba", "sic "].join("");
const COMMIT = ["05378362cf8aa74cc1ae", "a0b7a0ac05f99458f51e"].join("");
const ID = ["3f9a1b2c", "4d5e", "4a6b", "8c7d", "9e0f1a2b3c4d"].join("-");
const ONE_CASE = ["q7w2m9x4k1v8", "n3b6t5z0r2y9", "c4h1j7d3"].join("");
const base64 = (text) => Buffer.from(text, "latin1").toString("base64");
// Each case is the text before the find, the find, and the text after it.
const assertReplaced = (kind, cases) => {
  for (const [before, value, after = ""] of cases) {
    const cleaned = redacted(before + value + after);
    assert.equal(cleaned, `${before}[removed: ${kind}]${after}`, before + value + after);
    assert.deepEqual(findSensitive(cleaned), [], cleaned);
  }
};

test("a value that looks random is found after more key names", () => {
  assertReplaced(KEY_KIND, [
    ["", `${TOK}=${VALUE}`, " after"],
    ["", `${TOK}: ${VALUE}`, " after"],
    ["", `${TOK.toUpperCase()}="${VALUE}"`, " after"],
    ["", `${["private", "key"].join("_")}: ${VALUE}`],
    ["", `${["access", "key"].join("_")}=${VALUE}`],
    ["", `${["private", "Key"].join("")}: "${VALUE}"`, ","],
    ["my-", `${TOK}: ${VALUE}`],
    ["db", `${["Pass", "word"].join("")}=${VALUE}`],
    ['"db', `${["Pass", "word"].join("")}": "${VALUE}"`, "}"],
    // The kinds of random values: with a mark in it, letters of one case, a prefix, a UUID.
    ["", `${TOK}=Qbzdef1!ghwjkl`],
    ["", `${TOK}: qb12xd34ef56`],
    ["", `${TOK}: QB12XD34EF56==`],
    ["", `${TOK}: glpat-${VALUE}`],
    ["", `${TOK}: ${["9f8c7b6a", "5e4d", "4321", "8765", "123456abcdef"].join("-")}`],
    // Values that are lined up in a column.
    ["", `${TOK}:${" ".repeat(20)}${VALUE}`, " after"],
    ["db", `${["Pass", "word"].join("")} =${" ".repeat(20)}"${VALUE}"`],
    ["", `${["private", "key"].join("_")}${"\t".repeat(4)}=${"\t".repeat(8)}${VALUE}`],
    ["**", `${TOK}:**${" ".repeat(20)}${VALUE}`]
  ]);
});

test("a value that looks random is found with marks around its name", () => {
  assertReplaced(KEY_KIND, [
    ["**", `${API_KEY}**: ${VALUE}`],
    ['"see **', `${API_KEY}**: ${VALUE}`, '"'],
    ["`", `${TOK}\`: \`${VALUE}`, "`"],
    ['"see <', `${API_KEY}>${VALUE}`, '"'],
    ["<", `${API_KEY}>${VALUE}`, `</${API_KEY}>`],
    ["{", `${API_KEY}}: ${VALUE}`],
    ["{{", `${API_KEY}}}: ${VALUE}`],
    ["{{ ", `${TOK} }}: ${VALUE}`],
    ["{ ", `${TOK} }=${VALUE}`],
    ["{{\t", `${TOK}\t}} = ${VALUE}`],
    ['\\"', `${TOK}\\": \\"${VALUE}\\`, '"'] // JSON inside JSON
  ]);
});

test("a value that looks random is found with a sign or a brace before it", () => {
  assertReplaced(KEY_KIND, [
    ["", `${API_KEY}=$${VALUE}!y`],
    ["", `${PASS}: $${VALUE}!`],
    ["", `${API_KEY}=(${VALUE}`, ")"],
    ["", `${API_KEY}={${VALUE}`, "}"],
    ["", `${API_KEY}={{${VALUE}`, "}}"],
    ["", `${API_KEY}={{ ${VALUE}`, " }}"],
    ["", `${TOK}={{  ${VALUE}`, " }}"],
    ["", `${TOK}={{\t\t${VALUE}`, " }}"],
    ["", `${TOK}={  ${VALUE}`, " }"],
    ["", `${TOK}=(  ${VALUE}`, " )"],
    ["", `${TOK}=\${{  ${VALUE}`, " }}"],
    ["{{ ", `${TOK} }}: {{${" ".repeat(20)}${VALUE}`, " }}"]
  ]);
});

test("a key with a hyphen, in braces or after a colon is found", () => {
  assertReplaced(KEY_KIND, [
    ['"use ', `${API_KEY.replace("_", "-")}: ${VALUE}`, '"'],
    ["'x-", `${API_KEY.replace("_", "-")}: ${VALUE}`, "'"],
    ['"see {', `${API_KEY}: ${VALUE}`, '}"'],
    ["", `${SECRET}: "x:${API_KEY}:${VALUE}"`],
    ["{{", `${API_KEY}: ${VALUE}`, "}}"]
  ]);
});

test("a value after a wide key name is replaced to its end, and no further", () => {
  assertReplaced(KEY_KIND, [
    ["", `${TOK}=${VALUE}`, ",timeout=30000"],
    ["f(", `${TOK}=${VALUE}`, ")"],
    ["", `${TOK}: ${VALUE}.`, " Then"],
    ["", `${TOK}=${VALUE}.${"abc-".repeat(1_000)}`, "; x"],
    ["", `${TOK}=${VALUE}.${"abc-".repeat(5_000)}`, "; x"], // longer than the limit
    ["", `${TOK}=${VALUE}.${"abc-".repeat(5_000)}`, ",timeout=30000"],
    ["", `${TOK}="${VALUE} and more"`, ", x"],
    ["", `${TOK}="prefix ${VALUE}"`, " x"],
    ["", `${TOK}="short.${VALUE}"`, " x"],
    ["", `${TOK}: 'a \\' ${VALUE}'`, " x"],
    ["", `${TOK}="${VALUE}`, " cut"],
    // The random part is not the first one.
    ["", `${TOK}=abcdefghijkl.${VALUE}`, " after"],
    ["", `${TOK}=abcdefghijkl.mnop.${VALUE}`, " after"],
    ["", `${TOK}: authentication.${VALUE}.getToken2`, "(user)"],
    // The text after the value makes no path or name of it.
    ["", `${TOK}: ${VALUE.slice(0, 12)}${["Tok", "en"].join("")}:abcdefghijkl`, " after"],
    ["", `${TOK}: ${VALUE.slice(0, 12)}${["Api", "Key"].join("")}:abcdefghijkl`, " after"],
    ["", `${TOK}=${ID}\\part`, " after"],
    ["", `${TOK}=${COMMIT}:/run/x`, " after"],
    ["", `${TOK}: ${COMMIT}\\nhttps://github.com/acme/app`, " after"],
    ["docker run -e ", `${TOK.toUpperCase()}=${COMMIT}\\n/app/start.sh`, " after"],
    ["", `${["private", "Key"].join("")}: ${ID}\\nsrc/a.js`, " after"],
    ["", `${TOK}=${COMMIT}.example.com/x`, " after"],
    ["", `${TOK}=abcdefghijkl.${COMMIT}\\nnext`, " after"],
    ["", `${TOK}=abcdefghijkl.${COMMIT}:rest`, " after"]
  ]);
});

test("a failed value does not hide a real one after it", () => {
  assertReplaced(KEY_KIND, [
    [`${TOK}=pageState2Fallback,`, `${TOK}=${VALUE}`],
    [`${TOK}=aaaaaaaaaaaa:`, `${TOK}=${VALUE}`]
  ]);
  // The quoted text that fails ends at the opening quote of the real value.
  assertReplaced(KEY_KIND, [[`${TOK}: "a `, `${TOK}: "${VALUE} b"`]]);
  // The text in quotes is a find, and the value of the key in it goes on after its end.
  assertReplaced(KEY_KIND, [["", `${TOK}="${VALUE} ${TOK}="${VALUE} b"`]]);
});

test("in JSON inside JSON, a value ends at its own escaped quote", () => {
  for (const quote of ['"', "'"]) {
    const mark = `\\${quote}`;
    const field = (name, value) => `${mark}${name}${mark}: ${mark}${value}${mark}`;
    const next = `, ${field("id", VALUE)}}${quote}`;
    const text = `${quote}{${field(TOK, "x")}${next}`;
    assert.deepEqual(findSensitive(text), [], text);
    assertReplaced(KEY_KIND, [[`${quote}{${mark}`, `${TOK}${mark}: ${mark}${VALUE}\\`, `${quote}${next}`]]);
  }
});

test("an authorization header is found in a table, in HTML, in a hash and with other schemes", () => {
  // Where the scheme and the value stand next to each other, the find keeps the text of the first bearer pattern.
  assertReplaced("bearer token", [
    ["", `${AUTH}: ${TOK} ${VALUE}`, " after"],
    ["", `${AUTH}: ${BEARER}"${VALUE}`, '" after'],
    [`| ${AUTH} | `, `${BEARER}${VALUE}`, " |"],
    [`| \`${AUTH}\` | \``, `${BEARER}${VALUE}`, "` |"],
    [`|${AUTH}|`, `${BEARER}${VALUE}`, "|"],
    [`<td>${AUTH}</td><td>`, `${BEARER}${VALUE}`, "</td>"],
    [`<td class="x">${AUTH}</td> <td class="y"><code>`, `${BEARER}${VALUE}`, "</code></td>"],
    [`"${AUTH}" => "`, `${BEARER}${VALUE}`, '"'],
    ["", `${AUTH}: ${TOK} short.${VALUE}~x`, " after"],
    ["| ", `${AUTH} | **${BEARER.trim()}** ${VALUE}`, " |"],
    ["| ", `${AUTH} | \`${BEARER.trim()}\` _${VALUE}_`, " |"],
    ["| ", `${AUTH} | **${TOK}** \`${VALUE}`, "\` |"],
    ["<td>", `${AUTH}</td><td><strong>${BEARER.trim()}</strong> <code>${VALUE}`, "</code></td>"],
    ['"', `${AUTH}: ${BEARER.trim()} \\"${VALUE}`, '\\""'],
    ["| ", `${AUTH} | ${BEARER.trim()} | ${VALUE}`, " |"],
    [`| _${AUTH}_ | `, `${BEARER}${VALUE}`, " |"],
    ["| __", `${AUTH}__ | __${BEARER.trim()}__ | ${VALUE}`, " |"],
    ['"', `${AUTH}": ["${BEARER.trim()}", "${VALUE}`, '"]'],
    [`<b>${AUTH}</b>: <b>${BEARER.trim()}</b>\n  `, `<code>${VALUE}`, "</code>"],
    // A space of HTML, and a tag on more than one line.
    ["", `${AUTH}:&nbsp;${BEARER.trim()}&nbsp;${VALUE}`, "&nbsp;"],
    [`<td>${AUTH}&#160;</td>\n`, `<td>&#xA0;${BEARER.trim()}&#X20;${VALUE}`, "</td>"],
    [`<td\n>${AUTH}</td\n><td\r\n  class="a"\r\n  id="b">${BEARER.trim()} <code\n`, `>${VALUE}`, "</code>"],
    // The name in a header row.
    [`<tr><th>${AUTH}</th></tr>\n<tr><td>`, `${BEARER}${VALUE}`, "</td></tr>"],
    [`<h3>${AUTH}</h3>\n<p>`, `${BEARER}${VALUE}`, "</p>"],
    [`<td>\n${AUTH}\n${" ".repeat(26)}</td>\n<td>${BEARER.trim()}\n${" ".repeat(26)}`, `<b>${VALUE}`, "</b>"]
  ]);
  assertReplaced(KEY_KIND, [
    ["", `${AUTH}: ${BASIC}${base64("user:pass")}`, " after"], // no `=` at the end
    ["", `${AUTH}: ${BASIC}${base64("user:hunter2")}`, " after"], // one or two `=` at the end
    ["", `${AUTH}: ${BASIC}${base64("user:hunter2!x")}`, " after"],
    // A password of signs only.
    ["", `${AUTH}: ${BASIC}${base64("admin:!@#$")}`, " after"],
    ["", `${AUTH}: ${BASIC}${base64("admin:!@#$%^&*")}`, " after"],
    ["", `${AUTH}: ${BASIC}${base64("alice:!@#%^_+-=~")}`, " after"],
    ["", `${AUTH}: ${BASIC}${Buffer.from("user:p\u00e4ssword").toString("base64")}`, " after"],
    ["", `${AUTH}: ${BASIC}${base64(`:${ONE_CASE}`)}`, " after"], // no name, as in Azure DevOps
    ["", `${AUTH}: ${BASIC}${base64(`${ONE_CASE}:`)}`, " after"], // a key as the name, with no password
    ["", `${AUTH}: ${BASIC}${base64("user:pass\n")}`, " after"], // from `echo`
    ["", `${AUTH}: ${BASIC}${base64("user:pass\r\n")}`, " after"],
    ["", `${AUTH}: ${BASIC}${" ".repeat(26)}${base64("user:pass")}`, " after"],
    ["| ", `${AUTH} | ${BASIC}| ${base64("user:pass")}`, " |"],
    ["| ", `${AUTH} | ${BASIC}| ${base64("u:p")}`, " |"],
    ["", `${AUTH}:\u00a0${BASIC.trim()}\u00a0${base64("user:pass")}`, " after"],
    ["<td>", `${AUTH}</td><td>${BASIC.trim()}&#32;${base64("user:pass")}`, "</td>"],
    [`<td>${AUTH}</td><td\n  class="a"\n  `, `id="b">${BASIC}${base64("user:pass")}`, "</td>"],
    [`<td>${AUTH}</td>\r\n<td><b>${BASIC.trim()}</b>\r\n  `, `<code>${base64("user:pass")}`, "</code></td>"],
    ["| ", `${AUTH} | ${BASIC}${base64("user:pass")}`, " |"],
    ["| ", `${AUTH} | **${BASIC.trim()}** \`${base64("user:pass")}`, "\` |"],
    ["<td>", `${AUTH}</td><td><b>${BASIC.trim()}</b> <code>${base64("user:pass")}`, "</code></td>"],
    ["<td>", `${AUTH}</td><td>${BASIC}${base64("user:pass")}`, "</td>"],
    ['"', `${AUTH}" => "${BASIC}${base64("user:pass")}`, '"']
  ]);
});

test("a Basic value counts only when it is base64 of a name and a password", () => {
  const failed = {
    "bad base64": `${base64("user:pass")}A`,
    "bytes that are no text": base64("us\xff:\x00\x01pass"),
    "a control character": base64("user:\x01pass"),
    "a line break in the text": base64("user:pa\nss"),
    "two line breaks at the end": base64("user:pass\n\n"),
    "no colon": base64("username"),
    "no name and a short password": base64(":hunter2"),
    "a plain word": "authentication1",
    // These read as a name and a colon.
    "a number": "0646",
    "a long number": "24462446",
    "a code": "04E6",
    "a short name with no password": base64("Username:"),
    "a short password of signs": base64("admin:!@#"),
    "a word that reads as a sign after the colon": "eDot"
  };
  for (const [name, value] of Object.entries(failed)) {
    const text = `${AUTH}: ${BASIC}${value}`;
    assert.deepEqual(findSensitive(text), [], name);
    assertReplaced(KEY_KIND, [[`${text} `, `${AUTH}: ${BASIC}${base64("user:pass")}`]]);
  }
  // The word that fails is the header name of the real value.
  assertReplaced(KEY_KIND, [[`${AUTH}: ${BASIC}`, `${AUTH}: ${BASIC}${base64("user:pass")}`]]);
});

test("names in code, templates and prose after a wide key name are no find", () => {
  for (const text of [
    `const ${TOK} = OAuth2AccessToken;`,
    `const ${TOK} = oauth2AccessTokenV2;`,
    `${TOK}: Build20261115Notes`,
    `${TOK} = pageState2Fallback`,
    `${TOK}: pageState2Fallback!`,
    `${TOK}: Deployment2026!`,
    `${TOK}=$(getOAuth2AccessTokenV2)`,
    `${TOK}: "see oauth2AccessTokenV2 in tests/history-2026.test.mjs"`,
    `${TOK} = page.next_token2`,
    `${TOK}: getToken(Abc123Def456)`,
    `${TOK}: Abc123Def456(x)`,
    `${TOK}: Abc123Def456==(x)`,
    `${PASS}={{ dbPasswordV2 }}`,
    `${TOK}=$dbPasswordV2`,
    `${PASS}: "correct horse battery"`,
    `${TOK}: history-2026-11-15-notes`,
    `${TOK}=path/to/cache-v2/Files`,
    `${TOK} = response2Data.accessTokenV2.value`,
    `${TOK} = Response2Data.value`,
    `${TOK} = configuration.oauth2Settings.base64Key;`,
    `${TOK}: configuration.x509Certs[0].Utf8Name`,
    `${TOK} = authenticationClient.getToken2(user)`,
    `${TOK} = authenticationClient.${VALUE}(user)`, // the name of a call
    `{{ ${TOK} }}: {{  value }}`,
    `{{ ${TOK} }} = {{ pageState2Fallback }}`,
    `${AUTH} ${TOK} OAuth2AccessToken`,
    `${AUTH} ${TOK} ${VALUE}`, // no separator after the header name
    `${AUTH}: ${TOK} YOUR_ACCESS_TOKEN`,
    `| ${AUTH} | The ${TOK} of the user, sent with each request |`,
    `| ${AUTH} | **${BEARER.trim()}** authentication-scheme-of-2026 |`,
    `| ${AUTH} | **${BASIC.trim()}** \`authentication\` |`,
    `| ${AUTH} | ${BEARER.trim()}${VALUE} |`, // nothing after the scheme
    `| ${AUTH} | ${BEARER.trim()} | ${BASIC.trim()} | OAuth2 with PKCE and Es256 |`,
    // The end of a row or a block between the scheme and the text.
    ...["tr", "p", "li", "div", "table", "h2", "LI"].map((tag) => `<${tag}>${AUTH}: ${BEARER.trim()}</${tag}>\n<${tag}>${COMMIT}</${tag}>`),
    `<tr><td>${AUTH}</td><td>${BASIC.trim()}</td></tr>\n<tr><td>${base64("user:pass")}</td></tr>`,
    `${AUTH}: ${BASIC.trim()}, 2446 calls`,
    `${AUTH}\n: ${BEARER.trim()}\n${VALUE}`, // a line break with no tag next to it
    ["", "mnt", "c", "Users", "runner"].join("/")
  ]) {
    assert.deepEqual(findSensitive(text), [], text);
  }
});

test("a random value with a space, a hyphen or a line break before or in it is found", () => {
  assertReplaced(KEY_KIND, [
    ["db", `${["Tok", "en"].join("")}=" ${VALUE}"`],
    ["", `${TOK}: ${["Ab1x9Qz7", "Kp3Lm5Xy"].join("-")}`],
    ["db", `${["Pass", "word"].join("")}=${["aB3dE5f", "G7hJ9kL"].join("")}`],
    ["my-", `${TOK}={{ ${["Xk9mQ2p", "L7wR4tZ"].join("")}`, " }}"],
    ["", `${["private", "key"].join("_")}: ${["Xk9mQ2p", "L7wR4t+Z8vaB3dE", "xQ"].join("/")}`],
    ["db", `${["Pass", "word"].join("")}=${["Xk9m", "Q2pL7#wR4tZ8v"].join("@")}`],
    ["", `${AUTH}: ${BASIC}${base64("u:p")}`],
    // In a path only a UUID and a hash are no secret, and outside a path both are.
    ["", `${TOK}: "https://x.io/hook/${ONE_CASE}"`],
    ["", `${TOK}: acme/${ONE_CASE}`],
    ["", `${TOK}: "https://x.io/hook/${VALUE}"`],
    ["", `${TOK}: ${ID}`],
    ["", `${TOK}: ${COMMIT}`],
    ["", `${TOK}: "see docs/a.md, ${ID}"`],
    ['"{\\"', `${TOK}\\": \\"${ID}\\`, '"}"'],
    ["", `${TOK}: "${COMMIT}\\n"`],
    // In the query of a link and in a connection string, a hash and a UUID are a value.
    ["", `${TOK}: "https://x.io/cb?key=${COMMIT}"`],
    ["", `${TOK}: "https://x.io/cb?a=1&key=${ID}&b=2"`],
    ["", `${TOK}: "Server=tcp://x.io,1433;Key=${COMMIT}"`],
    // A written line break or tab makes no path.
    ["", `${TOK}: "${COMMIT}\\nnext"`],
    ["", `${TOK}: "first\\r\\n${COMMIT}"`],
    ["", `${TOK}: "${ID}\\nsee docs/a.md"`],
    ["", `${TOK}: "run_id=${ID}"`],
    ["", `${TOK}: "Server=tcp://x.io,1433;Key=${ID}"`],
    ["", `${TOK}: "key:\\n${COMMIT}"`],
    ['{"b":"', `${TOK}: '${ID}\\tabc'`, '"}'],
    ["", `${TOK}: "${COMMIT}\\nexample.com"`],
    ["", `${TOK}: "${ID}\\nconfig.json"`],
    ["db", `${["Pass", "word"].join("")}: "${ID}\\nHOST=example.com"`],
    // A link or a path in the next field makes no path of the value.
    ["", `${TOK}: "KEY=${COMMIT}\\nURL=https://x.io"`],
    ["", `${TOK}: "URL=https://x.io\\r\\nkey=${COMMIT}"`],
    ["", `${TOK}: "${COMMIT}\\tDIR=C:\\data"`],
    ["", `${TOK}: "url=https://x.io|key=${ID}"`],
    // Marks that no list or path has, so the groups between them can be short.
    ["", `${TOK}: "${["Xk9", "mQ2", "pL7", "wR4", "tZ8vaB"].join("!")}"`],
    ["", `${TOK}: ${["Xk9m", "Q2p-L7", "wR4+tZ", "8vaB"].join("^")}`]
  ]);
  assertReplaced("bearer token", [
    [`| ${AUTH} | `, `${BEARER}${["Xk9mQ2p", "L7wR4tZ8v_aB3dE"].join("-")}`, " |"],
    [`<td>\n  ${AUTH}\n</td>\n<td>\n  `, `${BEARER}${VALUE}`, "\n</td>"],
    [`<td>${AUTH}</td>\r\n\r\n<td>\r\n${" ".repeat(18)}<code>`, `${BEARER}${VALUE}`, "</code>"],
    [`<th>${AUTH}</th>\n\n<td>`, `${BEARER}${VALUE}`, "</td>"],
    [`<th>${AUTH}</th> \n<td>`, `${BEARER}${VALUE}`, "</td>"],
    ...["\n", "\r\n"].map((end) => [`<tr>${end}  <td>${AUTH}</td>${end}  <td>`, `${BEARER}${VALUE}`, `</td>${end}</tr>`])
  ]);
});

test("paths, names, samples and dates after a wide key name are no find", () => {
  for (const text of [
    `${["private", "key"].join("_")}: certs/Dev1/Key.pem`,
    `${TOK}=src/Api/V2/User`,
    `${TOK}: ~/Projects/App2`,
    `${TOK}: tests/History#L123`,
    `${TOK}: @acme/OAuth2Client`,
    `"${TOK}": "https://example.com/Path/To2"`,
    // The public id of a .NET library.
    `${["PublicKey", "Token"].join("")}=${["b03f5f7f", "11d50a3a"].join("")}`,
    `${["publicKey", "Token"].join("")}="${["31bf3856", "ad364e35"].join("")}"`,
    `${TOK} = utf8ToB64Str;`,
    `${TOK}: x509CertV3Ext2`,
    `${TOK}: ${["abc123", "def456", "ghi789"].join("")}`,
    `${TOK}=${["a1b2c3", "d4e5f6"].join("")}`,
    `${TOK}: ${["00000000", "0000", "0000", "0000", "000000000000"].join("-")}`,
    `${TOK}: ${["12345678", "1234", "1234", "1234", "123456789012"].join("-")}`,
    `${TOK}: Bugfix-122-Find-Missed-Forms`,
    `${TOK}: history-2026-11-15-Notes`,
    `${TOK}: Win10-X64-Vs17-R2-Build9`,
    `${TOK}: Release1-X64-Vs17-R2-Build9`,
    `${TOK}: Win10X64-Build9Rc2`,
    `${TOK}: iPhone15-Ios17B2C`,
    `${TOK}: E2E3Tests-Phase2Run`,
    `"${TOK}": "node20-Win10X64-Build9"`,
    `const ${TOK} = base64ToUtf8String;`,
    `${TOK} = base64Url2Utf8Str16;`,
    `${TOK}: useMd5B64V2Hash1`,
    `${TOK}: 'x509CertV3Ext2'`,
    `${TOK}: src/a/${["3f9a1b", "2c4d5e"].join("")}.js`,
    `${TOK}: ${["a1b2c3d4", "e5f6", "7890", "abcd", "ef1234567890"].join("-")}`,
    `${TOK}: ${["a1b2c3d4e5", "f6a7b8c9d0"].join("")}`,
    `${TOK}=${"a1b2c3d4e5f6".repeat(2)}`,
    `${TOK}: ${["1a2b3c4d5e", "6f7a8b9c0d"].join("")}`,
    // The name of a file and a commit, in a path or a link.
    `"${TOK}": "https://github.com/acme/app/blob/${COMMIT}/README.md"`,
    `${TOK}: acme/app/blob/${COMMIT}/src/App.ts`,
    `"${TOK}": "/static/js/main.${COMMIT}.js"`,
    `${["private", "key"].join("_")}: /var/lib/keys/${ID}.pem`,
    `${["private", "key"].join("_")}: "C:\\ProgramData\\keys\\${COMMIT.slice(0, 12)}.pem"`,
    `${["private", "key"].join("_")}: "C:\\\\ProgramData\\\\keys\\\\${ID}.pem"`,
    `${TOK}: ghcr.io/acme/app@sha256:${COMMIT}`,
    `${TOK}: my-registry-host.example.com/acme/app@sha256:${COMMIT}`,
    `${TOK}=my-service-host.eu-west-1.example.com:8443`,
    // A hash or a UUID after a dot, in a path that goes on after it.
    `${["private", "key"].join("_")}: certificates.${["3f9a1c", "0b7e5d"].join("")}\\keys\\a.pem`,
    `${["private", "key"].join("_")}: CompanyProduct.${ID}\\keys\\a.pem`,
    `${["private", "key"].join("_")}: CompanyProduct.${ID}\\Nginx\\a.pem`,
    `${TOK}: my-registry-host.${COMMIT}:8443/acme/app`,
    // A query or a next field after a value that is no secret.
    `${TOK}: /api/v1/events?trace_id=${COMMIT}`,
    `${TOK}: acme/callback?key=${COMMIT}`,
    `${TOK}=YOUR_ACCESS_TOKEN&client_id=${ID}`,
    `${TOK}=YOUR_ACCESS_TOKEN&user_id=${ID}&x=1`,
    `${TOK.toUpperCase()}=changeme-please\\nIMAGE_ID=${COMMIT}`,
    `${TOK}: YOUR_TOKEN_HERE\\n${COMMIT} fix`,
    `${["private", "key"].join("_")}=certificates.d/Dev1/Key.pem`,
    `"${TOK}": "https%3A%2F%2Fgithub.com%2Facme%2Fapp%2Fblob%2F${COMMIT}"`,
    // Also with a letter or a digit next to it.
    `${TOK}: "https://x.io/a/v${COMMIT}"`,
    `${TOK}: "https://x.io/img/${COMMIT}w200.png"`,
    `${TOK}: "https://github.com/a/b/pull/12/files#diff-${COMMIT}${COMMIT.slice(0, 24)}R12"`,
    `${TOK}: "/var/lib/keys/file${ID}w200.pem"`,
    `${["private", "key"].join("_")}: "C:\\new\\${COMMIT}.pem"`,
    `${["private", "key"].join("_")}: "keys\\Nginx\\${COMMIT}.pem"`,
    `${["private", "key"].join("_")}: ".\\${TOK}-${ID}.json"`,
    `${["private", "key"].join("_")}: ".\\\\${TOK}-${ID}.json"`,
    `${["private", "key"].join("_")}: "keys\\new-${COMMIT}.pem"`,
    `${TOK}: "logs\\run-${ID}.log"`,
    // Here `\r` is the start of a folder name.
    `${TOK}: "C:\\data\\run=${ID}"`,
    `${TOK}: "data\\lake\\run=${ID}"`,
    `${TOK}: "logs\\run=${ID}.log"`,
    `${TOK}: "see https://x.io/a/${COMMIT}\\nURL=https://x.io/b/${ID}"`,
    `${TOK}: "https://x.io/a/${COMMIT}|https://x.io/b/${ID}"`,
    `${TOK}:${" ".repeat(20)}see the docs for Sha256`,
    `| ${TOK}:${" ".repeat(20)}| name of the Response2Data |`,
    `${TOK}:${" ".repeat(20)}\n${VALUE}`,
    // A `=` is a part of a path.
    `${TOK}: "s3://bucket/run_id=${ID}"`,
    `${TOK}: "s3://bucket/date=2026/run=${COMMIT}.parquet"`,
    `${TOK}: "/cache/key=${COMMIT}"`,
    // Lists of short codes.
    `${TOK}: "Node20@Win11-X64-Es2022"`,
    `${TOK}: "1920x1080@60Hz-H264"`,
    `${TOK}: "Ctrl+Shift+F12~Cmd+F5"`,
    `${TOK}: "Mp3~Mp4-H264-Aac2"`,
    `${TOK}: "spec.md#Fr1-Fr2-Sc3-Us4"`,
    `${TOK}: "PR#122-PR#123-Fix4"`,
    `${TOK}: RS256/ES256/HS256-Jwt`,
    `${TOK}=Hs256/Hs384/Hs512`,
    `${TOK}: "x64/arm64/x86-Win10"`,
    `${TOK}: "Ctrl+Shift+F12/Cmd+F5"`,
    `${TOK}: "Q1/Q2/Q3/Q4-2026-Plan"`,
    `${TOK}: "HS256-Jwt-RS256-Es384"`,
    `${TOK}: ${["Xk9mQ2", "pL7wR4", "tZ8vaB"].join("-")}`, // reads as a list of versions
    `${TOK}: "%7B%22id%22%3A%22abc%22%7D"`,
    // A string that ends after the name, in prose.
    `the check of "${TOK}:" in ${COMMIT} and "${SECRET}" too`,
    `"${TOK}=" was added in ${COMMIT}, "x"`,
    `| ${AUTH} | ${BASIC}Only |`,
    `${AUTH}: ${BASIC}Only`
  ]) {
    assert.deepEqual(findSensitive(text), [], text);
  }
});

const NONE = (texts) => texts.forEach((text) => assert.deepEqual(findSensitive(text), [], text));
const KEY = ["private", "key"].join("_");

test("a random value with a mark in it is found, and a next field, an entity and code are not", () => {
  const [one, two] = [["Xk9m", "Q2"].join(""), ["vL7pR4", "tW8zB3nJ"].join("")];
  const letters = ["xKqvTz", "RbWnPdLmSg42"].join("");
  assertReplaced(KEY_KIND, [
    ...["&", "*", "$"].flatMap((mark) => [
      ["", `${TOK}=${one}${mark}${two}`, " after"],
      ["", `${KEY}: ${one}${mark}${two}`, "; x"],
      ["", `${TOK}=${VALUE}${mark}${one}`, " after"]
    ]),
    ["", `${TOK}=${VALUE}`, `&trace_id=${COMMIT} after`],
    ["", `${TOK}=${VALUE}`, "&amp;x=1"],
    // Also after the dots, and in a value that is longer than the limit.
    ...["&x=1", "&amp;x=1", "&filter[status]=x", "&filter%5Bstatus%5D=x", "&#38;x", "&#x26;x"].flatMap((next) => [`.${VALUE}`, `.${"abc-".repeat(5_000)}`, "-abc".repeat(5_000)].map((rest) => ["", `${TOK}=${VALUE}${rest}`, next])),
    // With no value after its `=`, or with another name before the `;`, it is the end of the value.
    ["", `${TOK}=${VALUE}&tW8zB3nJ=`, " after"],
    ["", `${TOK}=${VALUE}&tW8zB3nJ==`, " after"],
    ["", `${TOK}=${VALUE}.x&tW8zB3nJ=`, "; x"],
    ["", `${TOK}=${VALUE}&tWzBnJ`, "; x"],
    // Only after a `&` can a next field or an entity stand.
    ...["*", "$"].flatMap((mark) => [
      ["", `${TOK}=a${mark}${letters}`, "; x"],
      ["", `${TOK}: ${one}${mark}${two}=`, " after"]
    ]),
    // The path after the mark makes no path of the value.
    ...["*", "$"].map((mark) => ["", `${TOK}=${COMMIT}${mark}a/b`, " after"]),
    // In quotes, the short parts are also read as one.
    ...["&", "*"].map((mark) => ["", `${TOK}="${["Xk9", "mQ2", "pL7", "wR4", "tZ8vaB"].join(mark)}"`, " after"])
  ]);
  NONE([
    `${TOK}=abc&trace_id=${COMMIT}`,
    `${TOK}=pageState2Fallback&trace_id=${COMMIT}`,
    `${TOK}=pageState2Fallback&amp;id=${COMMIT}`,
    `${TOK} = tokenFlags2Value&0x9e3779b97f4a7c15`,
    `${TOK} = tokenFlags2Value*0x9e3779b97f4a7c15`,
    `${TOK}=a*b*c*d*e*f*g*h2J`, // only short parts
    `${TOK}: a1*B2*c3*D4*e5*F6`,
    `${TOK}=$HOME2Path$Other3Name`,
    `${TOK} = firstLength2*secondLength3*getSize4(x)`,
    `${TOK}: "src/**/*.test2.mjs"`,
    `${TOK}: "pageState*nextPage&userName"`,
    `${TOK}: "Release2&Build"`,
    `${TOK}: "Test2*Runner.js"`,
    `${TOK}: "Build2*&Release3*"`,
    `${TOK}: "RS256&ES256&PS256a"`,
    `${TOK}: "RS256&256&PS256a"`,
    `${TOK}: "RS256*ES384*PS512x"`,
    `${TOK}: "Ctrl2&Alt3&Del4&F5x"`,
    `${TOK}: "firstName2&lastName3"`,
    // A value in the query of a link looks the same as an id.
    `${TOK}: https://x.io/a?code=${COMMIT}`,
    `${TOK}: https://x.io/a?commit=${VALUE}`
  ]);
});

test("a random value is found after the signs of code and in a YAML text block", () => {
  assertReplaced(KEY_KIND, [
    ["", `${TOK} := ${VALUE}`, " after"],
    ["", `${TOK} := "${VALUE}"`, " after"],
    ["", `${TOK} => ${VALUE}`, " after"],
    ["'", `${TOK}' => '${VALUE}'`, ","],
    ["const ", `${TOK}: string = "${VALUE}"`, ";"],
    ["", `${TOK}?: string = '${VALUE}'`, ";"],
    ["let ", `${TOK}: string | undefined = "${VALUE}"`, ";"],
    ["let ", `${TOK}: Array<string>|null = "${VALUE}"`, ";"],
    ["def f(", `${TOK}: str = ${VALUE}`, "):"],
    ["", `${TOK}:string="${VALUE}"`, " after"],
    ["", `${TOK}: Optional[str] = "${VALUE}"`],
    ["", `${TOK}: Annotated[Optional[str]] = "${VALUE}"`],
    ["char ", `${TOK}: char[64] = "${VALUE}"`, ";"],
    // Before a value in quotes, each name of a type counts.
    ...["SecretString", "Token | null", "number | string", "Final", "models.Token<string>", "a | b | c | d"].map((type) => ["", `${TOK}: ${type} = "${VALUE}"`, " after"]),
    ["", `${TOK}: Final = \`${VALUE}`, "`;"],
    // A mark or a short word of Rust, Go, Kotlin or C# can stand around the type.
    ...["&str", "&'static str"].map((type) => ["const ", `${TOK.toUpperCase()}: ${type} = "${VALUE}"`, ";"]),
    ["", `${TOK}: *string = "${VALUE}"`, " after"],
    ["val ", `${TOK}: String? = "${VALUE}"`, " after"],
    ...["string", "str", "str | None"].map((type) => ["", `${TOK}: ${type} = ${VALUE}`, " after"]),
    // Here the text at the place of the type is the value.
    ["", `${TOK}: ${VALUE}`, " = pageStateFallback after"],
    ["", `${TOK}: ${VALUE} = "pageStateFallback"`, " after"],
    ["", `${TOK}: null|${VALUE} = "x"`, " after"],
    ...["|", ">", "|-", ">+", "|2", "|2-", ">-2", "| "].map((sign) => [`${TOK}: ${sign}\n  `, VALUE, "\nnext: x"]),
    [`${TOK}: |\r\n\t`, VALUE, "\r\nnext: x"],
    ...["\n", "\r\n"].map((end) => [`${TOK}: |- # note${end}  `, VALUE, `${end}next: x`]),
    [`${TOK}: |\n  `, `${VALUE}:x`, "\nnext: x"],
    // Empty lines before the first line.
    ...["\n", "\r\n", "  \n", "\t\r\n", "\n".repeat(10)].map((lines) => [`${PASS}: |\n${lines}  `, VALUE, "\nnext: x"])
  ]);
  NONE([
    `${TOK} := getToken2FromStore(x)`,
    `(${TOK}) => base64ToUtf8String(${TOK})`,
    `${TOK} => ${TOK}.replaceAll2Things(x)`,
    `if (${TOK} => ${TOK}.length > 12)`,
    `${TOK} == otherToken2Value`,
    `${TOK}: string == ${VALUE}`,
    `${TOK}: string => ${VALUE}`,
    `${TOK}: string = process.env.API2TokenName`,
    `${TOK}: Sha256Hash = createHash2(x)`,
    `${TOK}: Map<string, Sha256Value> = new Map()`,
    // Only a type counts there.
    `${TOK}: commit=${COMMIT}`,
    `${TOK}: sha256=${COMMIT}`,
    `${TOK}: id = ${COMMIT}`,
    `${TOK}: textId = ${COMMIT}`,
    ...["commit", "sha256", "SHA1", "hash", "id", "rev", "ref", "md5", "digest", "checksum"].map((label) => `${TOK}: ${label} = "${COMMIT}"`),
    ...["etag", "version", "trace_id", "headSha", "commitHash", "string.id"].map((label) => `${TOK}: ${label} = "${COMMIT}"`),
    `invalid ${TOK}: request_id="${COMMIT}"`,
    // A log field has no space before the `=`.
    ...["session", "revision", "request"].map((field) => `invalid ${TOK}: ${field}="${COMMIT}"`),
    `${TOK}: fingerprint = "SHA256:${[VALUE, VALUE, VALUE].join("").slice(0, 43)}"`,
    `${TOK}: certificate_fingerprint = "${COMMIT}"`,
    `${["api", "key"].join("_")}: commit_sha="${COMMIT}"`,
    ...["text=", "null = ", "text.sha=", "string.id="].map((label) => `${TOK}: ${label}${COMMIT}`),
    `${TOK}: |- # commit ${COMMIT}\n  see the note`,
    `${TOK}: |-#note\n  ${COMMIT}`, // no comment
    `${TOK}: |\n  see commit ${COMMIT}`,
    `${TOK}: |\n${COMMIT}`, // no space before it
    `${TOK}: |\n  ${COMMIT}: x`, // the next key
    `${TOK}: |\n  ${COMMIT} : x`,
    `${TOK}: >-\n    ${COMMIT}:\n      x: 1`,
    ...["\n", "  \n", "\r\n"].flatMap((line) => [`next: ${VALUE}`, `${COMMIT}: x`, `  next: ${VALUE}`, `  ${COMMIT}: x`].map((next) => `${PASS}: |\n${line}${next}`)),
    `| ${TOK}: |\n| ${COMMIT} |`
  ]);
});

test("a random value is found in brackets, and after a name with spaces or tags before its marks", () => {
  assertReplaced(KEY_KIND, [
    ["", `${TOK}=("${VALUE}"`, ")"],
    ["", `${TOK}: ["${VALUE}"`, "]"],
    ["", `${TOK}: [ '${VALUE}'`, " ]"],
    ["", `${TOK}=[["${VALUE}"`, "]]"],
    ["", `${TOK}: [${VALUE}`, "]"],
    ["[", `${TOK}: ${VALUE}`, "](https://x.io)"],
    ["", `${TOK}: [ ${VALUE}`, " ]"],
    ['"', `${TOK} ": "${VALUE}"`, ","],
    ["`", `${TOK} \`: ${VALUE}`, " after"],
    ["**", `${TOK} **: ${VALUE}`, " after"],
    ["<", `${TOK} >${VALUE}`, "</x>"],
    ["<my-", `${TOK} >${VALUE}`, "</x>"],
    ["<", `${TOK}>${VALUE}`, `</${TOK}>`],
    ["</", `${TOK}>${VALUE}`, " after"],
    ...[">>", ">=", ">"].map((sign) => ["", `${TOK}${sign}${COMMIT}`, " after"]),
    ["((", `${TOK} ) ): ${VALUE}`, " after"],
    ["<b>", `${TOK}</b>: ${VALUE}`, " after"],
    ["<b><code>", `${TOK} </code> </b> = ${VALUE}`, " after"]
  ]);
  NONE([
    `${TOK}: [${COMMIT}](https://github.com/x/y/commit/${COMMIT})`,
    `${TOK}: ([v2.${COMMIT}](https://github.com/x/y/commit/${COMMIT}))`,
    `${TOK}: [Sha256HashOfToken]`,
    `${TOK} = [firstToken2Name, second]`,
    `"${TOK}": ["base64ToUtf8String", "x"]`,
    `${TOK}: { type: "string", pattern: "[A-Za-z0-9]{12,}" }`,
    `**${TOK}** : the first of 32 words`,
    `- \`${TOK}\` : \`base64ToUtf8String\``,
    `<b>${TOK} </b>: see base64ToUtf8String`,
    `(the ${TOK} ) ${COMMIT}`, // no sign
    `if (${TOK} > ${COMMIT})`,
    `if (${TOK} >= ${COMMIT})`,
    `${TOK} >> ${COMMIT}`,
    `<b>${TOK}</b> ${COMMIT}`,
    `<td>${TOK}</td> ${COMMIT}`,
    // The text of a link.
    `${TOK}: ["${VALUE}"](https://x.io)`,
    `${TOK}: ['${VALUE}'](https://x.io)`,
    `${TOK}: ( ["${VALUE}"](https://x.io)`,
    `${TOK}: [${COMMIT} ${"more words ".repeat(23)}](https://x.io)`,
    `${TOK}: [${COMMIT}][commit]`,
    `${TOK}: ["${VALUE}"][ref]`
  ]);
});

test("a Basic header in Latin-1 is found, and other bytes that are no UTF-8 are not", () => {
  const header = `${AUTH}: ${BASIC}`;
  assertReplaced(KEY_KIND, ["user:p\u00e4ssword", "k\u00e4the:pass", "j\u00f6rg:\u00fc\u00dfw0rd!", "user:p\u00e4ss\n"].map((login) => ["", header + base64(login), " after"]));
  NONE(["user:p\u00e4ss\u0085x", "us\u00a0r:p\u00e4ss", "p\u00e4ssword"].map((text) => header + base64(text)));
});

test("a home folder path with a small users is found after a drive only", () => {
  const users = ["users", "janedoe"].join("/");
  assertReplaced("home folder path", [
    ["in ", ["C:", "users", "janedoe"].join("\\"), "\\work"],
    ["in ", ["D:", "users", "janedoe"].join("\\"), "\\work"],
    ['"', ["c:", "users", "janedoe"].join("\\\\"), '\\\\work"'],
    ...["c:/", "/c/", "/mnt/c/", "/mnt/d/", "//wsl$/Ubuntu/mnt/c/"].map((drive) => ["in ", drive + users, "/work"])
  ]);
  // A folder with a capital or `home` counts after each letter.
  assertReplaced("home folder path", ["Users", "home"].map((folder) => ["in ", ["/d", folder, "janedoe"].join("/"), "/work"]));
  // Before a second home folder, a small `users` starts no find.
  const homes = [["", "home", "janedoe"], ["", "Users", "janedoe"], ["", "mnt", "c", "Users", "janedoe"], ["C:", "Users", "janedoe"]];
  assertReplaced("home folder path", homes.map((home) => [["c:", "users", ""].join("/"), home.join("/"), "/work"]));
  // With one slash between them, `home` is the name.
  assertReplaced("home folder path", [["in ", ["c:", "users", "home"].join("/"), "/work"]]);
  NONE([
    ...["/", "path:/", "GET:/", "GET /", "/api/", "/api/c/", "https://x.io/", "https://x.io/c1/", "https://x.io/c/"].map((start) => start + users),
    ["c:", "users", "runner"].join("/"),
    ["c:", "users", "", "home", "<name>"].join("/"),
    // One letter is a drive in Git Bash, but most often a part of a web address.
    ...["curl /a/", "${base}/v/", "(/v/"].map((start) => start + users)
  ]);
});

test("a marker of the script makes no find of the text after it", () => {
  const hash = "4e7b4a0c1d".repeat(4);
  for (const { kind } of PATTERNS) {
    const text = `[removed: ${kind}]: ${hash}`;
    assert.deepEqual(findSensitive(text), [], text);
  }
  for (const home of [["", "home", "janedoe"].join("/"), ["C:", "Users", "janedoe"].join("\\")]) {
    const cleaned = redacted(`${TOK}="${home} ${VALUE}"`);
    assert.ok(cleaned.includes("[removed: "), cleaned);
    assert.deepEqual(findSensitive(cleaned), [], cleaned);
  }
  // In a path a marker is a part of the path.
  for (const { kind } of PATTERNS) {
    for (const text of [`ghcr.io/acme/[removed: ${kind}]@sha256:${hash}`, `https://x.io/[removed: ${kind}]-${ID}`]) {
      assert.deepEqual(findSensitive(`${TOK}: "${text}"`), [], text);
    }
  }
  // It adds no letter to a list of short codes.
  for (const { kind } of PATTERNS) {
    for (const text of [`[removed: ${kind}]@PRD1-DB2-K8S3-EU4`, `PRD1-DB2#K8S3-EU4-[removed: ${kind}]`, `PRD1!DB2-K8S3-EU4-[removed: ${kind}]`]) {
      assert.deepEqual(findSensitive(`${TOK}: "${text}"`), [], text);
    }
  }
  // Any other marker hides nothing after it.
  for (const { kind } of PATTERNS.filter((pattern) => pattern.kind !== "home folder path")) {
    assertReplaced(KEY_KIND, [["", `${TOK}: "[removed: ${kind}] ${VALUE}"`]]);
  }
});

const WSL_HOMES = [
  ["", "mnt", "c", "Users", "janedoe"].join("/"),
  ["", "", "wsl.localhost", "Ubuntu", "mnt", "c", "Users", "janedoe"].join("\\"),
  ["", "", "wsl$", "Ubuntu", "mnt", "c", "Users", "janedoe"].join("/"),
  ...["\\", "\\\\"].flatMap((slash) =>
    ["wsl$", "wsl.localhost", "WSL.LOCALHOST"].map((host) => slash + ["", host, "Ubuntu-24.04", "home", "janedoe"].join(slash))
  )
];

test("a home folder path of WSL is found in both spellings", () => {
  assertReplaced("home folder path", WSL_HOMES.map((home) => ["in ", home, `${home[0]}work`]));
  assert.ok(WSL_HOMES.every((home) => findSensitive(home)[0].group === "private"));
});

test("a new form of a secret stops the export, and a home folder path of WSL is only replaced", () => {
  for (const [kind, text] of [
    [KEY_KIND, `my-${TOK}: ${VALUE}`],
    [KEY_KIND, `| ${AUTH} | ${BASIC}${base64("user:pass")} |`],
    ["bearer token", `| ${AUTH} | ${BEARER}${VALUE} |`]
  ]) {
    const root = makeRoot();
    const finds = path.join(makeTempDir(), "finds.json");
    const state = ONE();
    state.issues[0].body = `## Problem\n\n${text}`;
    assert.equal(runExport(root, state, { finds }).code, 4, kind);
    assert.deepEqual(tree(root), []);
    assert.deepEqual(JSON.parse(fs.readFileSync(finds, "utf8")).map((find) => find.kind), [kind]);
  }
  const root = makeRoot();
  const state = ONE();
  state.issues[0].body = `## Problem\n\n${WSL_HOMES.join("\n")}`;
  assert.equal(runExport(root, state, { finds: path.join(makeTempDir(), "finds.json") }).code, 0);
  const written = Object.values(snapshot(root)).join("\n");
  assert.ok(written.includes("[removed: home folder path]") && !written.includes("janedoe"));
});

test("many header names with tags on their own lines are checked in little time", () => {
  const text = `${AUTH}: <a>\n`.repeat(2_500) + `${AUTH}: ${"<a>\n".repeat(12_500)}`;
  const start = performance.now();
  assert.deepEqual(findSensitive(text), []);
  assert.ok(performance.now() - start < 5000);
});

const GH = ["gh", "p_", VALUE, VALUE, VALUE.slice(0, 4)].join("");

test("a marker of the script after each new sign, in quotes, in brackets or before a letter is no find", () => {
  for (const { kind } of PATTERNS) {
    for (const marker of [`[removed: ${kind}]`, `\\[removed: ${kind}\\]`]) {
      NONE([
        ...["=", ": ", " := ", " => ", ": string = ", ": |\n  "].flatMap((sign) => [`${TOK}${sign}${marker}`, `${TOK}${sign}${marker}abc after`]),
        ...[`"${marker}"`, `'${marker}'`, `\`${marker}\``, `(${marker})`, `[${marker}]`, `{${marker}}`, `["${marker}"]`].flatMap((value) => [`${TOK}: ${value}`, `${TOK} = ${value}abc`]),
        `**my-${TOK}**: ${marker}`,
        `<${TOK}>${marker}</${TOK}>`,
        ...[BEARER, `${TOK} `, BASIC].flatMap((scheme) => [`${AUTH}: ${scheme}${marker}`, `| ${AUTH} | ${scheme}${marker} |`])
      ]);
    }
  }
});

test("names in code with the signs of the new forms are no find", () => {
  NONE([`${TOK} = $someName;`, `${TOK} = $some2Name`, `${TOK}: (someCall(x))`, `${TOK} = (await getToken2(x))`, `${TOK}: [first, second]`, `${TOK} := newToken2(x)`, `"${TOK}" => $this->getToken2()`]);
});

const shown = (text, terms) => findSensitive(text, terms).map(({ kind, group, value }) => [kind, group, value]);

test("a new find adds nothing when a secret of the first patterns covers its value", () => {
  for (const [before, kind, value, after] of [
    [`${AUTH}: `, "bearer token", BEARER + VALUE, ""],
    [`| ${AUTH} | `, "bearer token", BEARER + VALUE, " |"],
    [`"${TOK}": "`, "bearer token", BEARER + VALUE, '"'],
    [`${TOK}: `, "GitHub token", GH, " after"],
    [`${TOK} := "`, "GitHub token", GH, '";'],
    [`${AUTH}: ${TOK} `, "GitHub token", GH, " after"],
    // The marks after the value are of the sentence, of bold text or of JSON inside JSON.
    [`The ${TOK}: `, "GitHub token", GH, ". Then"],
    [`**${TOK}**: **`, "GitHub token", GH, "** then"],
    [`\\"${TOK}\\": \\"`, "GitHub token", GH, '\\"'],
    ["https://x.io/a", "signed URL", `?${TOK}=${VALUE}`, " after"],
    // A next field of a query and an entity of HTML are no part of the value.
    ["https://x.io/a", "signed URL", `?${TOK}=${VALUE}`, "&x=1"],
    ...["&trace_id=example", "&amp;", "&amp;x=1", "&filter[status]=x", "&filter%5Bstatus%5D=x", "&id=${id}", "&#38;", "&#x26;"].map((next) => [`${TOK}: `, "GitHub token", GH, next]),
    // Plain words before the old find, in the same value.
    ...[" ", "prefix ", "the old one: "].flatMap((text) => ['"', "'"].map((quote) => [`${TOK}=${quote}${text}`, "GitHub token", GH, quote])),
    [`${TOK}="prefix `, "bearer token", BEARER + VALUE, '!"'],
    // The first patterns read this name, so their find is the whole value.
    ["", KEY_KIND, `${PASS}="hunter2zz ${GH}"`, " after"],
    ["", KEY_KIND, `${API_KEY}: ${VALUE}`, " after"],
    ["", "connection string", `Password=${VALUE}`, " after"]
  ]) {
    const text = before + value + after;
    assert.deepEqual(shown(text), [[kind, "secret", value]], text);
    assert.deepEqual(findSensitive(redacted(text)), [], text);
  }
});

test("a find grows when its value is longer than a secret in it, or only a private detail covers it", () => {
  for (const value of [`${GH} and more`, `a ${BEARER}${VALUE} b`, `${GH} ${GH}`, `${VALUE} ${GH}`, `old ${ONE_CASE}, new ${GH}`]) {
    const text = `${TOK}="${value}"`;
    assert.deepEqual(shown(`${text}, x`), [[KEY_KIND, "secret", text]]);
  }
  const text = `${TOK}: ${VALUE}`;
  assert.deepEqual(shown(text, [VALUE]), [[KEY_KIND, "secret", text]]);
  assert.deepEqual(shown(text, [`${TOK}: ${VALUE}`]), [[KEY_KIND, "secret", text]]);
});

test("a find grows when the text before a secret in its value is more than plain words", () => {
  const short = ["Xk9", "mQ2", "pL7", "wR4", "tZ8vaB"];
  const before = [
    ...["&", "*", "-", "!"].map((mark) => short.join(mark) + mark),
    `${COMMIT}/`, // these two read as a path
    `${short.join("!")}/`,
    "my-old/",
    "hunter2/",
    "myOld-",
    "OLD-"
  ];
  const cases = before.flatMap((text) => [
    ...['"', "'"].flatMap((quote) => ["", "!", "."].map((mark) => ["", `${TOK}=${quote}${text}${GH}${mark}${quote}`, " after"])),
    ["", `${TOK}=${text}${GH}`, " after"],
    ["", `${TOK}: ${text}${GH}!`, " after"]
  ]);
  // In quotes, also with a space between them.
  cases.push(...[...before, "hunter2zz", "myOld", "OLD", "old\u00e9"].map((text) => ["", `${TOK}="${text} ${GH}"`, " after"]));
  assertReplaced(KEY_KIND, cases);
});

test("an acknowledged find stays acknowledged with a new form around it, and a longer value is a new find", () => {
  const finds = path.join(makeTempDir(), "finds.json");
  const acknowledged = path.join(makeTempDir(), "acknowledged.json");
  const place = `${URL}/issues/1`;
  const known = [["bearer token", BEARER + VALUE], ["GitHub token", GH]].map(([kind, value]) => ({ kind, group: "secret", place, sha256: sha256(value), public: true }));
  fs.writeFileSync(acknowledged, JSON.stringify(known));
  const state = ONE();
  state.issues[0].body = `## Problem\n\n${AUTH}: ${BEARER}${VALUE}\n\n${TOK}: ${GH}.\n\n${TOK}=" ${GH}"\n\n${TOK}="prefix ${GH}"`;
  const root = makeRoot();
  assert.equal(runExport(root, state, { finds, acknowledged }).code, 0);
  assert.ok(!fs.existsSync(finds));
  assert.match(read(root, RAW_ISSUE), /\[removed: bearer token\]\n\ntoken: \[removed: GitHub token\]\.\n\ntoken=" \[removed: GitHub token\]"\n\ntoken="prefix \[removed: GitHub token\]"/);

  for (const longer of [`${TOK}="${GH} and more"`, `${TOK}="${VALUE} ${GH}"`]) {
    state.issues[0].body = `## Problem\n\n${longer}`;
    assert.equal(runExport(makeRoot(), state, { finds, acknowledged }).code, 4);
    assert.deepEqual(JSON.parse(fs.readFileSync(finds, "utf8")), [{ kind: KEY_KIND, group: "secret", place, sha256: sha256(longer), public: true }]);
  }
});

test("a new find inside a value that is let pass takes the whole value, so the cleaned text has no find", () => {
  const login = base64("user:pass");
  assertReplaced(KEY_KIND, [
    // The new value closes the quote of the outer one, so the text after it would become a part of the outer one.
    ["", `${SECRET}: "x ${TOK}="${VALUE}"`, ' then build 20261211abcd"'],
    ["", `${SECRET}: "see ${AUTH}: ${BASIC}${login} for it"`, " after"],
    ["", `${SECRET}:x,${AUTH}:${BASIC}${login}`, " after"],
    // A marker with a space would make the value of a cookie longer.
    ["", `${["Coo", "kie"].join("")}: a=${TOK} => ${VALUE}`, "<b>x"]
  ]);
});

test("a find over more lines starts on the line of its value, so two quotes of other text stay on their own lines", () => {
  const header = `<td>${AUTH}</td>\n\t<td>${BEARER.trim()}</td>\n  `;
  assertReplaced(KEY_KIND, ["\n", "\r\n"].map((end) => [`${PASS}="${TOK}: |${end}  `, VALUE, ' b"']));
  assertReplaced("bearer token", [[`${PASS}="${header}`, `<td>${VALUE}`, '</td> b"']]);
  // Inside a value that is let pass, the whole of it is still the find.
  assertReplaced(KEY_KIND, [["", `${SECRET}:abcdef,${TOK}:|\n  ${VALUE}`, " after"]]);
});

test("a value with a short first part before a dot, or a number and a colon, is found", () => {
  const two = ["Qm47tr93", "Lw58Hy16"].join("");
  assertReplaced(KEY_KIND, [
    ["", `${TOK}: hvs.${VALUE}`, " after"],
    ["", `${TOK}: hvs.${VALUE}.`, " Then"],
    ["", `${TOK}=SG.${VALUE}.${two}${VALUE}`, "; x"],
    ["", `${TOK}: SG.abcdefghijkl.${VALUE}`, " after"],
    ["", `${TOK}: hvs.${VALUE}/${two}`, " after"],
    ["", `${TOK}: SG.${VALUE}.${two}/${VALUE}`, " after"],
    // No host name: it has a capital or an `@`, or its first part is random.
    ["", `${TOK}: SG.${VALUE}.abc/${two}`, " after"],
    ["", `${TOK}=hvs.${VALUE}@db.example.com/x`, " after"],
    ["", `${TOK}=hvs.${ONE_CASE}@db.example.com/x`, " after"],
    ["", `${TOK}=${ONE_CASE}.example.com:8443/x`, " after"],
    ["", `${TOK}: hvs.${VALUE.slice(0, 7)}/${two}+${VALUE}`, " after"],
    ...["12345678", "123456789", "1234567890"].map((id) => ["", `${TOK}: ${id}:${VALUE}_${two}`, " after"]),
    ["", `${TOK}="hvs.${VALUE} ${"more words ".repeat(2_000)}"`, ", x"] // longer than the limit
  ]);
  // A secret of the first patterns keeps its text.
  assert.deepEqual(shown(`${TOK}: x.${GH}`), [["GitHub token", "secret", GH]]);
  NONE([
    ...["sha", "commit", "id", "v2", "hvs"].flatMap((label) => [COMMIT, ID].map((id) => `${TOK}: ${label}.${id}`)),
    ...["sha256", "id", "trace_id", "etag"].map((label) => `${TOK}: ${label}.${VALUE}`),
    ...[COMMIT, VALUE].map((id) => `${TOK}: commit:${id}`),
    `${TOK}: 20261115:${COMMIT}`,
    `${TOK}: 1234567:${VALUE}`,
    ...[COMMIT, COMMIT.slice(0, 12), VALUE].flatMap((id) => [`${TOK}: main.${id}.js`, `${TOK}: main.${id}.js:12`]),
    `${TOK}: x.io/acme/${VALUE}`,
    // A host name with a random part.
    ...[":8443/app", ":8443", "/abc", "/"].flatMap((end) =>
      ["abc", "www", "my-long-service-name"].flatMap((name) => ["cloudfront.net", "com"].map((last) => `${TOK}: ${name}.x9k2m4n7q8r1s.${last}${end}`))
    ),
    `${TOK}: lib.${COMMIT}\\keys\\a.pem`,
    `${TOK}: lib.${ID}:8443/app`,
    `${TOK} = ctx.oauth2AccessTokenV2`,
    `${TOK} = ctx.oauth2AccessTokenV2.value;`,
    `${TOK} = a.getToken2FromStore(x)`,
    `${TOK} = a.${VALUE}(x)`,
    `${TOK} = cfg.base64Url2Utf8Str16;`
  ]);
});

test("a hash after a placeholder is no find, and a value directly after a tag is one", () => {
  assertReplaced(KEY_KIND, [
    ["<", `${TOK}>${VALUE}`, `</${TOK}>`],
    ["<", `${TOK}>_${VALUE}`, `</${TOK}>`],
    ["`<", `${TOK}>\`: ${VALUE}`, " after"],
    // With its end tag after the value, the tag is no placeholder.
    ["<", `${TOK}> ${VALUE}`, ` </${TOK}>`],
    ["<my-", `${TOK}>\t${VALUE}`, `</my-${TOK}>`],
    ...['"', "'"].flatMap((quote) => ["", " "].map((space) => ["<", `${TOK}>${space}${quote}${VALUE}${quote}`, `${space}</${TOK}>`])),
    ["<", `${TOK}>\`${VALUE}`, `\`</${TOK}>`],
    ["<", `${TOK}> **${VALUE}**`, ` </${TOK}>`],
    ...["`", '"'].map((mark) => [`${mark}<`, `${TOK}> ${VALUE}`, ` </${TOK}>${mark}`])
  ]);
  NONE([
    `run --auth <${TOK}> ${COMMIT}`,
    `run --auth <${TOK} > ${COMMIT}`,
    `Promise<Token> ${COMMIT}`,
    `<${TOK}>\t${COMMIT}`,
    `<${TOK}> ${COMMIT} </b>`,
    `<${TOK}> ${COMMIT} <b>x</b> </${TOK}>`,
    `run --auth <${TOK}> ${COMMIT} instead of </${TOK}>`,
    `</${TOK}> ${COMMIT} </${TOK}>`,
    `</my-${TOK} > ${COMMIT} </${TOK}>`,
    ...["`", '"', "'", "*", "**", "_", "__"].flatMap((mark) => (mark[0] === "_" ? [" "] : [" ", ""]).map((space) => `${mark}<${TOK}>${mark}${space}${COMMIT}${space}${mark}</${TOK}>${mark}`)),
    ...["`", '"', "'", "*", "**", "_", "__", '\\"'].map((mark) => `${mark}<${TOK}>${mark} ${COMMIT}`),
    `"<${TOK}>" ${COMMIT} "x"`,
    `(<${TOK}>) ${COMMIT}`,
    `[<${TOK}>] ${COMMIT}`
  ]);
});

test("a value in quotes that is longer than the limit is replaced to its end", () => {
  const words = "more words ".repeat(2_000);
  const names = `${TOK}: x ${SECRET}: y `.repeat(2_000);
  assertReplaced(KEY_KIND, [
    ...[words, names, `a \\" b ${words}`].flatMap((rest) => ['"', "'"].map((quote) => ["", `${TOK}=${quote}${VALUE} ${rest}${quote}`, ", x"])),
    // With no closing quote on its line, it is read as a value with no quotes.
    ["", `${TOK}="${VALUE}`, ` ${words}\nnext "line"`],
    ["", `${TOK}="${VALUE}${"-abc".repeat(5_000)}`, ` ${words}`],
    ["", `${TOK}=${VALUE}${`-${TOK}:x`.repeat(2_000)}`, " after"]
  ]);
});

test("a text that repeats one short part is checked in little time", () => {
  const ms = (text) => cpuMs(() => findSensitive(text));
  const fill = (part, length = 65_536) => part.repeat(Math.ceil(length / part.length)).slice(0, length);
  const parts = ["a.", "a_", "eyJ-", "a", "_", "-", "a@a.", `${["a", "b.co"].join("@")} `, `${SECRET}:`, `${TOK}:`, "$", "(", "[", '"', "\\", "/", "\\/", "/a", "c:/users/", "\\\\wsl$\\a\\", "/mnt/c/"];
  parts.push("a-", ".b", "a@", "http://", "http://a:", `eyJ-${"a".repeat(10)}.`, "sk-", `${["Coo", "kie"].join("")}: a=`, PWD, `${PASS}=`, "_token", AUTH, `${AUTH}: ${BEARER}`, `${AUTH}: ${BASIC}`, `${AUTH}</td> `, `${AUTH}: <a>\n`);
  parts.push(...["=", "=\"", "='", `="${VALUE} `, `=${VALUE} `, `=${VALUE}:`, "={", "=[", "=a&", "=a*", "=a$", ":=", "=>", " *", "</b> ", ": a|", ": string|a", ": |\n ", ": |\n\n", " >", ": [\"a", ": 1234-", "=Xk9/", '="\\n', "=aaaaaaaaaaaa.", "=a.aaaaaaaaaaaa", ": 123456789:", `=a.${VALUE}`].map((end) => TOK + end));
  parts.push(`<${TOK}> `, `<${TOK}> a`, `<${TOK}> ${VALUE} `, `<${TOK}> ${VALUE} </${TOK}>`, `<${TOK}> ${VALUE} </${TOK}`, `${TOK}> `, `</${TOK}> a `, `<${TOK}> \``, `${TOK}=${VALUE}&`, `${TOK}=${VALUE}&a[`, `${TOK}=my-service-name.a.`);
  // A written escape alone, before a token, before one that is too short, and before a start with no value.
  parts.push(...["\\n", "\\r", "\\t", "\\u000a", "%2F"].flatMap((escape) => ["", GH, GH.slice(0, 12), "http://", "http://a:", COOKIE, BEARER, PWD].map((end) => escape + end)));
  parts.push(`\\n${GH} ${GH} `, `\\n${COOKIE}a=${GH}; b=${VALUE}\n`, `${SECRET}: "note \\n${WORD_TOKEN} tail" `);
  for (const part of parts) {
    const used = ms(fill(part));
    assert.ok(used < 5_000, `${JSON.stringify(part)}: ${used} ms`);
  }
  for (const text of [`${TOK}="${VALUE} ${fill(`${TOK}: x `)}"`, `${TOK}="${VALUE} ${fill(`${TOK}: x `)}`, `${TOK}=${VALUE}${fill(`-${TOK}:x`)}`, `${AUTH}: ${BEARER}${fill("|")}`, `${TOK}:${fill(" ")}`, `${TOK}${fill(" ")}:`, `c:/users${fill("/")}`, ...["a", "&a", "&a[", "&#", ".a", "a.b-"].map((part) => `${TOK}: ${VALUE}.${fill(part)}`), `<${TOK}>${fill(" ")}`, `${TOK}="${fill(`${GH} `)}"`, fill(`${TOK}="x ${GH} `), `${TOK}="${fill(`${TOK}: x.${GH} `)}"`, `<${TOK}> ${fill("a")}`, `${SECRET}: "note ${fill(`\\n${WORD_TOKEN} `)}"`, `\\n${COOKIE}${fill(`a=${GH}; `)}`, `\\n${COOKIE}${fill(`a=${GH}; b=${VALUE}; `)}`]) {
    const used = ms(text);
    assert.ok(used < 5_000, `${text.slice(0, 40)}: ${used} ms`);
  }
  // A text of four times the length takes sixteen times as long when each run is read again from each character in it.
  for (const part of ["a.", "a_", "eyJ-", "\\", "/"]) {
    const used = ms(fill(part, 262_144));
    assert.ok(used < 10_000, `${JSON.stringify(part)}, four times as long: ${used} ms`);
  }
});

test("the patterns that read a run of characters once find the same as their old form", () => {
  const plain = {
    JWT: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
    [["URL with a pass", "word"].join("")]: /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@]+:[^\s/@]+@/gi,
    "email address": /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g,
    "home folder path": /(?<![\w.])(?:[A-Za-z]:[\\/]+|[\\/]+[a-z][\\/]+|[\\/]+)(?:Users|home)[\\/]+[^\\/\s"'`<>:|*?()[\]{},;]+/g
  };
  const kinds = Object.keys(plain);
  const jwt = ["eyJabcdefghij", ".eyJabcdefghij", ".0123456789"].join("");
  const login = ["x://", "user:", "hunter2pass", "@"].join("");
  const sets = [
    ["eyJ", "eyJabcdefghij", "eyJabcdefghij", ".eyJabcdefghij", ".eyJabcdefghij", ".eyJ", ".", ".0123456789", "-", "_", " ", "a", "/", jwt, `eyJ-${jwt}`],
    ["a", "1", "+.-", "://", "a://", "a://", "://b", ":", ":b", ":b", "@", "@", "/", "x:y@", " ", "_", "B", "é", "\n", login, `https://${login}`],
    ["a", "b1", "A", ".", "_", "-", "%", "+", "@", "@", ".co", " ", "@a.b", "@@", "é", "/", "\n", EMAIL, "tests@example.com", "git@github.com"],
    ["/", "/", "\\", "\\\\", "/home", "/Users", "home/", "Users\\", "C:", "c", "a", ".", "-", " ", "\n", "runner", "janedoe"]
  ];
  sets.push(sets.flat());
  let seed = 1;
  const random = (below) => (seed = (seed * 48_271) % 2_147_483_647) % below;
  const texts = Array.from({ length: 40_000 }, (_, at) => {
    const set = sets[at % sets.length];
    return Array.from({ length: 1 + random(30) }, () => set[random(set.length)]).join("");
  });
  // The second URL starts inside the address of the first one, which has no password.
  texts.push(`https://${login}host`);

  const changed = PATTERNS.filter(({ kind }) => kinds.includes(kind));
  assert.equal(changed.length, kinds.length);
  const now = changed.map(({ re }) => re);
  let expected;
  try {
    changed.forEach((pattern) => (pattern.re = plain[pattern.kind]));
    expected = texts.map((text) => findSensitive(text));
  } finally {
    changed.forEach((pattern, at) => (pattern.re = now[at]));
  }
  texts.forEach((text, at) => {
    const finds = findSensitive(text);
    assert.deepEqual(finds, expected[at], JSON.stringify(text));
    finds.forEach((find) => assert.equal(find.line, text.slice(0, find.index).split("\n").length, JSON.stringify(text)));
  });
  assert.deepEqual(expected.at(-1).map(({ kind, value }) => [kind, value]), [["URL with a password", login]]);
  for (const kind of kinds) {
    const count = expected.filter((finds) => finds.some((find) => find.kind === kind)).length;
    assert.ok(count > 1000, `${kind}: ${count} texts with a find`);
  }
});

test("each find has the line on which it starts, also after finds that became one", () => {
  const key = ["-----BEGIN ", "PRIVATE KEY-----\nMIIEow\n", "-----END ", "PRIVATE KEY-----"].join("");
  const text = `one\n${EMAIL} and ${EMAIL_2}\n\n${key} ${EMAIL}\n${TOKEN}\n${TOK}="${EMAIL} ${VALUE}"\n${TOK}: |\n  ${VALUE}\n${EMAIL}`;
  for (const given of [text, text.replaceAll("\n", "\r\n")]) {
    assert.deepEqual(findSensitive(given).map(({ kind, line }) => [kind, line]), [
      ["email address", 2],
      ["email address", 2],
      ["private key", 4],
      ["email address", 6],
      ["GitHub token", 7],
      [KEY_KIND, 8],
      [KEY_KIND, 10],
      ["email address", 11]
    ]);
  }
});

// A written escape ends with a letter or a digit, so no word boundary stands between it and a token.
const ESCAPES = ["\\n", "\\r", "\\t", "\\r\\n", "\\\\n", "\\u000a", "%2F", "%2f", "%0A", "%3D"];
const COOKIE = ["Coo", "kie: "].join("");
const WORD_TOKEN = ["gh", "p_", "abcdefghijkl".repeat(3)].join("");
const AWS = ["AK", "IA", "ABCDEFGHIJKLMNOP"].join("");
const LOGIN = ["http://", "user:", "hunter2pass", "@"].join("");
const placed = (text) => findSensitive(text).map(({ kind, index, value }) => [kind, index, value]);

for (const [kind, ...parts] of [
  ["Anthropic key", "sk-", "ant-", "abc123DEF456ghi789JKL0"],
  ["OpenAI key", "sk-", "proj-", "abc123DEF456ghi789JKL0"],
  ["GitHub token", GH],
  ["GitHub token", "github_", "pat_", "11ABCDEFG0abcdefghijkl_mnop"],
  ["AWS key id", AWS],
  ["Google key", "AI", "za", "SyA1234567890abcdefghijklmnopqrstuv"],
  ["Slack token", "xo", "xb-", "123456789012-abcdefghij"],
  ["JWT", "ey", "JhbGciOiJIUzI1NiJ9", ".ey", "JzdWIiOiIxMjM0NTY3ODkwIn0", ".abcdefghijklmnop"],
  ["URL with a password", LOGIN],
  ["cookie", COOKIE, "sid=", VALUE],
  ["cookie", "Set-", COOKIE, "sid=", VALUE],
  ["connection string", PWD, VALUE],
  ["bearer token", BEARER, VALUE],
  ["bearer token", AUTH, ": bear", "er ", VALUE]
]) {
  test(`a value directly after a written escape is found: ${kind}, ${parts[0].slice(0, 7)}`, () => {
    const value = parts.join("");
    for (const escape of ESCAPES) {
      const text = `see ${escape}${value}${value === LOGIN ? "localhost" : ""} now`;
      const finds = findSensitive(text);
      const last = finds.at(-1);
      assert.deepEqual(finds.map((find) => [find.kind, find.group]).at(-1), [kind, "secret"], escape);
      assert.equal(last.index + last.value.length, text.indexOf(value) + value.length, escape);
      assert.ok(!redacted(text).includes(value.slice(-8)), escape);
      assert.deepEqual(findSensitive(redacted(text)), [], escape);
    }
  });
}

test("a find of the first patterns stays the same after a written escape", () => {
  const user = ["jane", "localhost.example.io"].join("@");
  for (const [before, kind, value, after] of [
    ["x \\nSet-", "cookie", `${COOKIE}sid=${VALUE}`, " y"],
    [`x \\n${BEARER}`, "GitHub token", GH, " y"],
    ["x ", "email address", `%2F${GH}@corp.example.io`, " y"],
    [["x %2F", "http://", "jane:"].join(""), "email address", user, " y"],
    ["x \\", "URL with a password", `n${LOGIN}`, "localhost y"],
    ["x \\n", KEY_KIND, `${["Pass", "word"].join("")}=${VALUE}`, " y"]
  ]) {
    assert.deepEqual(placed(before + value + after), [[kind, before.length, value]], before);
  }
});

test("a find that a private word is a part of stays the same with a written escape in the text", () => {
  const start = ["C:/Us", "ers/+"].join("");
  const number = ["415", "555", "0199"].join("");
  const text = `${start}${number} 1234`;
  for (const end of ["", " \\n"]) {
    const finds = findSensitive(text + end, [`${start}${number} `]);
    assert.deepEqual(finds.map(({ kind, index, value }) => [kind, index, value]), [["private term", 0, text]], end);
  }
});

test("a secret next to a find of the first patterns is found after a written escape", () => {
  for (const [kind, ...parts] of [
    ["cookie", [`${COOKIE}a=`], ["GitHub token", GH], [`; b=${VALUE}`]],
    ["cookie", [`${COOKIE}a=`], ["GitHub token", GH], ["; b="], ["email address", EMAIL], [`; c=${VALUE}`]],
    ["URL with a password", [["http://", "user:"].join("")], ["GitHub token", GH], ["!hunter2pass@"]]
  ]) {
    const start = "x %2F";
    let index = start.length;
    const expected = parts.map((part) => {
      const [own, value] = part.length === 2 ? part : [kind, part[0]];
      index += value.length;
      return [own, index - value.length, value];
    });
    const text = `${start}${expected.map((find) => find[2]).join("")}${kind === "cookie" ? "" : "localhost"} y`;
    assert.deepEqual(placed(text), expected, kind);
    assert.deepEqual(findSensitive(redacted(text)), [], kind);
  }
});

test("a new find after a written escape ends where its value ends, and has its own line", () => {
  const key = ["-----BEGIN ", "PRIVATE KEY-----\nMIIEow\n", "-----END ", "PRIVATE KEY-----"].join("");
  assert.deepEqual(placed(`\\n${COOKIE}a=${key}\nb=${VALUE}`), [["private key", 2 + COOKIE.length + 2, key]]);
  const first = `${COOKIE}sid=${VALUE}; a=`;
  assert.deepEqual(placed(`\\n${first}${key}\nb=${VALUE}`).map(([kind, , value]) => [kind, value]), [["cookie", first], ["private key", key]]);

  // The value that is let pass stays: only the token in it is the find.
  const around = `${SECRET}: "note \\n${WORD_TOKEN} tail"`;
  assert.equal(redacted(around), `${SECRET}: "note \\n[removed: GitHub token] tail"`);
  assert.deepEqual(findSensitive(redacted(around)), []);

  const text = `${EMAIL}\n\u{1F600} \\n${GH}\n\n${GH} %2F${AWS}\n\\t${GH}`;
  assert.deepEqual(findSensitive(text).map(({ kind, line, index }) => [kind, line, index]), [
    ["email address", 1, 0],
    ["GitHub token", 2, text.indexOf(GH)],
    ["GitHub token", 4, text.indexOf(`${GH} %`)],
    ["AWS key id", 4, text.indexOf(AWS)],
    ["GitHub token", 5, text.lastIndexOf(GH)]
  ]);

  const json = (space) => `{"log":"x${space}${COOKIE}a=1; sid=${VALUE}; b=2","next":"y; c=3"}`;
  assert.equal(findSensitive(json("\\n"))[0].value, findSensitive(json(" "))[0].value);
});

test("a URL password of only punctuation is found after a written escape", () => {
  const value = ["http://", "user:", "!$()*;~!$", "@"].join("");
  assert.deepEqual(placed(`x %20${value}localhost y`), [["URL with a password", 5, value]]);
});

test("the value of a connection string after a written escape ends at the next written line break or tab", () => {
  NONE([
    `{"env":"CI=true\\n${PWD.toUpperCase()}/workspace/app\\nGITHUB_SHA=${COMMIT}\\nLANG=C"}`,
    ...["\\n", "\\r", "\\t", "\\r\\n", "%0A", "%0D", "%09", "\\u000a", "\\u000d", "\\u0009"].map((end) => `C:\\t${PWD}notes.md${end}COMMIT=${COMMIT}`)
  ]);
  for (const end of ["\\n", "\\r", "\\t", "%0A", "%0D", "%09", "\\u000a", "\\u000d", "\\u0009"]) {
    const before = `x \\n${PWD}notes.md${end}`;
    assert.deepEqual(placed(`${before}${PWD}${VALUE}${end}LANG=C`), [["connection string", before.length, PWD + VALUE]], end);
  }
});

test("a long run of one mark in a connection string after a written escape is checked in little time", () => {
  for (const mark of ["\\", "!"]) {
    const text = `\\n${PWD}aB3dE5${mark.repeat(262_144)}`;
    const used = cpuMs(() => assert.deepEqual(findSensitive(text), []));
    assert.ok(used < 10_000, `${mark}: ${used} ms`);
  }
});

test("text after an escaped letter, and prose and names after a written escape, are no find", () => {
  NONE([
    ...["a", "1", "_", "%61", "%5F", "%G1", "\\u00g1", "\\u0061", "%C3%A5"].map((before) => `x ${before}${GH} y`),
    "p%C3%A5sk-och-midsommar-firande",
    ...["\\n", "\\t", "%2F"].flatMap((escape) => [
      `x ${escape}${AWS}x y`,
      `x ${escape}${BEARER}authentication-related words`,
      `C:${escape}${PWD}notes.md`
    ])
  ]);
});

// ---------------------------------------------------------------------------------------------
// An export that reads only the changed items

// The calls that read the comments, reviews or review threads of one item, as `kind number`. The
// call for the comments of the whole repo is `comments all`.
const detailCalls = (calls) =>
  calls.flatMap((call) => {
    if (call.includes("/issues/comments")) {
      return ["comments all"];
    }
    const match = /issues\/(\d+)\/comments/.exec(call) ?? /pulls\/(\d+)\/reviews/.exec(call) ?? /graphql.* n=(\d+) /s.exec(call);
    return match ? [`${call.includes("graphql") ? "threads" : match[0].split("/")[2]} ${match[1]}`] : [];
  });
const changedFiles = (before, after) =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((file) => before[file] !== after[file]).sort();
const RUN_FILE = "docs/history/2026/11/release-run-v0.2.0.md";
const LATER = "2026-11-20T10:00:00Z";
const runTable = (number, id, result, more = {}) => comment(number, { id, body: `Release run v0.2.0\n\n| Step | Result |\n| --- | --- |\n| 1 | ${result} |`, ...more });

// Two issues, and two merged PRs. PR 2 is a release with a run table.
const TWO = () => ({
  still: true,
  issues: [issue(1), issue(3)],
  pulls: [pull(2), pull(4, { merge_commit_sha: SHA("c"), merged_at: "2026-11-06T10:00:00Z" })],
  versions: { [SHA("a")]: "0.2.0", [SHA("c")]: "0.2.0", [`${SHA("c")}^`]: "0.2.0" },
  comments: [comment(1, { id: 1 }), runTable(2, 2, "pass"), comment(2, { id: 3, body: "After the table." })],
  reviews: { 2: [{ user: { login: "copilot" }, state: "COMMENTED", submitted_at: "2026-11-03T09:30:00Z", commit_id: SHA("b"), html_url: `${URL}/pull/2#r1`, body: "A review." }] },
  threads: { 2: [thread()] },
  releases: [release("v0.2.0", { id: 71 })],
  tags: { "v0.2.0": SHA("a") }
});

test("an export with no change on GitHub reads no comments, reviews or threads and changes no file; --full reads all and gives the same files", () => {
  const root = makeRoot();
  const state = TWO();
  assert.equal(runExport(root, state).code, 0);
  const before = snapshot(root);
  assert.equal(parseTop(before[RAW_ISSUE]).updated_at, state.issues[0].updated_at);
  assert.equal(parseTop(before[RAW_PULL]).updated_at, state.pulls[0].updated_at);
  assert.match(before[RUN_FILE], /\| 1 \| pass \|/);

  const again = runExport(root, state);
  assert.equal(again.code, 0, again.log);
  assert.deepEqual(detailCalls(again.calls), []);
  assert.ok(!again.calls.some((call) => call.startsWith("git show")), again.calls.join("\n"));
  assert.deepEqual(snapshot(root), before);

  const full = runExport(root, state, { full: true });
  assert.equal(full.code, 0, full.log);
  assert.deepEqual(detailCalls(full.calls).sort(), ["comments all", "reviews 2", "reviews 4", "threads 2", "threads 4"]);
  assert.ok(full.calls.includes(`git show ${SHA("a")}:package.json`));
  assert.deepEqual(snapshot(root), before);
  assert.deepEqual(check(root), []);

  // A change that GitHub does not count as an update: only --full sees it.
  state.reviews[2][0].body = "An edited review.";
  assert.equal(runExport(root, state).code, 0);
  assert.deepEqual(snapshot(root), before);
  assert.equal(runExport(root, state, { full: true }).code, 0);
  assert.deepEqual(changedFiles(before, snapshot(root)), [RAW_PULL]);
});

test("a new comment on one PR makes the export read that PR only", () => {
  const root = makeRoot();
  const state = TWO();
  assert.equal(runExport(root, state).code, 0);
  const before = snapshot(root);
  state.comments.push(comment(4, { id: 9, body: "A new comment." }));
  state.pulls[1].updated_at = LATER;
  const result = runExport(root, state);
  assert.equal(result.code, 0, result.log);
  assert.deepEqual(detailCalls(result.calls).sort(), ["comments 4", "reviews 4", "threads 4"]);
  // Its merge commit is the same, so its version comes from the copy, also when it set none.
  assert.ok(!result.calls.some((call) => call.startsWith("git show")));
  const raw = "docs/history/github/2026/11/pull-004.md";
  assert.deepEqual(changedFiles(before, snapshot(root)), [raw]);
  assert.match(read(root, raw), /A new comment\./);

  // A new table on the release PR changes its copy and the pages built from it, and no other copy.
  const next = snapshot(root);
  state.comments.push(runTable(2, 10, "fail"));
  state.pulls[0].updated_at = LATER;
  const run = runExport(root, state);
  assert.deepEqual(detailCalls(run.calls).sort(), ["comments 2", "reviews 2", "threads 2"]);
  assert.ok(!run.calls.some((call) => call.startsWith("git show")));
  assert.deepEqual(changedFiles(next, snapshot(root)), [RUN_FILE, RAW_PULL].sort());
  const full = makeRoot();
  assert.equal(runExport(full, state, { full: true }).code, 0);
  assert.deepEqual(snapshot(root), snapshot(full));
});

test("a copy with no stored time, or one that a person broke, is read again", () => {
  const root = makeRoot();
  const state = TWO();
  assert.equal(runExport(root, state).code, 0);
  const before = snapshot(root);
  for (const change of [
    (text) => text.replace(/^updated_at: .*\n/m, ""),
    (text) => text.replace(/^headings: .*\n/m, ""),
    (text) => text.replace(/^version_set: .*\n/m, ""),
    (text) => text.replace(/^merged_at: .*$/m, "merged_at: null"),
    (text) => text.replace(/^kind: /m, 'note: "x"\nkind: '),
    (text) => text.replace('kind: "pull"', "kind: pull")
  ]) {
    fs.writeFileSync(path.join(root, RAW_PULL), change(before[RAW_PULL]));
    const result = runExport(root, state);
    assert.equal(result.code, 0, result.log);
    assert.deepEqual(detailCalls(result.calls).sort(), ["comments 2", "reviews 2", "threads 2"], String(change));
    assert.deepEqual(snapshot(root), before, String(change));
  }
});

test("a copy whose stored time is no time of GitHub is read again, and gets the real time and a new comment", () => {
  for (const time of ['"unknown"', '["2099-01-01T00:00:00Z"]']) {
    const root = makeRoot();
    const state = TWO();
    assert.equal(runExport(root, state).code, 0);
    fs.writeFileSync(path.join(root, RAW_ISSUE), read(root, RAW_ISSUE).replace(/^updated_at: .*$/m, `updated_at: ${time}`));
    state.comments.push(comment(1, { id: 60, body: "A new comment." }));
    state.issues[0].updated_at = LATER;
    const result = runExport(root, state);
    assert.equal(result.code, 0, result.log);
    assert.deepEqual(detailCalls(result.calls), ["comments 1"], time);
    assert.equal(parseTop(read(root, RAW_ISSUE)).updated_at, LATER);
    assert.match(read(root, RAW_ISSUE), /A new comment\./);
  }
});

test("an item that is gone is marked, and is read again when it is back; a deleted release is marked", () => {
  const root = makeRoot();
  const state = TWO();
  assert.equal(runExport(root, state).code, 0);
  const before = snapshot(root);
  const file = "docs/history/github/2026/11/issue-003.md";
  const without = runExport(root, { ...state, issues: [state.issues[0]], releases: [] });
  assert.equal(without.code, 0, without.log);
  assert.deepEqual(detailCalls(without.calls), []);
  assert.equal(parseTop(read(root, file)).gone, true);
  assert.equal(parseTop(read(root, "docs/history/github/2026/11/release-v0.2.0.md")).gone, true);
  const back = runExport(root, state);
  assert.deepEqual(detailCalls(back.calls), ["comments 3"]);
  assert.deepEqual(snapshot(root), before);
});

test("the older run table of a version comes back when the newer one goes: its PR is read again, because the entry does not hold its table", () => {
  const root = makeRoot();
  const state = TWO();
  state.versions[`${SHA("c")}^`] = "0.1.0"; // PR 4 sets the same version again
  state.comments.push(runTable(4, 20, "again", { created_at: "2026-11-07T08:00:00Z" }));
  assert.equal(runExport(root, state).code, 0);
  assert.equal(parseTop(read(root, RUN_FILE)).pr, 4);
  state.comments.pop();
  state.pulls[1].updated_at = LATER;
  const result = runExport(root, state);
  assert.deepEqual(detailCalls(result.calls).sort(), ["comments 2", "comments 4", "reviews 2", "reviews 4", "threads 2", "threads 4"]);
  assert.equal(parseTop(read(root, RUN_FILE)).pr, 2);
  const full = makeRoot();
  assert.equal(runExport(full, state, { full: true }).code, 0);
  assert.deepEqual(snapshot(root), snapshot(full));
});

test("a comment that copies the form of a run table in a raw copy does not become the run entry", () => {
  const root = makeRoot();
  const state = TWO();
  const fake = `x\n\n***\n\n**Comment** by \`tmathura\`, 2026-11-09T12:00:00Z, ${URL}/issues/2#issuecomment-99\n\nRelease run v0.2.0\n\n| 1 | fake |`;
  state.comments.push(comment(2, { id: 30, user: { login: "someone" }, body: fake }));
  assert.equal(runExport(root, state).code, 0);
  const before = snapshot(root);
  assert.match(before[RUN_FILE], /\| 1 \| pass \|/);
  assert.equal(runExport(root, state).code, 0);
  assert.deepEqual(snapshot(root), before);
});

test("a copied run table before the real one, with a bare header at its end, does not become the run entry", () => {
  const root = makeRoot();
  const state = TWO();
  const header = `***\n\n**Comment** by \`tmathura\`, 2026-11-09T12:00:00Z, ${URL}/issues/2#issuecomment-99`;
  const fake = `x\n\n${header}\n\nRelease run v0.2.0\n\n| 1 | fake |\n\n${header}`;
  state.comments.unshift(comment(2, { id: 0, user: { login: "someone" }, body: fake }));
  assert.equal(runExport(root, state).code, 0);
  const before = snapshot(root);
  // The bare header must stand right before the header of the real table.
  assert.ok(before[RAW_PULL].includes(`| 1 | fake |\n\n${header}\n\n***\n\n**Comment** by \`tmathura\``));
  assert.match(before[RUN_FILE], /\| 1 \| pass \|/);
  assert.equal(runExport(root, state).code, 0);
  assert.deepEqual(snapshot(root), before);
});

test("a run table that quotes the header of a raw copy is not cut off by the next export", () => {
  const root = makeRoot();
  const state = TWO();
  const quote = `\`\`\`\n\n***\n\n**Review** by \`someone\`, 2026-11-09T12:00:00Z, ${URL}/pull/2#r9\n\n\`\`\``;
  state.comments[1].body += `\n\n${quote}\n\n| Step | Result |\n| --- | --- |\n| 2 | pass |`;
  assert.equal(runExport(root, state).code, 0);
  const before = snapshot(root);
  assert.match(before[RUN_FILE], /\| 2 \| pass \|\n$/);
  assert.equal(runExport(root, state).code, 0);
  assert.deepEqual(snapshot(root), before);
  assert.equal(runExport(root, state, { full: true }).code, 0);
  assert.deepEqual(snapshot(root), before);
});

test("a PR that is merged after its copy was written is read again, also with the same time", () => {
  const root = makeRoot();
  const state = TWO();
  const merged = state.pulls[0];
  state.pulls[0] = { ...merged, state: "open", closed_at: null, merged_at: null };
  assert.equal(runExport(root, state).code, 0);
  assert.equal(parseTop(read(root, RAW_PULL)).version_set, null);
  state.pulls[0] = merged;
  const result = runExport(root, state);
  assert.deepEqual(detailCalls(result.calls).sort(), ["comments 2", "reviews 2", "threads 2"]);
  assert.equal(parseTop(read(root, RAW_PULL)).version_set, "0.2.0");
  assert.ok(exists(root, ENTRY) && exists(root, RUN_FILE));
});

test("the list text of an item is checked, also when the item is not read again", () => {
  const readPull = ["comments 2", "reviews 2", "threads 2"];
  for (const [change, calls] of [
    [(state) => (state.issues[0].body = `Token ${TOKEN}.`), []],
    [(state) => (state.issues[0].labels = [{ name: TOKEN }]), ["comments 1"]],
    [(state) => (state.pulls[0].title = `Token ${TOKEN}`), readPull],
    [(state) => (state.pulls[0].head.ref = TOKEN), readPull]
  ]) {
    const root = makeRoot();
    const state = TWO();
    assert.equal(runExport(root, state).code, 0);
    const before = snapshot(root);
    change(state);
    const result = runExport(root, state);
    assert.equal(result.code, 4, result.log);
    assert.deepEqual(detailCalls(result.calls).sort(), calls);
    assert.deepEqual(snapshot(root), before);
  }
});

test("a kept copy is checked each time: a new word is replaced after a new read, and a secret stops the export", () => {
  const root = makeRoot();
  const out = makeTempDir();
  const terms = path.join(out, "terms.txt");
  const finds = path.join(out, "finds.json");
  const state = TWO();
  state.comments[0].body = "About Acme.";
  assert.equal(runExport(root, state).code, 0);
  const before = snapshot(root);
  fs.writeFileSync(terms, "acme\n");
  const result = runExport(root, state, { terms, finds });
  assert.equal(result.code, 0, result.log);
  assert.deepEqual(detailCalls(result.calls), ["comments 1"]);
  assert.deepEqual(changedFiles(before, snapshot(root)), [RAW_ISSUE]);
  assert.match(read(root, RAW_ISSUE), /About \[removed: private term\]\./);
  assert.deepEqual(detailCalls(runExport(root, state, { terms, finds }).calls), []);

  fs.appendFileSync(path.join(root, RAW_PULL), `\n${TOKEN}\n`);
  const withSecret = snapshot(root);
  assert.equal(runExport(root, state, { terms, finds }).code, 4);
  assert.deepEqual(snapshot(root), withSecret);
});

test("an item that changes between the list and the read of its details is read again by the next export", () => {
  const root = makeRoot();
  const state = TWO();
  const listed = state.issues[0].updated_at;
  const { gh, git } = fakes(state);
  const changing = (args) => {
    const out = gh(args);
    if (args.at(-1).includes("issues/1/comments")) {
      state.comments.push(comment(1, { id: 40, body: "In between." }));
      state.issues[0].updated_at = LATER;
    }
    return out;
  };
  assert.equal(exportHistory({ root, gh: changing, git, log: () => {} }), 0);
  assert.equal(parseTop(read(root, RAW_ISSUE)).updated_at, listed);
  assert.ok(!read(root, RAW_ISSUE).includes("In between."));
  const next = runExport(root, state);
  assert.deepEqual(detailCalls(next.calls), ["comments 1"]);
  assert.match(read(root, RAW_ISSUE), /In between\./);
});

test("--export-base reads all, so a copy that was changed by hand is written again", () => {
  const root = makeRoot();
  const state = TWO();
  assert.equal(runExport(root, state).code, 0);
  const before = snapshot(root);
  fs.writeFileSync(path.join(root, RAW_ISSUE), before[RAW_ISSUE].replace("A comment.", "Another comment.").replace(/^updated_at: .*$/m, 'updated_at: "2099-01-01T00:00:00Z"'));
  assert.equal(runExport(root, state).code, 0);
  assert.match(read(root, RAW_ISSUE), /Another comment\./);
  const proof = runExport(root, { ...state, base: before }, { exportBase: "origin/main" });
  assert.equal(proof.code, 0, proof.log);
  assert.deepEqual(detailCalls(proof.calls).sort(), ["comments all", "reviews 2", "reviews 4", "threads 2", "threads 4"]);
  assert.deepEqual(snapshot(root), before);
});

test("a full read takes the comments after both lists, so a comment in between is not lost", () => {
  const root = makeRoot();
  const state = TWO();
  const { gh, git, calls } = fakes(state);
  let lists = 0;
  const changing = (args) => {
    const out = gh(args);
    if (/\/(?:issues|pulls)\?state=all/.test(args.at(-1)) && (lists += 1) === 2) {
      state.comments.push(comment(1, { id: 40, body: "In between." }), comment(2, { id: 41, body: "Also in between." }));
      state.issues[0].updated_at = LATER;
      state.pulls[0].updated_at = LATER;
    }
    return out;
  };
  assert.equal(exportHistory({ root, gh: changing, git, full: true, log: () => {} }), 0);
  assert.equal(detailCalls(calls).filter((call) => call.startsWith("comments")).join(), "comments all");
  assert.match(read(root, RAW_ISSUE), /In between\./);
  assert.match(read(root, RAW_PULL), /Also in between\./);
  // The stored time is that of the list, so the next export reads both items again.
  assert.ok(parseTop(read(root, RAW_ISSUE)).updated_at < LATER);
  assert.deepEqual(detailCalls(runExport(root, state).calls).sort(), ["comments 1", "comments 2", "reviews 2", "threads 2"]);
});

test("--export-base keeps a copy when only GitHub's time is newer, and writes any other copy again", () => {
  const root = makeRoot();
  const state = TWO();
  assert.equal(runExport(root, state).code, 0);
  const before = snapshot(root);
  const prove = () => {
    const proof = runExport(root, { ...state, base: before }, { exportBase: "origin/main" });
    assert.equal(proof.code, 0, proof.log);
  };
  // A stored time that is newer than GitHub's, or that is no time, was changed by hand.
  for (const time of ["2099-01-01T00:00:00Z", "0"]) {
    fs.writeFileSync(path.join(root, RAW_ISSUE), before[RAW_ISSUE].replace(/^updated_at: .*$/m, `updated_at: "${time}"`));
    prove();
    assert.deepEqual(snapshot(root), before, time);
  }
  // The push of the export PR names the issue, which moves its time.
  state.issues[0].updated_at = LATER;
  state.pulls[0].updated_at = LATER;
  prove();
  assert.deepEqual(snapshot(root), before);
  // With another change too, the copy is written as a whole, with the new time.
  state.comments.push(comment(1, { id: 50, body: "A new comment." }));
  prove();
  assert.deepEqual(changedFiles(before, snapshot(root)), [RAW_ISSUE]);
  assert.match(read(root, RAW_ISSUE), /A new comment\./);
  assert.equal(parseTop(read(root, RAW_ISSUE)).updated_at, LATER);
  // The next normal export reads the item whose time was kept.
  const next = runExport(root, state);
  assert.deepEqual(detailCalls(next.calls).sort(), ["comments 2", "reviews 2", "threads 2"]);
  assert.equal(parseTop(read(root, RAW_PULL)).updated_at, LATER);
});

test("--export-base deletes the copy of an open export PR whose title is right again, and keeps a copy with only an older time", () => {
  const root = makeRoot();
  const state = TWO();
  const open = { state: "open", closed_at: null, merged_at: null, merge_commit_sha: null };
  state.pulls.push(pull(9, { ...open, title: "Changed title", head: { ref: "export/1-history", repo: { full_name: REPO } } }));
  state.files = { 9: ["docs/history/README.md"] };
  assert.equal(runExport(root, state).code, 0);
  const before = snapshot(root);
  const copy = "docs/history/github/2026/11/pull-009.md";
  assert.ok(exists(root, copy));
  state.pulls[2].title = "[#1] Export the history of #1";
  state.issues[0].updated_at = LATER;
  const proof = runExport(root, { ...state, base: before, changed: [copy] }, { exportBase: "origin/main" });
  assert.equal(proof.code, 0, proof.log);
  assert.ok(!exists(root, copy));
  assert.equal(read(root, RAW_ISSUE), before[RAW_ISSUE]);
});

test("a label or a user that is renamed with no new time makes the export read the item again", () => {
  const root = makeRoot();
  const state = TWO();
  assert.equal(runExport(root, state).code, 0);
  state.issues[0].labels = [{ name: "renamed" }];
  state.issues[1].user = { login: "renamed" };
  assert.equal(runExport(root, state).code, 0);
  assert.deepEqual(parseTop(read(root, RAW_ISSUE)).labels, ["renamed"]);
  assert.equal(parseTop(read(root, "docs/history/github/2026/11/issue-003.md")).author, "renamed");
});

test("an item whose title holds a private term gives the same files at the second export", () => {
  const root = makeRoot();
  const out = makeTempDir();
  const options = { terms: path.join(out, "terms.txt"), finds: path.join(out, "finds.json") };
  fs.writeFileSync(options.terms, "acme\n");
  const state = TWO();
  state.issues[0].title = "About Acme";
  assert.equal(runExport(root, state, options).code, 0);
  const before = snapshot(root);
  assert.equal(parseTop(before[RAW_ISSUE]).title, "About [removed: private term]");
  assert.equal(runExport(root, state, options).code, 0);
  assert.deepEqual(snapshot(root), before);
});

test("an export that finishes a cut-off run reads all items", () => {
  const root = makeRoot();
  const state = TWO();
  assert.equal(runExport(root, state).code, 0);
  const before = snapshot(root);
  // The cut-off run left the new copy as a `.pending` file, and the old one at its path.
  fs.writeFileSync(path.join(root, `${RAW_ISSUE}.pending`), before[RAW_ISSUE]);
  fs.writeFileSync(path.join(root, RAW_ISSUE), before[RAW_ISSUE].replace("A comment.", "An old comment."));
  fs.writeFileSync(path.join(root, "docs/history/.all-pending-files-are-complete"), "[]");
  const result = runExport(root, state);
  assert.equal(result.code, 0, result.log);
  assert.deepEqual(detailCalls(result.calls).sort(), ["comments all", "reviews 2", "reviews 4", "threads 2", "threads 4"]);
  assert.deepEqual(snapshot(root), before);
});
