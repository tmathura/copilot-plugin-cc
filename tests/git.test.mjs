// Changed from upstream codex-plugin-cc (Apache-2.0): renamed for the copilot plugin; adds tests for
// a path with spaces, for git calls that start no hook or textconv program and write no index, for
// a default branch that only the remote has, for a tag with the name of the default branch, for a
// review from a subfolder, for an untracked nested repo, for a damaged index, for the exact text of new
// files and of the diff stat, for a user's git colour settings, for git calls that start no program
// to check signatures, none from the config of a submodule and none to fetch a missing object, for
// the parts that hold the text of new files, and for a relative GIT_WORK_TREE.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";

import {
  collectReviewContext,
  dropLinkedStatusLines,
  ensureGitRepository,
  formatGitFailure,
  getWorkingTreeState,
  gitEnv,
  resolveReviewTarget,
  unquoteGitPath,
  writeReviewPatches
} from "../plugins/copilot/scripts/lib/git.mjs";
import { resolveWorkspaceRootWithin } from "../plugins/copilot/scripts/lib/workspace.mjs";
import { DIFF_ARGS, countLines, git, gitBytes, initGitRepo, makeTempDir, run, writeExecutable } from "./helpers.mjs";

function sha256File(filePath) {
  return createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

// Git runs these values through its own shell, so the path is quoted with forward slashes.
function nodeCommand(scriptPath) {
  return `"${process.execPath.replace(/\\/g, "/")}" "${scriptPath.replace(/\\/g, "/")}"`;
}

function setEnv(t, env) {
  for (const [name, value] of Object.entries(env)) {
    const previous = process.env[name];
    t.after(() => {
      if (previous === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = previous;
      }
    });
    process.env[name] = value;
  }
}

test("resolveReviewTarget prefers working tree when repo is dirty", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v1');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v2');\n");

  const target = resolveReviewTarget(cwd, {});

  assert.equal(target.mode, "working-tree");
});

test("resolveReviewTarget from a subfolder prefers the working tree when the only change is a new file elsewhere", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.mkdirSync(path.join(cwd, "pkg"));
  fs.writeFileSync(path.join(cwd, "pkg", "app.js"), "console.log('v1');\n");
  git(cwd, "add", "pkg/app.js");
  git(cwd, "commit", "-m", "init");
  fs.mkdirSync(path.join(cwd, "lib"));
  fs.writeFileSync(path.join(cwd, "lib", "new.js"), "console.log('new');\n");

  const target = resolveReviewTarget(path.join(cwd, "pkg"), {});

  assert.equal(target.mode, "working-tree");
});

test("resolveReviewTarget from a subfolder with a relative GIT_WORK_TREE picks the branch when repo is clean", (t) => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.mkdirSync(path.join(cwd, "pkg"));
  fs.writeFileSync(path.join(cwd, "pkg", "app.js"), "console.log('v1');\n");
  git(cwd, "add", "pkg/app.js");
  git(cwd, "commit", "-m", "init");
  git(cwd, "checkout", "-b", "feature/test");
  fs.writeFileSync(path.join(cwd, "pkg", "app.js"), "console.log('v2');\n");
  git(cwd, "commit", "-am", "change");
  setEnv(t, { GIT_DIR: path.join(cwd, ".git"), GIT_WORK_TREE: ".." });

  const target = resolveReviewTarget(path.join(cwd, "pkg"), {});

  assert.equal(target.mode, "branch");
});

test("a review from a subfolder with a relative GIT_WORK_TREE has the text of a new file elsewhere", (t) => {
  // Git also reads the parent of the repo here, so the parent must be a small folder.
  const cwd = path.join(makeTempDir(), "repo");
  fs.mkdirSync(path.join(cwd, "pkg"), { recursive: true });
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "pkg", "app.js"), "console.log('v1');\n");
  git(cwd, "add", "pkg/app.js");
  git(cwd, "commit", "-m", "init");
  fs.mkdirSync(path.join(cwd, "lib"));
  fs.writeFileSync(path.join(cwd, "lib", "new.js"), "console.log('new');\n");
  setEnv(t, { GIT_DIR: path.join(cwd, ".git"), GIT_WORK_TREE: ".." });

  const target = resolveReviewTarget(path.join(cwd, "pkg"), {});

  assert.equal(target.mode, "working-tree");
  assert.match(
    collectReviewContext(path.join(cwd, "pkg"), target).content,
    /### lib\/new\.js\n```\nconsole\.log\('new'\);/
  );
});

// A folder of its own, because git reads the parent of the repo when it takes ".." from the root.
function makeRepoInFolder() {
  const repo = path.join(makeTempDir(), "repo");
  for (const folder of ["pkg", "lib"]) {
    fs.mkdirSync(path.join(repo, folder), { recursive: true });
  }
  initGitRepo(repo);
  fs.writeFileSync(path.join(repo, "pkg", "app.js"), "console.log('v1');\n");
  fs.writeFileSync(path.join(repo, "lib", "old.js"), "console.log('old');\n");
  git(repo, "add", ".");
  git(repo, "commit", "-m", "init");
  return repo;
}

function setWorkTree(t, repo, workTree) {
  setEnv(t, { GIT_DIR: git(repo, "rev-parse", "--absolute-git-dir").trim(), GIT_WORK_TREE: workTree });
}

function reviewContent(cwd, options) {
  return collectReviewContext(cwd, resolveReviewTarget(cwd, options)).content;
}

for (const linked of [false, true]) {
  test(`a review from a subfolder with a relative GIT_WORK_TREE holds the real changes${linked ? " of a linked worktree" : ""}`, (t) => {
    let repo = makeRepoInFolder();
    if (linked) {
      const worktree = path.join(path.dirname(repo), "linked");
      git(repo, "worktree", "add", "-b", "feature/test", worktree);
      repo = worktree;
    }
    const pkg = path.join(repo, "pkg");
    fs.writeFileSync(path.join(repo, "lib", "old.js"), "console.log('changed');\n");
    fs.writeFileSync(path.join(repo, "lib", "new.js"), "console.log('new');\n");
    const expected = reviewContent(pkg, {});
    setWorkTree(t, repo, "..");

    const content = reviewContent(pkg, {});

    assert.doesNotMatch(content, /deleted file/);
    assert.match(content, /\+console\.log\('changed'\);/);
    assert.match(content, /### lib\/new\.js\n```\nconsole\.log\('new'\);/);
    assert.equal(content, expected);
  });
}

test("resolveReviewTarget from a subfolder with a relative GIT_WORK_TREE sees an edit of a tracked file elsewhere", (t) => {
  const repo = makeRepoInFolder();
  fs.writeFileSync(path.join(repo, "lib", "old.js"), "console.log('changed');\n");
  setWorkTree(t, repo, "..");

  assert.equal(resolveReviewTarget(path.join(repo, "pkg"), {}).mode, "working-tree");
});

test("a branch review from a subfolder is the same with a relative GIT_WORK_TREE", (t) => {
  const repo = makeRepoInFolder();
  const pkg = path.join(repo, "pkg");
  git(repo, "checkout", "-b", "feature/test");
  fs.writeFileSync(path.join(repo, "lib", "old.js"), "console.log('changed');\n");
  git(repo, "commit", "-am", "change");
  const expected = reviewContent(pkg, { scope: "branch" });
  setWorkTree(t, repo, "..");

  const content = reviewContent(pkg, { scope: "branch" });

  assert.match(content, /\+console\.log\('changed'\);/);
  assert.equal(content, expected);
});

test("a review with GIT_WORK_TREE as . from the root, or as an absolute path, is the same as without it", (t) => {
  const repo = makeRepoInFolder();
  const pkg = path.join(repo, "pkg");
  fs.writeFileSync(path.join(repo, "lib", "old.js"), "console.log('changed');\n");
  fs.writeFileSync(path.join(repo, "lib", "new.js"), "console.log('new');\n");
  const expected = reviewContent(repo, {});
  assert.match(expected, /\+console\.log\('changed'\);/);

  setWorkTree(t, repo, ".");
  assert.equal(reviewContent(repo, {}), expected);

  // Not setEnv, which would put "." back after the test.
  process.env.GIT_WORK_TREE = repo;
  assert.equal(reviewContent(repo, {}), expected);
  assert.equal(reviewContent(pkg, {}), expected);
});

test("a review from a subfolder with an explicit base does not list the new files", (t) => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  git(cwd, "commit", "--allow-empty", "-m", "init");
  fs.mkdirSync(path.join(cwd, "pkg"));
  // Git refuses every pathspec with these two together.
  setEnv(t, { GIT_GLOB_PATHSPECS: "1", GIT_NOGLOB_PATHSPECS: "1" });

  const target = resolveReviewTarget(path.join(cwd, "pkg"), { base: "main" });

  assert.equal(target.mode, "branch");
  assert.equal(target.baseRef, "main");
});

test("a review sees a new file with GIT_LITERAL_PATHSPECS set", (t) => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  git(cwd, "commit", "--allow-empty", "-m", "init");
  fs.writeFileSync(path.join(cwd, "new.js"), "console.log('new');\n");
  setEnv(t, { GIT_LITERAL_PATHSPECS: "1" });

  const target = resolveReviewTarget(cwd, {});

  assert.equal(target.mode, "working-tree");
  assert.match(collectReviewContext(cwd, target).content, /### new\.js\n```\nconsole\.log\('new'\);/);
});

test("resolveReviewTarget from a subfolder works with pathspec settings that git refuses together", (t) => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  git(cwd, "commit", "--allow-empty", "-m", "init");
  fs.mkdirSync(path.join(cwd, "pkg"));
  setEnv(t, { GIT_GLOB_PATHSPECS: "1", GIT_NOGLOB_PATHSPECS: "1" });

  assert.equal(resolveReviewTarget(path.join(cwd, "pkg"), {}).mode, "branch");

  fs.writeFileSync(path.join(cwd, "new.js"), "console.log('new');\n");

  assert.equal(resolveReviewTarget(path.join(cwd, "pkg"), {}).mode, "working-tree");
});

test("resolveReviewTarget falls back to branch diff when repo is clean", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v1');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  run("git", ["checkout", "-b", "feature/test"], { cwd });
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v2');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "change"], { cwd });

  const target = resolveReviewTarget(cwd, {});
  const context = collectReviewContext(cwd, target);

  assert.equal(target.mode, "branch");
  assert.match(target.label, /main/);
  assert.match(context.content, /Branch Diff/);
});

test("default branch names with special characters are passed to git literally", () => {
  const cwd = makeTempDir();
  const branchName = "main&branch-helper&x";
  const helperOutputPath = path.join(cwd, "branch-helper-output");
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "branch-helper.cmd"), "@echo branch-helper>branch-helper-output\r\n");
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('base');\n");
  run("git", ["add", "app.js", "branch-helper.cmd"], { cwd });
  run("git", ["commit", "-m", "base"], { cwd });
  run("git", ["branch", "-m", branchName], { cwd, shell: false });
  run("git", ["update-ref", `refs/remotes/origin/${branchName}`, branchName], { cwd, shell: false });
  run("git", ["symbolic-ref", "refs/remotes/origin/HEAD", `refs/remotes/origin/${branchName}`], {
    cwd,
    shell: false
  });
  run("git", ["checkout", "-b", "feature/test"], { cwd });
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('feature');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "feature"], { cwd });

  const target = resolveReviewTarget(cwd, {});
  const context = collectReviewContext(cwd, target);

  assert.equal(target.mode, "branch");
  assert.equal(target.baseRef, branchName);
  assert.match(context.content, /Branch Diff/);
  assert.equal(fs.existsSync(helperOutputPath), false);
});

test("a default branch name with special characters is passed to git literally when only the remote has it", () => {
  const cwd = makeTempDir();
  const branchName = "main&branch-helper&x";
  const helperOutputPath = path.join(cwd, "branch-helper-output");
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "branch-helper.cmd"), "@echo branch-helper>branch-helper-output\r\n");
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('base');\n");
  run("git", ["add", "app.js", "branch-helper.cmd"], { cwd });
  run("git", ["commit", "-m", "base"], { cwd });
  run("git", ["branch", "-m", branchName], { cwd });
  run("git", ["update-ref", `refs/remotes/origin/${branchName}`, branchName], { cwd });
  run("git", ["symbolic-ref", "refs/remotes/origin/HEAD", `refs/remotes/origin/${branchName}`], { cwd });
  run("git", ["checkout", "-b", "feature/test"], { cwd });
  git(cwd, "branch", "-D", branchName);
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('feature');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "feature"], { cwd });

  const target = resolveReviewTarget(cwd, {});
  const context = collectReviewContext(cwd, target);

  assert.equal(target.baseRef, `origin/${branchName}`);
  assert.match(context.content, /Branch Diff/);
  assert.equal(fs.existsSync(helperOutputPath), false);
});

