// Changed from upstream codex-plugin-cc (Apache-2.0): when git fails inside a repository, the
// workspace is the nearest folder above the real path that holds .git, not the working folder;
// resolveWorkspaceRootWithin finds the folder that the state of the companion is under, with a time
// limit for git; git fetches no missing object.
import fs from "node:fs";
import path from "node:path";

import { ensureGitRepository, gitEnv, repositoryRootArgs } from "./git.mjs";
import { runCommandAsync } from "./process.mjs";

// A .git link whose target is gone still marks a repository, a broken one; existsSync follows links.
function hasEntry(file) {
  try {
    fs.lstatSync(file);
    return true;
  } catch {
    return false;
  }
}

// Git looks from the real path, so a repository opened through a link is found the same way.
export function findGitMarkerRoot(cwd) {
  let start = path.resolve(cwd);
  try {
    start = fs.realpathSync.native(start);
  } catch {
    // A folder that cannot be resolved is walked as written.
  }
  for (let dir = start; ; dir = path.dirname(dir)) {
    if (hasEntry(path.join(dir, ".git"))) {
      return dir;
    }
    if (path.dirname(dir) === dir) {
      return null;
    }
  }
}

// A broken or missing git in a subfolder must still find the state that was saved under the
// repository root, or the hooks would read a fresh default and skip the gate and the cleanup.
function rootWithoutGit(cwd) {
  return findGitMarkerRoot(cwd) ?? cwd;
}

export function resolveWorkspaceRoot(cwd) {
  try {
    return ensureGitRepository(cwd);
  } catch {
    return rootWithoutGit(cwd);
  }
}

// Not runCommand with a time limit: that one still waits for a git that cannot be stopped.
async function askGitForRoot(cwd, timeoutMs) {
  try {
    const result = await runCommandAsync("git", repositoryRootArgs(), { cwd, env: gitEnv(), timeoutMs });
    return result.status === 0 ? result.stdout.trim() || null : null;
  } catch {
    // A git that cannot be started counts as one that fails.
    return null;
  }
}

// The companion looks up the root of the folder, and the state module then looks up the root of that
// answer. The two can differ when git names another folder than the repository that the folder lies in, as
// with core.worktree, when GIT_DIR or GIT_WORK_TREE is set, because a relative path there changes its meaning
// with the folder, or when git fails in the folder, for example because the folder was deleted, and works in
// the root. Git is asked again only then. With no time left for that, the repository that the answer lies in
// is used, as after a second call that fails.
export async function resolveWorkspaceRootWithin(cwd, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  const answer = await askGitForRoot(cwd, timeoutMs);
  const fallback = rootWithoutGit(cwd);
  const root = answer ?? fallback;
  const isSettled =
    path.resolve(root) === path.resolve(cwd) ||
    (answer !== null &&
      path.resolve(answer) === path.resolve(fallback) &&
      !process.env.GIT_DIR &&
      !process.env.GIT_WORK_TREE);
  if (isSettled) {
    return root;
  }
  const timeLeft = deadline - Date.now();
  const secondAnswer = timeLeft > 0 ? await askGitForRoot(root, timeLeft) : null;
  return secondAnswer ?? rootWithoutGit(root);
}
