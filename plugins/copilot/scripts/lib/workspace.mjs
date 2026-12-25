// Changed from upstream codex-plugin-cc (Apache-2.0): when git fails inside a repository, the
// workspace is the nearest folder above the real path that holds .git, not the working folder;
// resolveWorkspaceRootWithin does the same with a time limit for git.
import fs from "node:fs";
import path from "node:path";

import { ensureGitRepository, repositoryRootArgs } from "./git.mjs";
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
export async function resolveWorkspaceRootWithin(cwd, timeoutMs) {
  try {
    const result = await runCommandAsync("git", repositoryRootArgs(), { cwd, timeoutMs });
    const root = result.stdout.trim();
    if (result.status === 0 && root) {
      return root;
    }
  } catch {
    // A git that cannot be started counts as one that fails.
  }
  return rootWithoutGit(cwd);
}