// A repo with main and one more commit on feature, with main checked out, so a clone's origin/HEAD is origin/main.
function makeOriginWithFeature() {
  const origin = makeTempDir();
  initGitRepo(origin);
  fs.writeFileSync(path.join(origin, "app.js"), "console.log('base');\n");
  git(origin, "add", "app.js");
  git(origin, "commit", "-m", "base");
  git(origin, "checkout", "-b", "feature");
  fs.writeFileSync(path.join(origin, "app.js"), "console.log('feature');\n");
  git(origin, "commit", "-am", "feature");
  git(origin, "checkout", "main");
  return origin;
}

function cloneFeature(origin, ...options) {
  const clone = path.join(makeTempDir(), "clone");
  git(origin, "clone", ...options, "-b", "feature", origin, clone);
  return clone;
}

function hasRef(repo, ref) {
  return run("git", ["show-ref", "--verify", "--quiet", ref], { cwd: repo }).status === 0;
}

function assertRemoteOnlyMain(clone) {
  assert.equal(git(clone, "symbolic-ref", "refs/remotes/origin/HEAD").trim(), "refs/remotes/origin/main");
  assert.equal(hasRef(clone, "refs/remotes/origin/main"), true);
  assert.equal(hasRef(clone, "refs/heads/main"), false);
  for (const scope of [undefined, "branch"]) {
    const target = resolveReviewTarget(clone, { scope });
    assert.equal(target.baseRef, "origin/main");
    assert.equal(target.label, "branch diff against origin/main");
    assert.match(collectReviewContext(clone, target).content, /console\.log\('feature'\)/);
  }
}

test("a branch review in a clone with no local default branch runs against origin/<name>", () => {
  assertRemoteOnlyMain(cloneFeature(makeOriginWithFeature()));
});

test("a branch review in a single-branch clone runs against origin/<name> once the default branch is fetched", () => {
  const clone = cloneFeature(makeOriginWithFeature(), "--single-branch");
  git(clone, "fetch", "origin", "main:refs/remotes/origin/main");
  git(clone, "remote", "set-head", "origin", "main");
  assertRemoteOnlyMain(clone);
});

test("a clone with a local default branch still reviews against <name>", () => {
  const clone = cloneFeature(makeOriginWithFeature());
  git(clone, "branch", "main", "origin/main");

  const target = resolveReviewTarget(clone, {});

  assert.equal(target.baseRef, "main");
  assert.equal(target.label, "branch diff against main");
  assert.match(collectReviewContext(clone, target).content, /console\.log\('feature'\)/);
});

test("a clone with no origin/HEAD and no local default branch reviews against origin/main", () => {
  const clone = cloneFeature(makeOriginWithFeature());
  git(clone, "symbolic-ref", "--delete", "refs/remotes/origin/HEAD");

  const target = resolveReviewTarget(clone, {});

  assert.equal(target.baseRef, "origin/main");
  assert.equal(target.label, "branch diff against origin/main");
  assert.match(collectReviewContext(clone, target).content, /console\.log\('feature'\)/);
});

// Today's failure, kept on purpose: an origin/HEAD that points at a missing ref is not a usable base.
test("an origin/HEAD that points at a missing ref gives origin/<name> and fails at merge-base", () => {
  const clone = cloneFeature(makeOriginWithFeature());
  git(clone, "symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/gone");

  const target = resolveReviewTarget(clone, {});

  assert.equal(target.baseRef, "origin/gone");
  assert.throws(() => collectReviewContext(clone, target), /merge-base HEAD refs\/remotes\/origin\/gone/);
});

// A clone on feature with a tag on the newest commit that has the short name of the default branch.
function cloneWithTag(tag, { localMain, originHead }) {
  const clone = cloneFeature(makeOriginWithFeature());
  if (localMain) {
    git(clone, "branch", "main", "origin/main");
  }
  if (!originHead) {
    git(clone, "symbolic-ref", "--delete", "refs/remotes/origin/HEAD");
  }
  git(clone, "-c", "tag.gpgsign=false", "tag", tag, "HEAD");
  return clone;
}

for (const { name, localMain } of [
  { name: "main", localMain: true },
  { name: "origin/main", localMain: false }
]) {
  for (const originHead of [true, false]) {
    test(`a tag ${name} does not replace the default branch ${name}, ${originHead ? "with" : "without"} origin/HEAD`, () => {
      const clone = cloneWithTag(name, { localMain, originHead });

      for (const scope of ["branch", "auto"]) {
        const target = resolveReviewTarget(clone, { scope });
        const context = collectReviewContext(clone, target);

        assert.deepEqual(context.changedFiles, ["app.js"]);
        assert.match(context.content, /console\.log\('feature'\)/);
        assert.equal(target.baseRef, name);
        assert.equal(target.label, `branch diff against ${name}`);
        assert.ok(context.summary.startsWith(`Reviewing branch feature against ${name} from merge-base `), context.summary);
        assert.equal("baseFullRef" in context.target, false);
        // The companion prints this target with --json.
        assert.deepEqual(JSON.parse(JSON.stringify(target)), {
          mode: "branch",
          label: `branch diff against ${name}`,
          baseRef: name,
          explicit: scope === "branch"
        });
      }
    });
  }
}

test("a tag origin/gone does not replace a missing branch that origin/HEAD points at", () => {
  const clone = cloneWithTag("origin/gone", { localMain: false, originHead: true });
  git(clone, "symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/gone");

  const target = resolveReviewTarget(clone, { scope: "branch" });

  assert.equal(target.baseRef, "origin/gone");
  assert.throws(() => collectReviewContext(clone, target), /merge-base HEAD .*origin\/gone/);
});

test("--base main takes the tag main, as git does", () => {
  const clone = cloneWithTag("main", { localMain: true, originHead: true });

  const context = collectReviewContext(clone, resolveReviewTarget(clone, { base: "main" }));

  assert.deepEqual(context.changedFiles, []);
});

test("resolveReviewTarget honors explicit base overrides", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v1');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  run("git", ["checkout", "-b", "feature/test"], { cwd });
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v2');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "change"], { cwd });

  const target = resolveReviewTarget(cwd, { base: "main" });

  assert.equal(target.mode, "branch");
  assert.equal(target.baseRef, "main");
});

test("resolveReviewTarget requires an explicit base when no default branch can be inferred", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v1');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  run("git", ["branch", "-m", "feature-only"], { cwd });

  assert.throws(
    () => resolveReviewTarget(cwd, {}),
    /Unable to detect the repository default branch\. Pass --base <ref> or use --scope working-tree\./
  );
});

test("collectReviewContext keeps inline diffs for tiny adversarial reviews", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v1');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('INLINE_MARKER');\n");

  const target = resolveReviewTarget(cwd, {});
  const context = collectReviewContext(cwd, target);

  assert.equal(context.inputMode, "inline-diff");
  assert.equal(context.fileCount, 1);
  assert.match(context.collectionGuidance, /primary evidence/i);
  assert.match(context.content, /INLINE_MARKER/);
});

test("collectReviewContext skips untracked directories in working tree review", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v1');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });

  const nestedRepoDir = path.join(cwd, ".claude", "worktrees", "agent-test");
  fs.mkdirSync(nestedRepoDir, { recursive: true });
  initGitRepo(nestedRepoDir);

  const target = resolveReviewTarget(cwd, { scope: "working-tree" });
  const context = collectReviewContext(cwd, target);

  assert.match(context.content, /### \.claude\/worktrees\/agent-test\/\n\(skipped: directory\)/);
});

test("collectReviewContext skips broken untracked symlinks instead of crashing", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v1');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  fs.symlinkSync("missing-target", path.join(cwd, "broken-link"));

  const target = resolveReviewTarget(cwd, {});
  const context = collectReviewContext(cwd, target);

  assert.equal(target.mode, "working-tree");
  assert.match(context.content, /### broken-link/);
  assert.match(context.content, /skipped: broken symlink or unreadable file/i);
});

function makeThreeFileRepo() {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  // A line-ending warning on stderr would count toward a small byte limit.
  run("git", ["config", "core.autocrlf", "false"], { cwd });
  for (const name of ["a.js", "b.js", "c.js"]) {
    fs.writeFileSync(path.join(cwd, name), `export const value = "${name}-v1";\n`);
  }
  run("git", ["add", "a.js", "b.js", "c.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  return cwd;
}

function writeMarkers(cwd) {
  for (const letter of ["A", "B", "C"]) {
    fs.writeFileSync(path.join(cwd, `${letter.toLowerCase()}.js`), `export const value = "MARKER_${letter}";\n`);
  }
}

test("collectReviewContext puts the whole diff of 3 changed files inline, in the working tree and on a branch", () => {
  const cwd = makeThreeFileRepo();
  writeMarkers(cwd);
  const workingTree = collectReviewContext(cwd, resolveReviewTarget(cwd, {}));

  run("git", ["checkout", "-q", "-b", "feature"], { cwd });
  run("git", ["commit", "-qam", "change"], { cwd });
  const branch = collectReviewContext(cwd, resolveReviewTarget(cwd, { base: "main" }));

  for (const context of [workingTree, branch]) {
    assert.equal(context.inputMode, "inline-diff", context.mode);
    assert.equal(context.fileCount, 3, context.mode);
    assert.match(context.collectionGuidance, /primary evidence/);
    for (const letter of ["A", "B", "C"]) {
      assert.match(context.content, new RegExp(`\\+export const value = "MARKER_${letter}";`), context.mode);
    }
  }
});

test("collectReviewContext keeps a diff of exactly the byte limit inline, and not a diff one byte above it", () => {
  const cwd = makeThreeFileRepo();
  writeMarkers(cwd);
  const target = resolveReviewTarget(cwd, {});
  const { diffBytes } = collectReviewContext(cwd, target);

  assert.equal(collectReviewContext(cwd, target, { maxInlineDiffBytes: diffBytes }).inputMode, "inline-diff");
  assert.equal(collectReviewContext(cwd, target, { maxInlineDiffBytes: diffBytes - 1 }).inputMode, "self-collect");
});

test("collectReviewContext gives lightweight context above the file limit that a caller sets", () => {
  const cwd = makeThreeFileRepo();
  writeMarkers(cwd);

  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, {}), { maxInlineFiles: 2 });

  assert.equal(context.inputMode, "self-collect");
  assert.equal(context.fileCount, 3);
  assert.match(context.collectionGuidance, /lightweight summary/i);
  assert.match(context.collectionGuidance, /Read every file listed below with the view tool/);
  assert.match(context.collectionGuidance, /Each patch file holds the diff of one changed file, or git's one-line note on a merge conflict/);
  assert.doesNotMatch(context.content, /MARKER_[ABC]/);
  assert.match(context.content, /## Changed Files/);
});

test("collectReviewContext falls back to lightweight context for oversized single-file diffs", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "app.js"), "export const value = 'v1';\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  fs.writeFileSync(path.join(cwd, "app.js"), `export const value = '${"x".repeat(512)}';\n`);

  const target = resolveReviewTarget(cwd, {});
  const context = collectReviewContext(cwd, target, { maxInlineDiffBytes: 128 });

  assert.equal(context.fileCount, 1);
  assert.equal(context.inputMode, "self-collect");
  assert.ok(context.diffBytes > 128);
  assert.doesNotMatch(context.content, /xxx/);
  assert.match(context.content, /## Changed Files/);
});

test("collectReviewContext keeps the leading status column of an unstaged first line, inline and lightweight", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  for (const name of ["a.js", "b.js"]) {
    fs.writeFileSync(path.join(cwd, name), `export const value = "${name}-v1";\n`);
  }
  run("git", ["add", "a.js", "b.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  fs.writeFileSync(path.join(cwd, "a.js"), 'export const value = "unstaged";\n');
  fs.writeFileSync(path.join(cwd, "b.js"), 'export const value = "staged";\n');
  run("git", ["add", "b.js"], { cwd });

  const target = resolveReviewTarget(cwd, {});
  for (const includeDiff of [true, false]) {
    const { content } = collectReviewContext(cwd, target, { includeDiff });

    assert.ok(content.includes("## Git Status\n\n M a.js\nM  b.js\n"), content);
    assert.ok(content.includes("## Untracked Files\n\n(none)\n"), content);
  }
});

test("collectReviewContext keeps trailing white space of the last name in the status and file lists", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "a.js"), "export const value = 1;\n");
  run("git", ["add", "a.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  fs.writeFileSync(path.join(cwd, "z.js "), "export const value = 2;\n");

  const { content } = collectReviewContext(cwd, resolveReviewTarget(cwd, {}), { includeDiff: false });

  assert.ok(content.includes("## Git Status\n\n?? z.js \n\n"), content);
  assert.ok(content.includes("## Changed Files\n\nz.js \n\n"), content);
});

test("collectReviewContext keeps untracked file content in lightweight working tree context", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  for (const name of ["a.js", "b.js"]) {
    fs.writeFileSync(path.join(cwd, name), `export const value = "${name}-v1";\n`);
  }
  run("git", ["add", "a.js", "b.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  fs.writeFileSync(path.join(cwd, "a.js"), 'export const value = "TRACKED_MARKER_A";\n');
  fs.writeFileSync(path.join(cwd, "b.js"), 'export const value = "TRACKED_MARKER_B";\n');
  fs.writeFileSync(path.join(cwd, "new-risk.js"), 'export const value = "UNTRACKED_RISK_MARKER";\n');

  const target = resolveReviewTarget(cwd, {});
  const context = collectReviewContext(cwd, target, { maxInlineFiles: 0 });

  assert.equal(context.inputMode, "self-collect");
  assert.equal(context.fileCount, 3);
  assert.doesNotMatch(context.content, /TRACKED_MARKER_[AB]/);
  assert.match(context.content, /## Untracked Files/);
  assert.match(context.content, /UNTRACKED_RISK_MARKER/);
});

test("collectReviewContext reads an untracked file whose name git would quote", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "a.js"), "export const value = 1;\n");
  run("git", ["add", "a.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  fs.writeFileSync(path.join(cwd, "naïve café.js"), 'export const value = "QUOTED_NAME_MARKER";\n');

  const state = getWorkingTreeState(cwd);
  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, {}));

  assert.deepEqual(state.untracked, ["naïve café.js"]);
  assert.match(context.content, /### naïve café\.js\n```\nexport const value = "QUOTED_NAME_MARKER";\n```/);
});

test("collectReviewContext reads an untracked file whose name git would quote in lightweight context", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "a.js"), "export const value = 1;\n");
  run("git", ["add", "a.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  fs.writeFileSync(path.join(cwd, "café.js"), 'export const value = "LIGHTWEIGHT_QUOTED_MARKER";\n');

  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, {}), { maxInlineFiles: 0 });

  assert.equal(context.inputMode, "self-collect");
  assert.deepEqual(context.changedFiles, ["café.js"]);
  assert.match(context.content, /### café\.js\n```\nexport const value = "LIGHTWEIGHT_QUOTED_MARKER";\n```/);
});

// A trailing no-break space on the last name checks that the name lists do not trim the unquoted name.
const QUOTED_NAMES = ["café.js", "café.js "];

test("collectReviewContext lists a staged and unstaged file whose name git would quote once, by its real name", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  for (const name of QUOTED_NAMES) {
    fs.writeFileSync(path.join(cwd, name), "export const value = 1;\n");
  }
  run("git", ["add", ...QUOTED_NAMES], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  for (const name of QUOTED_NAMES) {
    fs.writeFileSync(path.join(cwd, name), "export const value = 2;\n");
  }
  run("git", ["add", ...QUOTED_NAMES], { cwd });
  for (const name of QUOTED_NAMES) {
    fs.writeFileSync(path.join(cwd, name), "export const value = 3;\n");
  }

  const state = getWorkingTreeState(cwd);
  const lightweight = collectReviewContext(cwd, resolveReviewTarget(cwd, {}), { includeDiff: false });
  const inline = collectReviewContext(cwd, resolveReviewTarget(cwd, {}), { includeDiff: true });

  assert.deepEqual(state.staged.toSorted(), QUOTED_NAMES.toSorted());
  assert.deepEqual(state.unstaged.toSorted(), QUOTED_NAMES.toSorted());
  assert.equal(lightweight.fileCount, 2);
  assert.deepEqual(lightweight.changedFiles, QUOTED_NAMES.toSorted());
  assert.match(lightweight.content, /## Changed Files\n\ncafé\.js\n/);
  assert.match(inline.content, /^MM café\.js$/m);
  for (const name of QUOTED_NAMES) {
    assert.ok(inline.content.includes(`\ndiff --git a/${name} b/${name}\n`), name);
  }
  assert.doesNotMatch(inline.content, /\\303/);
});

test("collectReviewContext reads an untracked file with a tab in its name", { skip: process.platform === "win32" }, () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "a.js"), "export const value = 1;\n");
  run("git", ["add", "a.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  fs.writeFileSync(path.join(cwd, "tab\tname.js"), 'export const value = "TAB_NAME_MARKER";\n');

  const state = getWorkingTreeState(cwd);
  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, {}));

  assert.deepEqual(state.untracked, ["tab\tname.js"]);
  assert.match(context.content, /TAB_NAME_MARKER/);
});

test("collectReviewContext lists branch files whose names git would quote by their real names", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "a.js"), "export const value = 1;\n");
  run("git", ["add", "a.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  run("git", ["checkout", "-b", "feature"], { cwd });
  for (const name of QUOTED_NAMES) {
    fs.writeFileSync(path.join(cwd, name), "export const value = 2;\n");
  }
  run("git", ["add", ...QUOTED_NAMES], { cwd });
  run("git", ["commit", "-m", "add"], { cwd });

  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, { base: "main" }), { includeDiff: false });

  assert.deepEqual(context.changedFiles, QUOTED_NAMES);
  assert.equal(context.fileCount, 2);
  assert.match(context.content, /## Changed Files\n\ncafé\.js\n/);
});

test("collectReviewContext never reads the target of an untracked symlink", () => {
  const secretDir = makeTempDir("copilot plugin secret ");
  const secretFile = path.join(secretDir, "id_key");
  fs.writeFileSync(secretFile, "SECRET_TARGET_MARKER\n");

  for (const extraFiles of [[], ["b.js", "c.js"]]) {
    const cwd = makeTempDir();
    initGitRepo(cwd);
    fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v1');\n");
    run("git", ["add", "app.js"], { cwd });
    run("git", ["commit", "-m", "init"], { cwd });
    for (const name of extraFiles) {
      fs.writeFileSync(path.join(cwd, name), "export {};\n");
    }
    fs.symlinkSync(secretFile, path.join(cwd, "linked-key"));

    const context = collectReviewContext(cwd, resolveReviewTarget(cwd, {}), extraFiles.length ? { maxInlineFiles: 2 } : {});

    assert.equal(context.inputMode, extraFiles.length ? "self-collect" : "inline-diff");
    assert.match(context.content, /### linked-key\n\(skipped: symlink\)/);
    assert.doesNotMatch(context.content, /SECRET_TARGET_MARKER/);
  }
});

// A junction needs no extra rights on Windows; elsewhere git lists a folder link as one entry.
const FOLDER_LINK = process.platform === "win32" ? "junction" : "dir";

// The inline context, the lightweight context and the untracked.md patch file, joined.
function untrackedOutputs(cwd) {
  const target = resolveReviewTarget(cwd, {});
  const lightweight = collectReviewContext(cwd, target, { maxInlineFiles: 0 });
  const dir = makeTempDir();
  writeReviewPatches(lightweight, dir);
  return [
    collectReviewContext(cwd, target).content,
    lightweight.content,
    fs.readFileSync(path.join(dir, "untracked.md"), "utf8")
  ];
}

test("an untracked file behind a folder link or junction that leads outside the repo or into .git is not read", () => {
  const base = makeTempDir();
  const cwd = path.join(base, "repo");
  const outside = path.join(base, "outside");
  // A sibling whose name starts with the repo's name is still outside it.
  const sibling = path.join(base, "repo2");
  for (const dir of [cwd, outside, sibling, path.join(cwd, "sub"), path.join(cwd, "inner")]) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(path.join(outside, "key.txt"), "SECRET_OUTSIDE_MARKER\n");
  fs.writeFileSync(path.join(sibling, "key.txt"), "SECRET_SIBLING_MARKER\n");
  initGitRepo(cwd);
  // The repo's .git/config can hold a token, as in a remote URL.
  run("git", ["config", "review.marker", "SECRET_GIT_MARKER"], { cwd });
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v1');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  fs.writeFileSync(path.join(cwd, "sub", "plain.txt"), "PLAIN_INSIDE\n");
  fs.writeFileSync(path.join(cwd, "..notes.txt"), "DOTS_INSIDE\n");
  // Names that only start with ".git" are not the .git folder.
  fs.mkdirSync(path.join(cwd, ".github"));
  fs.writeFileSync(path.join(cwd, ".github", "ci.yml"), "GITHUB_INSIDE\n");
  fs.writeFileSync(path.join(cwd, ".gitattributes"), "GITATTRIBUTES_INSIDE\n");
  fs.writeFileSync(path.join(cwd, "inner", "ok.txt"), "INNER_INSIDE\n");
  fs.symlinkSync(outside, path.join(cwd, "linkdir"), FOLDER_LINK);
  fs.symlinkSync(outside, path.join(cwd, "sub", "linkdir"), FOLDER_LINK);
  fs.symlinkSync(sibling, path.join(cwd, "siblink"), FOLDER_LINK);
  fs.symlinkSync(path.join(cwd, "inner"), path.join(cwd, "innerlink"), FOLDER_LINK);
  fs.symlinkSync(path.join(cwd, ".git"), path.join(cwd, "gitlink"), FOLDER_LINK);

  for (const output of untrackedOutputs(cwd)) {
    assert.doesNotMatch(output, /SECRET_OUTSIDE_MARKER|SECRET_SIBLING_MARKER|SECRET_GIT_MARKER/);
    assert.match(output, /PLAIN_INSIDE/);
    assert.match(output, /DOTS_INSIDE/);
    assert.match(output, /GITHUB_INSIDE/);
    assert.match(output, /GITATTRIBUTES_INSIDE/);
    assert.match(output, /INNER_INSIDE/);
    // Git for Windows lists the files behind a junction; each becomes the junction itself.
    for (const link of ["linkdir", "sub/linkdir", "siblink", "gitlink", "innerlink"]) {
      assert.match(output, new RegExp(`### ${link}\\n\\(skipped: symlink\\)`), link);
      assert.doesNotMatch(output, new RegExp(`(### |\\?\\? )${link}/`), link);
    }
    assert.doesNotMatch(output, /linkdir\/key\.txt|siblink\/key\.txt|gitlink\/config|innerlink\/ok\.txt/);
  }
});

// Each mock matches one path and passes every other path to the real function.
function mockRealpath(t, match, answer) {
  const native = fs.realpathSync.native;
  t.mock.method(fs.realpathSync, "native", (filePath, ...rest) =>
    path.resolve(String(filePath)) === path.resolve(match) ? answer() : native(filePath, ...rest)
  );
}

// The paths match git's root, which the code uses: a temp folder can differ from it (/var is
// /private/var on macOS).
function makeRepoWithUntrackedFile() {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v1');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  fs.writeFileSync(path.join(cwd, "plain.txt"), "SECRET_MOCKED_MARKER\n");
  const root = git(cwd, "rev-parse", "--show-toplevel").trim();
  return { cwd, root, file: path.join(root, "plain.txt") };
}

test("an untracked file whose real path is outside the repo is skipped as a symlink", (t) => {
  const { cwd, file } = makeRepoWithUntrackedFile();
  mockRealpath(t, file, () => path.join(makeTempDir(), "plain.txt"));

  for (const output of untrackedOutputs(cwd)) {
    assert.match(output, /### plain\.txt\n\(skipped: symlink\)/);
    assert.doesNotMatch(output, /SECRET_MOCKED_MARKER/);
  }
});

test("an untracked file whose real path is in a .git folder, in any case, is skipped as a symlink", (t) => {
  for (const folder of [".git", ".GIT", path.join("vendor", "lib", ".git")]) {
    const { cwd, root, file } = makeRepoWithUntrackedFile();
    mockRealpath(t, file, () => path.join(fs.realpathSync.native(root), folder, "config"));

    for (const output of untrackedOutputs(cwd)) {
      assert.match(output, /### plain\.txt\n\(skipped: symlink\)/, folder);
      assert.doesNotMatch(output, /SECRET_MOCKED_MARKER/);
    }
    t.mock.restoreAll();
  }
});

test(
  "an untracked file whose real path is on another drive is skipped as a symlink",
  { skip: process.platform !== "win32" && "only Windows has drive letters" },
  (t) => {
    const { cwd, file } = makeRepoWithUntrackedFile();
    const otherDrive = path.parse(fs.realpathSync.native(cwd)).root.startsWith("Z") ? "Y:\\" : "Z:\\";
    mockRealpath(t, file, () => `${otherDrive}elsewhere\\plain.txt`);

    for (const output of untrackedOutputs(cwd)) {
      assert.match(output, /### plain\.txt\n\(skipped: symlink\)/);
      assert.doesNotMatch(output, /SECRET_MOCKED_MARKER/);
    }
  }
);

for (const which of ["the file", "the repo root"]) {
  test(`an untracked file whose real path cannot be read for ${which} is skipped as unreadable`, (t) => {
    const { cwd, root, file } = makeRepoWithUntrackedFile();
    mockRealpath(t, which === "the file" ? file : root, () => {
      throw Object.assign(new Error("no such file"), { code: "ENOENT" });
    });

    for (const output of untrackedOutputs(cwd)) {
      assert.match(output, /### plain\.txt\n\(skipped: broken symlink or unreadable file\)/);
      assert.doesNotMatch(output, /SECRET_MOCKED_MARKER/);
    }
  });
}

test("collectReviewContext skips an untracked file that disappears while it is checked", (t) => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v1');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  fs.writeFileSync(path.join(cwd, "vanishing.js"), "export {};\n");
  const lstatSync = fs.lstatSync;
  t.mock.method(fs, "lstatSync", (filePath, ...rest) => {
    if (String(filePath).endsWith("vanishing.js")) {
      throw Object.assign(new Error("no such file"), { code: "ENOENT" });
    }
    return lstatSync(filePath, ...rest);
  });

  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, {}));

  assert.match(context.content, /### vanishing\.js\n\(skipped: broken symlink or unreadable file\)/);
});

test("collectReviewContext works in a repository path with spaces and shell characters", () => {
  const cwd = makeTempDir("copilot plugin test & repo ");
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v1');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('SPACE_MARKER');\n");

  const target = resolveReviewTarget(cwd, {});
  const context = collectReviewContext(cwd, target);

  assert.equal(target.mode, "working-tree");
  assert.equal(fs.realpathSync.native(context.repoRoot), fs.realpathSync.native(cwd));
  assert.equal(context.inputMode, "inline-diff");
  assert.match(context.content, /SPACE_MARKER/);
});

test("collectReviewContext starts no fsmonitor hook or textconv program", () => {
  const cwd = makeTempDir("copilot plugin test ");
  const toolsDir = makeTempDir("copilot plugin tools ");
  const fsmonitorMarker = path.join(toolsDir, "fsmonitor-ran");
  const textconvMarker = path.join(toolsDir, "textconv-ran");
  const fsmonitorHook = path.join(toolsDir, "fsmonitor.cjs");
  const textconv = path.join(toolsDir, "textconv.cjs");
  fs.writeFileSync(fsmonitorHook, `require("node:fs").writeFileSync(${JSON.stringify(fsmonitorMarker)}, "ran");\n`);
  fs.writeFileSync(
    textconv,
    `const fs = require("node:fs");
fs.writeFileSync(${JSON.stringify(textconvMarker)}, "ran");
process.stdout.write(fs.readFileSync(process.argv[2]));\n`
  );
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, ".gitattributes"), "*.txt diff=marker\n");
  fs.writeFileSync(path.join(cwd, "notes.txt"), "v1\n");
  run("git", ["add", ".gitattributes", "notes.txt"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  run("git", ["checkout", "-b", "feature/test"], { cwd });
  fs.writeFileSync(path.join(cwd, "notes.txt"), "v2\n");
  run("git", ["commit", "-am", "change"], { cwd });
  fs.writeFileSync(path.join(cwd, "notes.txt"), "v3\n");
  run("git", ["config", "core.fsmonitor", nodeCommand(fsmonitorHook)], { cwd });
  run("git", ["config", "diff.marker.textconv", nodeCommand(textconv)], { cwd });

  const workingTree = collectReviewContext(cwd, resolveReviewTarget(cwd, { scope: "working-tree" }));
  const branch = collectReviewContext(cwd, resolveReviewTarget(cwd, { base: "main" }));

  assert.match(workingTree.content, /\+v3/);
  assert.match(branch.content, /\+v2/);
  assert.equal(fs.existsSync(fsmonitorMarker), false, "fsmonitor hook ran");
  assert.equal(fs.existsSync(textconvMarker), false, "textconv program ran");

  run("git", ["status"], { cwd });
  run("git", ["diff"], { cwd });
  assert.equal(fs.existsSync(fsmonitorMarker), true, "plain git status runs the configured hook");
  assert.equal(fs.existsSync(textconvMarker), true, "plain git diff runs the configured textconv");
});

test("collectReviewContext starts no program to check commit signatures", () => {
  const cwd = makeTempDir("copilot plugin test ");
  const toolsDir = makeTempDir("copilot plugin tools ");
  const marker = path.join(toolsDir, "gpg-ran");
  const gpg = path.join(toolsDir, "gpg.sh");
  writeExecutable(gpg, `#!/bin/sh\necho ran > '${marker.replace(/\\/g, "/")}'\n`);
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v1');\n");
  git(cwd, "add", "app.js");
  git(cwd, "commit", "-m", "init");
  git(cwd, "checkout", "-b", "feature/test");
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v2');\n");
  git(cwd, "commit", "-am", "signed change");
  // Git starts the program for any commit with this header, so the test needs no real key.
  const signature = "gpgsig -----BEGIN PGP SIGNATURE-----\n \n c3RhbmQtaW4=\n -----END PGP SIGNATURE-----\n";
  const signed = run("git", ["hash-object", "-t", "commit", "-w", "--stdin"], {
    cwd,
    input: git(cwd, "cat-file", "commit", "HEAD").replace(/^committer .*\n/m, (line) => line + signature)
  });
  assert.equal(signed.status, 0, signed.stderr);
  git(cwd, "update-ref", "refs/heads/feature/test", signed.stdout.trim());
  git(cwd, "config", "log.showSignature", "true");
  // A user's global gpg.format would make git read another setting than gpg.program.
  git(cwd, "config", "gpg.format", "openpgp");
  git(cwd, "config", "gpg.program", gpg.replace(/\\/g, "/"));

  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, { base: "main" }));

  assert.match(context.content, /## Commit Log\n\n[^\n]* signed change\n/);
  assert.equal(fs.existsSync(marker), false, "signature program ran");

  git(cwd, "log", "--oneline");
  assert.equal(fs.existsSync(marker), true, "plain git log runs the configured signature program");
});

// Git runs the program through its own shell, on Windows too, so the path has forward slashes.
function makeMarkerProgram(name) {
  const dir = makeTempDir("copilot-plugin-tools-");
  const marker = path.join(dir, "ran");
  const program = path.join(dir, name);
  writeExecutable(program, `#!/bin/sh\necho ran > '${marker.replace(/\\/g, "/")}'\nexit 1\n`);
  return { marker, command: `'${program.replace(/\\/g, "/")}'` };
}

// Marks a repo as a partial clone. A fetch of a missing object then starts the program.
function configurePartialClone(repo, sshCommand) {
  git(repo, "config", "core.repositoryformatversion", "1");
  git(repo, "config", "extensions.partialClone", "origin");
  git(repo, "config", "remote.origin.url", "ssh://example.invalid/repo");
  git(repo, "config", "remote.origin.promisor", "true");
  git(repo, "config", "protocol.ssh.allow", "always");
  git(repo, "config", "core.sshCommand", sshCommand);
}

function removeObject(repo, id) {
  const objects = path.resolve(repo, git(repo, "rev-parse", "--git-path", "objects").trim());
  const file = path.join(objects, id.slice(0, 2), id.slice(2));
  // Git makes a loose object read-only, and Windows does not delete such a file.
  fs.chmodSync(file, 0o666);
  fs.rmSync(file);
}

// Reads the repo in each way that a review does: inline and with patch files, for the branch and the working tree.
function reviewEachWay(cwd) {
  return [{ base: "main" }, { scope: "working-tree" }].map((options) => {
    const target = resolveReviewTarget(cwd, options);
    writeReviewPatches(collectReviewContext(cwd, target, { maxInlineFiles: 0 }), makeTempDir());
    return collectReviewContext(cwd, target).content;
  });
}

test("a review starts no diff program from the config of a changed submodule", () => {
  const cwd = makeSubmoduleRepo();
  const inner = path.join(cwd, "sub");
  const attributes = path.resolve(inner, git(inner, "rev-parse", "--git-path", "info/attributes").trim());
  fs.mkdirSync(path.dirname(attributes), { recursive: true });
  fs.writeFileSync(attributes, "*.txt diff=marker\n");

  for (const setting of ["diff.external", "diff.marker.command", "diff.marker.textconv"]) {
    const { marker, command } = makeMarkerProgram("diff.sh");
    git(inner, "config", setting, command);

    const [branch, workingTree] = reviewEachWay(cwd);

    assert.equal(fs.existsSync(marker), false, `${setting} program ran`);
    assert.match(branch, /^Submodule sub [0-9a-f]+\.\.[0-9a-f]+:\n  > change\n/m);
    assert.match(workingTree, /^Submodule sub contains modified content$/m);

    for (const range of [["main..HEAD"], []]) {
      run("git", ["diff", "--submodule=diff", ...range], { cwd });
      assert.equal(fs.existsSync(marker), true, `plain git diff runs ${setting}`);
      fs.rmSync(marker);
    }
    git(inner, "config", "--unset", setting);
  }
});

test("a review of a dirty submodule starts no fsmonitor hook from the submodule's config", () => {
  const cwd = makeSubmoduleRepo();
  const { marker, command } = makeMarkerProgram("fsmonitor.sh");
  git(path.join(cwd, "sub"), "config", "core.fsmonitor", command);

  const [, workingTree] = reviewEachWay(cwd);

  assert.match(workingTree, /^Submodule sub contains modified content$/m);
  assert.equal(fs.existsSync(marker), false, "fsmonitor hook ran");

  git(cwd, "status");
  assert.equal(fs.existsSync(marker), true, "plain git status runs the hook of the submodule");
});

test("a review fetches no missing object of a submodule", () => {
  const cwd = makeSubmoduleRepo();
  const inner = path.join(cwd, "sub");
  const { marker, command } = makeMarkerProgram("ssh.sh");
  configurePartialClone(inner, command);
  removeObject(inner, git(inner, "rev-parse", "HEAD~1:inner.txt").trim());
  removeObject(inner, git(inner, "rev-parse", "HEAD~1").trim());

  const [branch, workingTree] = reviewEachWay(cwd);

  assert.match(branch, /^Submodule sub [0-9a-f]+\.\.\.[0-9a-f]+ \(commits not present\)$/m);
  assert.match(workingTree, /^Submodule sub contains modified content$/m);
  assert.equal(fs.existsSync(marker), false, "ssh program ran");

  run("git", ["diff", "--submodule=diff", "main..HEAD"], { cwd });
  assert.equal(fs.existsSync(marker), true, "plain git diff fetches the missing object");
});

const MISSING_OBJECT_TEXT =
  "The repository lacks an object that this review needs, as a partial clone can. A review does not fetch it, because that can start a program from the repository's git config. Claude must not fetch it either: only the user can decide to trust the repository. Run the review in a full clone, or see the README of the plugin.";

// The base has another text of app.js, so a review needs the blob of that text, and the tree and the commit of the base.
function makePartialClone() {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v1');\n");
  git(cwd, "add", "app.js");
  git(cwd, "commit", "-m", "init");
  const blob = git(cwd, "rev-parse", "HEAD:app.js").trim();
  git(cwd, "checkout", "-b", "feature/test");
  fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v2');\n");
  git(cwd, "commit", "-am", "change");
  const { marker, command } = makeMarkerProgram("ssh.sh");
  configurePartialClone(cwd, command);
  return { cwd, blob, marker };
}

test("a review of a partial clone that has each object it needs works", () => {
  const { cwd, marker } = makePartialClone();

  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, { base: "main" }));

  assert.match(context.content, /-console\.log\('v1'\);\n\+console\.log\('v2'\);/);
  assert.equal(fs.existsSync(marker), false, "ssh program ran");
});

test("a review fetches no missing object, and its error says what to do", (t) => {
  const { cwd, blob, marker } = makePartialClone();
  const target = resolveReviewTarget(cwd, { base: "main" });
  const context = collectReviewContext(cwd, target, { maxInlineFiles: 0 });
  removeObject(cwd, blob);
  const assertStops = (review) => {
    assert.throws(review, (error) => {
      assert.equal(fs.existsSync(marker), false, "ssh program ran");
      return error.message.includes(blob) && error.message.endsWith(MISSING_OBJECT_TEXT);
    });
  };
  const reviewBranch = () => {
    assertStops(() => collectReviewContext(cwd, target));
    assertStops(() => writeReviewPatches(context, makeTempDir()));
  };

  reviewBranch();
  setEnv(t, { GIT_NO_LAZY_FETCH: "0", GIT_ALLOW_PROTOCOL: "ssh" });
  reviewBranch();
  assert.throws(
    () => collectReviewContext(cwd, resolveReviewTarget(cwd, { base: "no-such-branch" })),
    (error) => /no-such-branch/.test(error.message) && !error.message.includes(MISSING_OBJECT_TEXT)
  );

  // The change is now staged. With a limit of 0 bytes the size measurement stops early, so the inline diff fails.
  git(cwd, "reset", "--soft", "main");
  const stagedTarget = resolveReviewTarget(cwd, { scope: "working-tree" });
  assertStops(() => collectReviewContext(cwd, stagedTarget, { maxInlineDiffBytes: 0, includeDiff: true }));

  run("git", ["diff", "--cached"], { cwd });
  assert.equal(fs.existsSync(marker), true, "plain git diff fetches the missing object");
});

for (const [kind, revision] of [["tree", "main^{tree}"], ["commit", "main"]]) {
  test(`a review fetches no missing ${kind} of the base, and its error says what to do`, () => {
    const { cwd, marker } = makePartialClone();
    const id = git(cwd, "rev-parse", revision).trim();
    removeObject(cwd, id);

    assert.throws(
      () => collectReviewContext(cwd, resolveReviewTarget(cwd, { base: "main" })),
      (error) => error.message.includes(id) && error.message.endsWith(MISSING_OBJECT_TEXT)
    );
    assert.equal(fs.existsSync(marker), false, "ssh program ran");

    run("git", ["diff", "main..HEAD"], { cwd });
    assert.equal(fs.existsSync(marker), true, `plain git diff fetches the missing ${kind}`);
  });
}

for (const [kind, revision] of [["tree", "HEAD^{tree}"], ["commit", "HEAD"]]) {
  test(`a review of a staged change fetches no missing ${kind} of HEAD, and its error says what to do`, () => {
    const { cwd, marker } = makePartialClone();
    fs.writeFileSync(path.join(cwd, "app.js"), "console.log('v3');\n");
    git(cwd, "add", "app.js");
    removeObject(cwd, git(cwd, "rev-parse", revision).trim());

    assert.throws(
      () => collectReviewContext(cwd, resolveReviewTarget(cwd, { scope: "working-tree" })),
      (error) => error.message.endsWith(MISSING_OBJECT_TEXT)
    );
    assert.equal(fs.existsSync(marker), false, "ssh program ran");

    run("git", ["status"], { cwd });
    assert.equal(fs.existsSync(marker), true, `plain git status fetches the missing ${kind}`);
  });
}

test("formatGitFailure explains only a missing object", () => {
  const failure = (stderr) => ({ command: "git", args: ["diff"], status: 128, signal: null, stdout: "", stderr, error: null });
  const sha1 = "a1".repeat(20);
  const sha256 = "a1".repeat(32);

  for (const stderr of [
    "warning: lazy fetching disabled; some objects may not be available\n",
    "fatal: transport 'ssh' not allowed\n",
    "error: bad tree object HEAD\n",
    "fatal: bad object HEAD\n",
    ...[sha1, sha256].flatMap((id) => [
      `fatal: unable to read ${id}\n`,
      `fatal: unable to read tree (${id})\n`,
      `error: Could not read ${id}\nfatal: Not a valid commit name main\n`,
      `fatal: could not fetch ${id} from promisor remote\n`
    ])
  ]) {
    assert.equal(formatGitFailure(failure(stderr)), `git diff: exit=128: ${stderr.trim()}\n${MISSING_OBJECT_TEXT}`);
  }
  for (const stderr of [
    "fatal: bad revision 'x'\n",
    "fatal: could not read Username for 'https://example.invalid'\n",
    `fatal: bad object ${sha1}\n`,
    "fatal: bad object HEADER\n"
  ]) {
    assert.equal(formatGitFailure(failure(stderr)), `git diff: exit=128: ${stderr.trim()}`);
  }
});

test("each git process of the plugin gets the environment that stops a fetch", async (t) => {
  const env = gitEnv({ KEPT: "yes", GIT_NO_LAZY_FETCH: "0", GIT_ALLOW_PROTOCOL: "ssh" });
  assert.deepEqual(env, { KEPT: "yes", GIT_NO_LAZY_FETCH: "1", GIT_ALLOW_PROTOCOL: "" });

  const cwd = makeTempDir();
  initGitRepo(cwd);
  const trace = path.join(makeTempDir(), "trace");
  // Git writes the listed variables of each of its processes to the trace, but no empty one.
  setEnv(t, {
    GIT_NO_LAZY_FETCH: "0",
    GIT_ALLOW_PROTOCOL: "ssh",
    GIT_TRACE2_EVENT: trace,
    GIT_TRACE2_ENV_VARS: "GIT_NO_LAZY_FETCH,GIT_ALLOW_PROTOCOL"
  });
  for (const call of [
    () => ensureGitRepository(cwd),
    () => resolveWorkspaceRootWithin(cwd, 30000),
    () => getWorkingTreeState(cwd, cwd)
  ]) {
    fs.writeFileSync(trace, "");
    await call();
    const events = fs.readFileSync(trace, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));
    const starts = events.filter(({ event }) => event === "start");
    const variables = events.filter(({ event, param }) => event === "def_param" && param.startsWith("GIT_"));
    assert.ok(starts.length > 0, String(call));
    assert.deepEqual(
      variables.map(({ param, value }) => `${param}=${value}`),
      starts.map(() => "GIT_NO_LAZY_FETCH=1"),
      String(call)
    );
  }
});

test("the empty GIT_ALLOW_PROTOCOL stops a fetch by itself", () => {
  const { cwd, blob, marker } = makePartialClone();
  removeObject(cwd, blob);
  // Git before 2.45 does not know GIT_NO_LAZY_FETCH, so only the other variable protects a review there.
  const { GIT_NO_LAZY_FETCH, ...oldGitEnv } = gitEnv();
  const { GIT_ALLOW_PROTOCOL, ...unprotectedEnv } = oldGitEnv;

  const result = run("git", ["diff", "main..HEAD"], { cwd, env: oldGitEnv });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /transport 'ssh' not allowed/);
  assert.equal(fs.existsSync(marker), false, "ssh program ran");

  run("git", ["diff", "main..HEAD"], { cwd, env: unprotectedEnv });
  assert.equal(fs.existsSync(marker), true, "git diff without the variable fetches the missing object");
});

test("collectReviewContext leaves .git/index unchanged when cached file data is stale", () => {
  const cwd = makeTempDir("copilot plugin test ");
  initGitRepo(cwd);
  const filePath = path.join(cwd, "app.js");
  fs.writeFileSync(filePath, "console.log('v1');\n");
  run("git", ["add", "app.js"], { cwd });
  run("git", ["commit", "-m", "init"], { cwd });
  fs.writeFileSync(filePath, "console.log('v2');\n");
  run("git", ["add", "app.js"], { cwd });
  const touchedAt = new Date(Date.now() - 3600 * 1000);
  fs.utimesSync(filePath, touchedAt, touchedAt);
  const indexFile = path.join(cwd, ".git", "index");
  const before = sha256File(indexFile);

  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, { scope: "working-tree" }));

  assert.equal(sha256File(indexFile), before);
  assert.match(context.summary, /1 staged, 0 unstaged/);
  run("git", ["status"], { cwd });
  assert.notEqual(sha256File(indexFile), before, "plain git status refreshes the stale index entry");
});

// The diff that writeReviewPatches splits, as raw bytes.
function diffBytes(cwd, ...args) {
  return gitBytes(cwd, "-c", "core.quotePath=false", "diff", ...DIFF_ARGS, ...args);
}

function readPatches(entries) {
  return Buffer.concat(entries.map(({ file }) => fs.readFileSync(file)));
}

// A branch with a changed submodule, an ordinary file after it, a binary file, CRLF lines and a file
// with no new line at its end. The submodule's own file is left modified in its working tree.
function makeSubmoduleRepo() {
  const sub = makeTempDir();
  initGitRepo(sub);
  fs.writeFileSync(path.join(sub, "inner.txt"), "inner v1\n");
  git(sub, "add", "inner.txt");
  git(sub, "commit", "-qm", "init");

  const cwd = makeTempDir();
  initGitRepo(cwd);
  git(cwd, "config", "core.autocrlf", "false");
  fs.writeFileSync(path.join(cwd, "bin.dat"), Buffer.from([0, 1, 2, 3]));
  fs.writeFileSync(path.join(cwd, "crlf.txt"), "one\r\ntwo\r\n");
  fs.writeFileSync(path.join(cwd, "nonl.txt"), "no end");
  fs.writeFileSync(path.join(cwd, "z.txt"), "z v1\n");
  git(cwd, "add", "bin.dat", "crlf.txt", "nonl.txt", "z.txt");
  git(cwd, "-c", "protocol.file.allow=always", "submodule", "add", "-q", sub, "sub");
  git(cwd, "commit", "-qm", "init");
  git(cwd, "checkout", "-q", "-b", "feature");

  const inner = path.join(cwd, "sub");
  initGitRepo(inner);
  fs.writeFileSync(path.join(inner, "inner.txt"), "inner v2\n");
  git(inner, "commit", "-qam", "change");
  fs.writeFileSync(path.join(cwd, "bin.dat"), Buffer.from([0, 9, 8, 7, 6]));
  fs.writeFileSync(path.join(cwd, "crlf.txt"), "one\r\nTWO\r\n");
  fs.writeFileSync(path.join(cwd, "nonl.txt"), "still no end");
  fs.writeFileSync(path.join(cwd, "z.txt"), "z v2\n");
  git(cwd, "add", "bin.dat", "crlf.txt", "nonl.txt", "sub", "z.txt");
  git(cwd, "commit", "-qm", "change");
  fs.writeFileSync(path.join(inner, "inner.txt"), "inner dirty\n");
  return cwd;
}

test("writeReviewPatches splits a branch diff into exact patches at each file and submodule header", () => {
  const cwd = makeSubmoduleRepo();
  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, { base: "main" }), { maxInlineFiles: 0 });
  const dir = makeTempDir();

  const entries = writeReviewPatches(context, dir);

  const mergeBase = git(cwd, "merge-base", "HEAD", "main").trim();
  assert.ok(readPatches(entries).equals(diffBytes(cwd, `${mergeBase}..HEAD`)));
  assert.ok(entries.every(({ file, lines }) => lines === countLines(fs.readFileSync(file, "latin1"))));
  const names = ["001", "002", "003", "004", "005"].map((number) => `branch-${number}.patch`);
  assert.deepEqual(entries.map(({ file }) => path.basename(file)), names);
  assert.deepEqual(fs.readdirSync(dir).sort(), names);
  const labels = entries.map(({ label }) => label);
  assert.deepEqual(labels.slice(0, 3), ["diff --git a/bin.dat b/bin.dat", "diff --git a/crlf.txt b/crlf.txt", "diff --git a/nonl.txt b/nonl.txt"]);
  assert.match(labels[3], /^Submodule sub [0-9a-f]+\.\.[0-9a-f]+:$/);
  assert.equal(labels[4], "diff --git a/z.txt b/z.txt");
  const [binary, crlf, noNewLine, submodule] = entries.map(({ file }) => fs.readFileSync(file, "latin1"));
  assert.match(binary, /GIT binary patch/);
  assert.match(crlf, /\+TWO\r\n/);
  assert.match(noNewLine, /\+still no end\n\\ No newline at end of file\n$/);
  assert.match(submodule, /^[^\n]+:\n  > change\n$/);
});

test("writeReviewPatches gives a dirty submodule line its own patch and writes no empty staged patch", () => {
  const cwd = makeSubmoduleRepo();
  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, { scope: "working-tree" }), { maxInlineFiles: 0 });
  const dir = makeTempDir();

  const entries = writeReviewPatches(context, dir);

  const patches = entries.filter(({ file }) => file.endsWith(".patch"));
  assert.ok(patches.every(({ file }) => path.basename(file).startsWith("unstaged-")));
  assert.ok(readPatches(patches).equals(diffBytes(cwd)));
  assert.ok(patches.some(({ label }) => label === "Submodule sub contains modified content"), JSON.stringify(entries));
  assert.ok(patches.every(({ label }) => /^(diff --git |Submodule )/.test(label)));
  assert.deepEqual(entries.at(-1), { file: path.join(dir, "untracked.md"), label: "untracked files", lines: 0 });
});

test("writeReviewPatches gives each file of an unresolved merge its own patch, staged and unstaged", () => {
  const cwd = makeThreeFileRepo();
  git(cwd, "checkout", "-qb", "other");
  writeMarkers(cwd);
  // The other side deletes c.js, a modify/delete conflict: the unstaged diff gives it no diff --cc header.
  git(cwd, "rm", "-qf", "c.js");
  git(cwd, "commit", "-qam", "other");
  git(cwd, "checkout", "-q", "main");
  for (const name of ["a.js", "b.js", "c.js"]) {
    fs.writeFileSync(path.join(cwd, name), `export const value = "main ${name}";\n`);
  }
  git(cwd, "commit", "-qam", "main");
  // --no-ff: a global merge.ff=only would stop the merge before it conflicts.
  run("git", ["merge", "--no-ff", "other"], { cwd });
  assert.notEqual(git(cwd, "ls-files", "-u"), "");
  // An edit to c.js, which our side still has, adds a diff --git patch after its note.
  fs.writeFileSync(path.join(cwd, "c.js"), 'export const value = "edited c.js";\n');
  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, { scope: "working-tree" }), { maxInlineFiles: 0 });

  const entries = writeReviewPatches(context, makeTempDir());

  const staged = entries.filter(({ file }) => path.basename(file).startsWith("staged-"));
  const unstaged = entries.filter(({ file }) => path.basename(file).startsWith("unstaged-"));
  assert.ok(readPatches(staged).equals(diffBytes(cwd, "--cached")));
  assert.ok(readPatches(unstaged).equals(diffBytes(cwd)));
  assert.deepEqual(
    staged.map(({ label }) => label),
    ["* Unmerged path a.js", "* Unmerged path b.js", "* Unmerged path c.js"]
  );
  assert.deepEqual(unstaged.map(({ label }) => label), [
    "diff --cc a.js",
    "diff --cc b.js",
    "* Unmerged path c.js",
    "diff --git a/c.js b/c.js"
  ]);
});

test("writeReviewPatches numbers 1000 patches with 4 digits, in diff order", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);
  fs.writeFileSync(path.join(cwd, "base.txt"), "base\n");
  git(cwd, "add", "base.txt");
  git(cwd, "commit", "-qm", "init");
  git(cwd, "checkout", "-q", "-b", "feature");
  const names = Array.from({ length: 1000 }, (_, index) => `f${String(index).padStart(4, "0")}.txt`);
  for (const name of names) {
    fs.writeFileSync(path.join(cwd, name), `${name}\n`);
  }
  git(cwd, "add", ".");
  git(cwd, "commit", "-qm", "many");
  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, { base: "main" }), { maxInlineFiles: 0 });

  const entries = writeReviewPatches(context, makeTempDir());

  assert.equal(entries.length, 1000);
  assert.equal(path.basename(entries[0].file), "branch-0001.patch");
  assert.equal(path.basename(entries[999].file), "branch-1000.patch");
  assert.deepEqual(entries.map(({ label }) => label), names.map((name) => `diff --git a/${name} b/${name}`));
});

test("writeReviewPatches throws when a patch file exists already", () => {
  const cwd = makeThreeFileRepo();
  writeMarkers(cwd);
  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, {}), { maxInlineFiles: 0 });
  const dir = makeTempDir();
  fs.writeFileSync(path.join(dir, "unstaged-002.patch"), "left over\n");

  assert.throws(() => writeReviewPatches(context, dir), { code: "EEXIST" });
});

// A repo whose root is spelled as git prints it, which the code uses (/private/var on macOS).
function makeLinkRepo() {
  const base = makeTempDir();
  const repo = path.join(base, "repo");
  fs.mkdirSync(repo);
  initGitRepo(repo);
  fs.writeFileSync(path.join(repo, "app.js"), "console.log('v1');\n");
  run("git", ["add", "app.js"], { cwd: repo });
  run("git", ["commit", "-m", "init"], { cwd: repo });
  const root = git(repo, "rev-parse", "--show-toplevel").trim();
  return { base, root };
}

function untrackedNamesInStatus(content) {
  const status = content.split("## Git Status\n\n")[1].split("\n## ")[0];
  return status.split("\n").filter((line) => line.startsWith("?? "));
}

test("a junction or folder link to a git-ignored folder in the repo leaks no name or text", () => {
  const { root } = makeLinkRepo();
  fs.writeFileSync(path.join(root, ".gitignore"), "secrets/\n");
  run("git", ["add", ".gitignore"], { cwd: root });
  run("git", ["commit", "-m", "ignore"], { cwd: root });
  fs.mkdirSync(path.join(root, "secrets"));
  fs.writeFileSync(path.join(root, "secrets", "key.txt"), "SECRET_IGNORED_MARKER\n");
  fs.symlinkSync(path.join(root, "secrets"), path.join(root, "seclink"), FOLDER_LINK);

  for (const output of untrackedOutputs(root)) {
    assert.doesNotMatch(output, /SECRET_IGNORED_MARKER|seclink\/|secrets\//);
    assert.match(output, /### seclink\n\(skipped: symlink\)/);
  }
});

test("each untracked path behind a link becomes the link once, with no Git Status line behind it", () => {
  const { base, root } = makeLinkRepo();
  const outside = path.join(base, "outside");
  fs.mkdirSync(path.join(outside, "sub"), { recursive: true });
  for (const file of ["a.txt", "b.txt", path.join("sub", "c.txt")]) {
    fs.writeFileSync(path.join(outside, file), "OUTSIDE\n");
  }
  // A folder behind a link that holds another link.
  const deep = path.join(base, "deep");
  fs.mkdirSync(deep);
  fs.symlinkSync(outside, path.join(deep, "inner"), FOLDER_LINK);
  fs.writeFileSync(path.join(root, "plain.txt"), "PLAIN_INSIDE\n");
  fs.mkdirSync(path.join(root, "newdir"));
  fs.writeFileSync(path.join(root, "newdir", "f.txt"), "NEWDIR_INSIDE\n");
  fs.writeFileSync(path.join(root, "app.js"), "console.log('v2');\n");
  const links = ["link dir", "multi", "outer", "lïnk"];
  fs.symlinkSync(outside, path.join(root, "multi"), FOLDER_LINK);
  fs.symlinkSync(outside, path.join(root, "link dir"), FOLDER_LINK);
  fs.symlinkSync(outside, path.join(root, "lïnk"), FOLDER_LINK);
  fs.symlinkSync(deep, path.join(root, "outer"), FOLDER_LINK);

  const state = getWorkingTreeState(root);
  assert.deepEqual([...state.untracked].sort(), [...links, "newdir/f.txt", "plain.txt"].sort());
  // Git for Windows walks into a junction; elsewhere git lists the folder link as one entry.
  assert.deepEqual([...state.linkFolders].sort(), process.platform === "win32" ? [...links].sort() : []);

  const context = collectReviewContext(root, resolveReviewTarget(root, {}));
  assert.match(context.content, /## Git Status\n\n M app\.js\n/);
  for (const line of untrackedNamesInStatus(context.content)) {
    assert.doesNotMatch(line, /(multi|link dir|outer|lïnk)\//, line);
  }
  assert.match(context.content, /PLAIN_INSIDE/);
  assert.match(context.content, /NEWDIR_INSIDE/);
  assert.doesNotMatch(context.content, /OUTSIDE\n/);
  assert.equal(context.summary, "Reviewing 0 staged, 1 unstaged, and 6 untracked file(s).");
});

test("a nested repo stays one entry, and a link to a nested repo becomes the link", () => {
  const { base, root } = makeLinkRepo();
  fs.mkdirSync(path.join(root, "nested"));
  initGitRepo(path.join(root, "nested"));
  fs.writeFileSync(path.join(root, "nested", "n.txt"), "NESTED\n");
  const other = path.join(base, "other");
  fs.mkdirSync(other);
  initGitRepo(other);
  fs.writeFileSync(path.join(other, "o.txt"), "OTHER\n");
  fs.symlinkSync(other, path.join(root, "linkrepo"), FOLDER_LINK);

  const { untracked } = getWorkingTreeState(root);
  assert.ok(untracked.includes("nested/"), untracked.join(", "));
  assert.ok(untracked.includes("linkrepo"), untracked.join(", "));
  assert.ok(!untracked.some((file) => file.startsWith("linkrepo/")), untracked.join(", "));
});

// A branch with one commit more than main, where an untracked nested repo is the only new entry.
function makeBranchWithNestedRepo() {
  const { base, root } = makeLinkRepo();
  git(root, "checkout", "-b", "feature");
  fs.writeFileSync(path.join(root, "app.js"), "console.log('BRANCH_MARKER');\n");
  git(root, "commit", "-am", "feature");
  fs.mkdirSync(path.join(root, "nested"));
  initGitRepo(path.join(root, "nested"));
  return { base, root };
}

test("scope auto picks the branch when an untracked nested repo is the only new entry", () => {
  const { root } = makeBranchWithNestedRepo();

  const target = resolveReviewTarget(root, {});
  const context = collectReviewContext(root, target);

  assert.equal(target.mode, "branch");
  assert.equal(target.baseRef, "main");
  assert.match(context.content, /BRANCH_MARKER/);
});

for (const name of ["new.js", "newdir/new.js"]) {
  test(`scope auto picks the working tree when ${name} is new next to a nested repo`, () => {
    const { root } = makeBranchWithNestedRepo();
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), "console.log('NEW_MARKER');\n");

    const target = resolveReviewTarget(root, {});
    const { content } = collectReviewContext(root, target);

    assert.equal(target.mode, "working-tree");
    assert.match(content, /NEW_MARKER/);
    assert.match(content, /### nested\/\n\(skipped: directory\)/);
  });
}

test("scope auto picks the working tree when a link to a nested repo is new next to a nested repo", () => {
  const { base, root } = makeBranchWithNestedRepo();
  const other = path.join(base, "other");
  fs.mkdirSync(other);
  initGitRepo(other);
  fs.symlinkSync(other, path.join(root, "linkrepo"), FOLDER_LINK);

  assert.equal(resolveReviewTarget(root, {}).mode, "working-tree");
});

test("a damaged index stops only the choice of scope auto and the read of the working tree", (t) => {
  const { base, root } = makeBranchWithNestedRepo();
  const index = path.join(base, "damaged-index");
  fs.writeFileSync(index, "not an index\n".repeat(20));
  const before = process.env.GIT_INDEX_FILE;
  t.after(() => {
    if (before === undefined) {
      delete process.env.GIT_INDEX_FILE;
    } else {
      process.env.GIT_INDEX_FILE = before;
    }
  });
  process.env.GIT_INDEX_FILE = index;

  assert.equal(resolveReviewTarget(root, { base: "main" }).mode, "branch");
  assert.equal(resolveReviewTarget(root, { scope: "branch" }).mode, "branch");
  assert.throws(() => resolveReviewTarget(root, {}), /index file corrupt/);
  const target = resolveReviewTarget(root, { scope: "working-tree" });
  assert.equal(target.mode, "working-tree");
  assert.throws(() => collectReviewContext(root, target), /index file corrupt/);
});

test("a folder that cannot be checked counts as a link, and no name or text behind it is shown", (t) => {
  const { root } = makeLinkRepo();
  const inner = path.join(root, "outer", "inner");
  fs.mkdirSync(inner, { recursive: true });
  fs.writeFileSync(path.join(inner, "secret.txt"), "SECRET_UNCHECKED_MARKER\n");
  const quoted = process.platform === "win32" ? [] : ["a\tb.txt", 'q"x.txt'];
  for (const name of quoted) {
    fs.writeFileSync(path.join(inner, name), "SECRET_UNCHECKED_MARKER\n");
  }
  fs.writeFileSync(path.join(root, "outer", "ok.txt"), "OK_INSIDE\n");
  const native = fs.lstatSync;
  let hits = 0;
  t.mock.method(fs, "lstatSync", (file, ...rest) => {
    if (path.resolve(String(file)) === path.resolve(inner)) {
      hits += 1;
      throw Object.assign(new Error("EACCES: mocked"), { code: "EACCES" });
    }
    return native(file, ...rest);
  });

  const state = getWorkingTreeState(root);
  assert.ok(hits > 0);
  assert.deepEqual([...state.untracked].sort(), ["outer/inner", "outer/ok.txt"]);
  assert.deepEqual(state.linkFolders, ["outer/inner"]);
  for (const output of untrackedOutputs(root)) {
    assert.match(output, /### outer\/inner\n\(skipped: broken symlink or unreadable file\)/);
    assert.doesNotMatch(output, /SECRET_UNCHECKED_MARKER|outer\/inner\/|"outer\/inner\//);
    assert.match(output, /OK_INSIDE/);
  }
});

test("forced status colours do not let a name behind a link into Git Status", (t) => {
  const { root } = makeLinkRepo();
  run("git", ["config", "color.status", "always"], { cwd: root });
  run("git", ["config", "color.ui", "always"], { cwd: root });
  const inner = path.join(root, "outer", "inner");
  fs.mkdirSync(inner, { recursive: true });
  fs.writeFileSync(path.join(inner, "secret.txt"), "x\n");
  const native = fs.lstatSync;
  t.mock.method(fs, "lstatSync", (file, ...rest) => {
    if (path.resolve(String(file)) === path.resolve(inner)) {
      throw Object.assign(new Error("EACCES: mocked"), { code: "EACCES" });
    }
    return native(file, ...rest);
  });

  const context = collectReviewContext(root, resolveReviewTarget(root, {}));
  assert.doesNotMatch(context.content, /outer\/inner\/secret\.txt/);
  assert.doesNotMatch(context.content.split("## Staged Diff")[0], /\u001b\[/);
});

test("a folder on many untracked paths is checked once", (t) => {
  const { root } = makeLinkRepo();
  const folder = path.join(root, "plainfolder");
  fs.mkdirSync(folder);
  for (const name of ["a.txt", "b.txt", "c.txt"]) {
    fs.writeFileSync(path.join(folder, name), "x\n");
  }
  const native = fs.lstatSync;
  let hits = 0;
  t.mock.method(fs, "lstatSync", (file, ...rest) => {
    if (path.resolve(String(file)) === path.resolve(folder)) {
      hits += 1;
    }
    return native(file, ...rest);
  });

  getWorkingTreeState(root);
  assert.equal(hits, 1);
});

test("unquoteGitPath reads back each untracked name that git status prints", () => {
  const { root } = makeLinkRepo();
  const names = ["a b.txt", "café.txt"];
  if (process.platform !== "win32") {
    names.push("t\tab.txt", "new\nline.txt", 'q"uote.txt', "back\\slash.txt", "c\u0001.txt", "d\u007f.txt");
  }
  for (const name of names) {
    fs.writeFileSync(path.join(root, name), "x\n");
  }
  const listed = git(root, "ls-files", "-z", "--others", "--exclude-standard").split("\0").filter(Boolean);
  const status = git(root, "-c", "core.quotePath=false", "status", "--short", "--untracked-files=all");
  const read = status
    .split("\n")
    .filter((line) => line.startsWith("?? "))
    .map((line) => unquoteGitPath(line.slice(3)));
  assert.deepEqual(read.sort(), listed.sort());
  assert.deepEqual(listed.sort(), [...names].sort());
});

test("unquoteGitPath reads git's escapes and never throws on a broken name", () => {
  assert.equal(unquoteGitPath('"a\\tb"'), "a\tb");
  assert.equal(unquoteGitPath('"caf\\303\\251"'), "café");
  assert.equal(unquoteGitPath('"a\\qb"'), "aqb");
  assert.equal(unquoteGitPath('"linkdir/x'), "linkdir/x");
  assert.equal(unquoteGitPath('"linkdir/\\377x"'), "linkdir/�x");
  assert.equal(unquoteGitPath("plain name.txt"), "plain name.txt");
});

test("dropLinkedStatusLines drops only the untracked lines under a link folder", () => {
  const status = [
    " M app.js",
    "?? linkdir/old.txt",
    // A file that the untracked listing never saw.
    "?? linkdir/new.txt",
    '?? "link dir/a b.txt"',
    '?? "linkdir/x',
    '?? "linkdir/\\qy"',
    '?? "other/\\qy"',
    "?? linkdir2.txt",
    "?? other/x.txt",
    ""
  ].join("\n");

  assert.equal(
    dropLinkedStatusLines(status, ["linkdir", "link dir"]),
    [" M app.js", '?? "other/\\qy"', "?? linkdir2.txt", "?? other/x.txt", ""].join("\n")
  );
  assert.equal(dropLinkedStatusLines(status, []), status);
});

test(
  "a tracked change under a junction stays in Git Status, and the untracked file beside it is gone",
  { skip: process.platform !== "win32" && "only Git for Windows walks into a folder link" },
  () => {
    const { base, root } = makeLinkRepo();
    fs.mkdirSync(path.join(root, "tracked"));
    fs.writeFileSync(path.join(root, "tracked", "file.txt"), "v1\n");
    run("git", ["add", "tracked/file.txt"], { cwd: root });
    run("git", ["commit", "-m", "tracked"], { cwd: root });
    const copy = path.join(base, "copy");
    fs.cpSync(path.join(root, "tracked"), copy, { recursive: true });
    fs.writeFileSync(path.join(copy, "file.txt"), "v2\n");
    fs.writeFileSync(path.join(copy, "new.txt"), "SECRET_NEW_MARKER\n");
    fs.rmSync(path.join(root, "tracked"), { recursive: true });
    fs.symlinkSync(copy, path.join(root, "tracked"), "junction");

    const context = collectReviewContext(root, resolveReviewTarget(root, {}));
    assert.match(context.content, /## Git Status\n\n M tracked\/file\.txt\n/);
    assert.doesNotMatch(context.content, /tracked\/new\.txt|SECRET_NEW_MARKER/);
    assert.match(context.content, /### tracked\n\(skipped: symlink\)/);
    assert.match(context.content, /\+v2/);
  }
);

// The text of a new file as the review shows it.
function newFileText(name, text, fence = "```") {
  return `### ${name}\n${fence}\n${text}\n${fence}`;
}

const NO_NEW_LINE = "\\ No newline at end of file";

function writeNewFiles(cwd, count, size) {
  const names = Array.from({ length: count }, (_, index) => `new-${String(index + 1).padStart(2, "0")}.txt`);
  for (const name of names) {
    fs.writeFileSync(path.join(cwd, name), `NEW_TEXT_MARKER ${"x".repeat(size)}`);
  }
  return names;
}

// The context, and the names of the new files that were read for it.
function collectAndRecordReads(t, cwd, options) {
  const target = resolveReviewTarget(cwd, {});
  const reads = t.mock.method(fs, "readFileSync");
  const context = collectReviewContext(cwd, target, options);
  const read = reads.mock.calls.map((call) => path.basename(String(call.arguments[0])));
  reads.mock.restore();
  return { context, read };
}

function assertNewFilesOnlyNamed(context, names) {
  assert.equal(context.inputMode, "self-collect");
  assert.match(context.collectionGuidance, /lightweight summary/);
  assert.doesNotMatch(context.content, /NEW_TEXT_MARKER/);
  assert.match(context.content, /## Untracked Files\n\n[^\n]*untracked\.md[^\n]*\n/);
  assert.match(context.content, /or the reason why it was skipped/);
  assert.match(context.content, /Do not open a new file by its own name, because it can be a link/);
  const changedFiles = context.content.split("## Changed Files\n\n")[1].split("\n\n## ")[0].split("\n");
  for (const name of names) {
    assert.ok(changedFiles.includes(name), name);
  }
}

test("collectReviewContext counts the diff and the text of new files together, in bytes, against the limit", () => {
  const cwd = makeThreeFileRepo();
  writeMarkers(cwd);
  const target = resolveReviewTarget(cwd, {});
  const { diffBytes: trackedBytes } = collectReviewContext(cwd, target);
  fs.writeFileSync(path.join(cwd, "new-1.txt"), "NEW_TEXT_MARKER é€\n");
  fs.writeFileSync(path.join(cwd, "new-2.txt"), "NEW_TEXT_MARKER 😀\n");
  const text = [newFileText("new-1.txt", "NEW_TEXT_MARKER é€"), newFileText("new-2.txt", "NEW_TEXT_MARKER 😀")].join("\n\n");
  const limit = trackedBytes + Buffer.byteLength(text);

  const atLimit = collectReviewContext(cwd, target, { maxInlineDiffBytes: limit });
  assert.equal(atLimit.inputMode, "inline-diff");
  assert.ok(atLimit.content.includes(`## Untracked Files\n\n${text}\n`), atLimit.content);

  assertNewFilesOnlyNamed(collectReviewContext(cwd, target, { maxInlineDiffBytes: limit - 1 }), ["new-1.txt", "new-2.txt"]);
});

test("collectReviewContext reads no new file after the one that crosses the limit", (t) => {
  const cwd = makeThreeFileRepo();
  const names = writeNewFiles(cwd, 30, 10 * 1024);

  const { context, read } = collectAndRecordReads(t, cwd);

  // 25 files of about 10 KB fit in 256 KB, and the next one crosses the limit.
  assert.deepEqual(read, names.slice(0, 26));
  assertNewFilesOnlyNamed(context, names);
});

test("collectReviewContext stops reading new files when the few bytes that the diff leaves are used", (t) => {
  const cwd = makeThreeFileRepo();
  writeMarkers(cwd);
  const { diffBytes: trackedBytes } = collectReviewContext(cwd, resolveReviewTarget(cwd, {}));
  const names = writeNewFiles(cwd, 3, 10);

  const { context, read } = collectAndRecordReads(t, cwd, { maxInlineDiffBytes: trackedBytes + 5 });

  assert.deepEqual(read, names.slice(0, 1));
  assertNewFilesOnlyNamed(context, names);
});

test("collectReviewContext reads no new file when the diff alone is at or over the limit", (t) => {
  const cwd = makeThreeFileRepo();
  writeMarkers(cwd);
  const { diffBytes: trackedBytes } = collectReviewContext(cwd, resolveReviewTarget(cwd, {}));
  const names = writeNewFiles(cwd, 1, 10);

  for (const maxInlineDiffBytes of [trackedBytes, trackedBytes - 1]) {
    const { context, read } = collectAndRecordReads(t, cwd, { maxInlineDiffBytes });

    assert.deepEqual(read, []);
    assertNewFilesOnlyNamed(context, names);
  }
});

test("collectReviewContext uses the patch folder for new files over the limit, whatever the mode options say", () => {
  const cwd = makeThreeFileRepo();
  const names = writeNewFiles(cwd, 30, 10 * 1024);
  const target = resolveReviewTarget(cwd, {});

  for (const options of [{ includeDiff: true }, { maxInlineFiles: 0 }]) {
    assertNewFilesOnlyNamed(collectReviewContext(cwd, target, options), names);
  }
});

test("writeReviewPatches writes the text of each new file to untracked.md in order, with its line count", () => {
  const cwd = makeThreeFileRepo();
  const files = [
    ["new-1.txt", "one\ntwo é\n", newFileText("new-1.txt", "one\ntwo é")],
    ["new-2.bin", Buffer.from([0, 1, 2]), "### new-2.bin\n(skipped: binary file)"],
    ["new-3.txt", "", "### new-3.txt\n```\n```"],
    ["new-4.txt", "x".repeat(24 * 1024 + 1), "### new-4.txt\n(skipped: 24577 bytes exceeds 24576 byte limit)"],
    ["new-5.txt", "last", `${newFileText("new-5.txt", "last")}\n${NO_NEW_LINE}`]
  ];
  for (const [name, data] of files) {
    fs.writeFileSync(path.join(cwd, name), data);
  }
  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, {}), { maxInlineFiles: 0 });
  const dir = makeTempDir();

  const entry = writeReviewPatches(context, dir).at(-1);

  const file = path.join(dir, "untracked.md");
  const written = fs.readFileSync(file, "utf8");
  assert.equal(written, files.map(([, , text]) => text).join("\n\n"));
  assert.deepEqual(entry, { file, label: "untracked files", lines: countLines(written) });
  if (process.platform !== "win32") {
    assert.equal(fs.statSync(file).mode & 0o777, 0o600);
  }
});

test("writeReviewPatches throws when untracked.md exists already, and keeps its content", () => {
  const cwd = makeThreeFileRepo();
  writeNewFiles(cwd, 2, 10);
  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, {}), { maxInlineFiles: 0 });
  const dir = makeTempDir();
  const file = path.join(dir, "untracked.md");
  fs.writeFileSync(file, "left over\n");

  assert.throws(() => writeReviewPatches(context, dir), { code: "EEXIST" });
  assert.equal(fs.readFileSync(file, "utf8"), "left over\n");
});

const MAX_PART_BYTES = 20 * 1024;

// The entries for the text of the new files, with the bytes of each part.
function writeUntrackedParts(files, dir = makeTempDir()) {
  const cwd = makeThreeFileRepo();
  for (const [name, data] of files) {
    fs.writeFileSync(path.join(cwd, name), data);
  }
  const context = collectReviewContext(cwd, resolveReviewTarget(cwd, {}), { maxInlineFiles: 0 });
  const entries = writeReviewPatches(context, dir);
  assert.deepEqual(
    fs.readdirSync(dir).sort(),
    entries.map(({ file }) => path.basename(file)).sort()
  );
  return entries.map((entry) => ({ ...entry, name: path.basename(entry.file), data: fs.readFileSync(entry.file) }));
}

// A new file whose text in the review has this many bytes.
function newFileOfSize(name, bytes) {
  const text = "x".repeat(bytes - newFileText(name, "").length);
  return { file: [name, `${text}\n`], shown: newFileText(name, text) };
}

test("writeReviewPatches writes the text of many new files in parts of 20 KB at most and divides no new file", () => {
  const files = Array.from({ length: 60 }, (_, index) => {
    const name = `new-${String(index + 1).padStart(2, "0")}.txt`;
    if (index % 10 === 3) {
      return [name, Buffer.from([0, 1, 2]), `### ${name}\n(skipped: binary file)`];
    }
    // Letters of two bytes: a limit that counts letters would give parts that are too large.
    const text = `${name}\n${(index % 2 ? "é" : "x").repeat(1500)}`;
    return [name, `${text}\n`, newFileText(name, text)];
  });

  const parts = writeUntrackedParts(files);

  assert.ok(parts.length > 2, String(parts.length));
  assert.deepEqual(
    parts.map(({ name }) => name),
    parts.map((_, index) => (index === 0 ? "untracked.md" : `untracked-${String(index + 1).padStart(3, "0")}.md`))
  );
  for (const { file, label, lines, data } of parts) {
    assert.ok(data.length <= MAX_PART_BYTES, `${file}: ${data.length}`);
    assert.equal(label, "untracked files");
    assert.equal(lines, countLines(data.toString("utf8")));
    if (process.platform !== "win32") {
      assert.equal(fs.statSync(file).mode & 0o777, 0o600);
    }
  }
  for (const [name, , shown] of files) {
    assert.equal(parts.filter(({ data }) => data.includes(shown)).length, 1, name);
  }
  assert.equal(Buffer.concat(parts.map(({ data }) => data)).toString("utf8"), files.map(([, , shown]) => shown).join("\n\n"));
});

test("a part holds exactly 20 KB with the blank line after its last new file, and one byte more starts a new part", () => {
  const first = newFileOfSize("new-1.txt", 10 * 1024);
  const last = newFileOfSize("new-3.txt", 100);
  // Two line feeds after each of the first two texts.
  const rest = MAX_PART_BYTES - 10 * 1024 - 4;

  const fits = newFileOfSize("new-2.txt", rest);
  const atLimit = writeUntrackedParts([first.file, fits.file, last.file]);
  assert.deepEqual(
    atLimit.map(({ name, data }) => [name, data.toString("utf8")]),
    [
      ["untracked.md", `${first.shown}\n\n${fits.shown}\n\n`],
      ["untracked-002.md", last.shown]
    ]
  );
  assert.equal(atLimit[0].data.length, MAX_PART_BYTES);

  const tooLarge = newFileOfSize("new-2.txt", rest + 1);
  assert.deepEqual(
    writeUntrackedParts([first.file, tooLarge.file, last.file]).map(({ name, data }) => [name, data.toString("utf8")]),
    [
      ["untracked.md", `${first.shown}\n\n`],
      ["untracked-002.md", `${tooLarge.shown}\n\n${last.shown}`]
    ]
  );
});

test("a new file with more than 20 KB of text has a part of its own, and no part is empty", () => {
  const large = newFileOfSize("new-1.txt", MAX_PART_BYTES + 1);
  const small = newFileOfSize("new-2.txt", 100);

  assert.deepEqual(
    writeUntrackedParts([large.file, small.file]).map(({ name, data }) => [name, data.toString("utf8")]),
    [
      ["untracked.md", `${large.shown}\n\n`],
      ["untracked-002.md", small.shown]
    ]
  );
  assert.deepEqual(
    writeUntrackedParts([large.file]).map(({ name, data }) => [name, data.toString("utf8")]),
    [["untracked.md", large.shown]]
  );
});

test("new files with less text than one part give only untracked.md", () => {
  const files = [newFileOfSize("new-1.txt", 100), newFileOfSize("new-2.txt", 100)];

  assert.deepEqual(
    writeUntrackedParts(files.map(({ file }) => file)).map(({ name, data }) => [name, data.toString("utf8")]),
    [["untracked.md", files.map(({ shown }) => shown).join("\n\n")]]
  );
});

test("writeReviewPatches throws when the second part exists already, and keeps its content", () => {
  const files = ["new-1.txt", "new-2.txt"].map((name) => newFileOfSize(name, 15 * 1024).file);
  const dir = makeTempDir();
  const file = path.join(dir, "untracked-002.md");
  fs.writeFileSync(file, "left over\n");

  assert.throws(() => writeUntrackedParts(files, dir), { code: "EEXIST" });
  assert.equal(fs.readFileSync(file, "utf8"), "left over\n");
});

test("a review shows the exact text of new files, inline, in the short context and in untracked.md", () => {
  const cwd = makeThreeFileRepo();
  const files = [
    ["new-1.txt", "x  \t\n", newFileText("new-1.txt", "x  \t")],
    ["new-2.txt", "x  \n\n\n", newFileText("new-2.txt", "x  \n\n")],
    ["new-3.txt", "one\r\ntwo\r\n\r\n", newFileText("new-3.txt", "one\r\ntwo\r\n\r")],
    ["new-4.txt", "last  ", `${newFileText("new-4.txt", "last  ")}\n${NO_NEW_LINE}`],
    ["new-5.txt", "", "### new-5.txt\n```\n```"],
    ["new-6.txt", "\n", "### new-6.txt\n```\n\n```"],
    ["new-7.txt", "end", `${newFileText("new-7.txt", "end")}\n${NO_NEW_LINE}`]
  ];
  for (const [name, data] of files) {
    fs.writeFileSync(path.join(cwd, name), data);
  }
  const text = files.map(([, , shown]) => shown).join("\n\n");

  const [inline, lightweight, untracked] = untrackedOutputs(cwd);

  assert.ok(inline.endsWith(`## Untracked Files\n\n${text}\n`), inline);
  assert.ok(lightweight.endsWith(`## Untracked Files\n\n${text}\n`), lightweight);
  assert.equal(untracked, text);
});

for (const [name, files] of [
  [
    "a new file with a code block stays inside its own block, and the next new file starts right after it",
    [
      ["guide.md", "```js\nx\n```\n### src/auth.js\n", newFileText("guide.md", "```js\nx\n```\n### src/auth.js", "````")],
      ["next.txt", "plain\n", newFileText("next.txt", "plain")]
    ]
  ],
  [
    "the fence of a new file is one backtick longer than the longest run in its text, and three at least",
    [
      ["new-1.md", "a ````` b\n", newFileText("new-1.md", "a ````` b", "``````")],
      ["new-2.md", "```\nx\n````\n", newFileText("new-2.md", "```\nx\n````", "`````")],
      ["new-3.md", "a `` b\n", newFileText("new-3.md", "a `` b")],
      ["new-4.md", "~~~\nx\n~~~\n", newFileText("new-4.md", "~~~\nx\n~~~")],
      ["new-5.md", "````", `${newFileText("new-5.md", "````", "`````")}\n${NO_NEW_LINE}`],
      ["new-6.md", "x\n```  ", `${newFileText("new-6.md", "x\n```  ", "````")}\n${NO_NEW_LINE}`]
    ]
  ]
]) {
  test(`${name}, inline, in the short context and in untracked.md`, () => {
    const cwd = makeThreeFileRepo();
    for (const [file, data] of files) {
      fs.writeFileSync(path.join(cwd, file), data);
    }
    const text = files.map(([, , shown]) => shown).join("\n\n");

    const [inline, lightweight, untracked] = untrackedOutputs(cwd);

    assert.ok(inline.endsWith(`## Untracked Files\n\n${text}\n`), inline);
    assert.ok(lightweight.endsWith(`## Untracked Files\n\n${text}\n`), lightweight);
    assert.equal(untracked, text);
  });
}

test("the inline limit counts the wide fence of a new file, and one byte less moves its text to untracked.md", () => {
  const cwd = makeThreeFileRepo();
  fs.writeFileSync(path.join(cwd, "guide.md"), "`````\nNEW_TEXT_MARKER\n`````\n");
  const text = newFileText("guide.md", "`````\nNEW_TEXT_MARKER\n`````", "``````");
  const target = resolveReviewTarget(cwd, {});
  const limit = Buffer.byteLength(text);

  const atLimit = collectReviewContext(cwd, target, { maxInlineDiffBytes: limit });
  assert.equal(atLimit.inputMode, "inline-diff");
  assert.ok(atLimit.content.endsWith(`## Untracked Files\n\n${text}\n`), atLimit.content);

  const overLimit = collectReviewContext(cwd, target, { maxInlineDiffBytes: limit - 1 });
  assertNewFilesOnlyNamed(overLimit, ["guide.md"]);
  const dir = makeTempDir();
  writeReviewPatches(overLimit, dir);
  assert.equal(fs.readFileSync(path.join(dir, "untracked.md"), "utf8"), text);
});

test("a new file that grows after its size is read, to 150,000 runs of backticks, does not stop the review", (t) => {
  const cwd = makeThreeFileRepo();
  const file = path.join(cwd, "grows.md");
  fs.writeFileSync(file, "small\n");
  const target = resolveReviewTarget(cwd, {});
  const text = "` ".repeat(150_000);
  const real = fs.readFileSync;
  t.mock.method(fs, "readFileSync", (filePath, ...rest) =>
    path.basename(String(filePath)) === "grows.md" ? Buffer.from(`${text}\n`) : real(filePath, ...rest)
  );

  const context = collectReviewContext(cwd, target, { maxInlineDiffBytes: 1_000_000 });

  // No text in the message, because the text is 300,000 characters long.
  assert.ok(context.content.endsWith(`## Untracked Files\n\n${newFileText("grows.md", text)}\n`), "wrong block");
});

// Each of the three changes, on the branch, staged and unstaged, is in both a.js and b.js.
function makeRepoWithEachChange() {
  const cwd = makeThreeFileRepo();
  const change = (value) => {
    for (const name of ["a.js", "b.js"]) {
      fs.writeFileSync(path.join(cwd, name), `export const value = "${value}";\n`);
    }
  };
  git(cwd, "checkout", "-qb", "feature");
  change("branch");
  git(cwd, "commit", "-qam", "change");
  change("staged");
  git(cwd, "add", "a.js", "b.js");
  change("unstaged");
  return cwd;
}

test("a branch review keeps the leading space of the first diff stat line, inline and with patch files", () => {
  const cwd = makeRepoWithEachChange();
  const target = resolveReviewTarget(cwd, { base: "main" });

  for (const includeDiff of [true, false]) {
    const { content } = collectReviewContext(cwd, target, { includeDiff });

    assert.ok(content.includes("## Diff Stat\n\n a.js | 2 +-\n b.js | 2 +-\n 2 files changed"), content);
  }
});

for (const setting of ["color.ui", "color.diff"]) {
  test(`with ${setting}=always, a review has no colour codes and one patch for each file`, () => {
    const cwd = makeRepoWithEachChange();
    git(cwd, "config", setting, "always");
    const labels = ["diff --git a/a.js b/a.js", "diff --git a/b.js b/b.js"];

    for (const [options, expected] of [
      [{ base: "main" }, labels],
      [{ scope: "working-tree" }, [...labels, ...labels, "untracked files"]]
    ]) {
      const target = resolveReviewTarget(cwd, options);
      const inline = collectReviewContext(cwd, target);
      const lightweight = collectReviewContext(cwd, target, { maxInlineFiles: 0 });
      const entries = writeReviewPatches(lightweight, makeTempDir());

      for (const text of [inline.content, lightweight.content, readPatches(entries).toString("utf8")]) {
        assert.equal(text.includes("\u001b"), false, JSON.stringify(text));
      }
      assert.deepEqual(entries.map(({ label }) => label), expected);
    }
  });

  test(`with ${setting}=always, the inline limit counts the bytes of the plain diff`, () => {
    const cwd = makeRepoWithEachChange();
    const plainBytes = [
      [{ base: "main" }, diffBytes(cwd, "main..HEAD").length],
      [{ scope: "working-tree" }, diffBytes(cwd, "--cached").length + diffBytes(cwd).length]
    ];
    git(cwd, "config", setting, "always");

    for (const [options, bytes] of plainBytes) {
      const target = resolveReviewTarget(cwd, options);

      assert.equal(collectReviewContext(cwd, target, { maxInlineDiffBytes: bytes }).inputMode, "inline-diff");
      assert.equal(collectReviewContext(cwd, target, { maxInlineDiffBytes: bytes - 1 }).inputMode, "self-collect");
    }
  });
}
