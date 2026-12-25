# Bug Assessment: A git that blocks makes the SessionEnd hook lose the session close

- **Slug**: 116-limit-git-in-session-end
- **Created**: 2026-12-25
- **Source**: pasted text (issue #116)
- **Verdict**: valid
- **Severity**: medium. It is rare, but then no job of the session is stopped, and later companions of the session are not
  refused.

## Report (summarized)

Claude Code gives the SessionEnd hook 5 seconds, and the hook gives itself 3500 ms. The two `git rev-parse` calls that find
the workspace run with no time limit. A git that blocks (a network share, a shim, a sleeping drive) uses up the 5 seconds.
Claude Code then ends the hook before it records the close.

## Symptom

With a blocked git, the hook ends with nothing done. Expected: the hook records the close and stops what it can inside its
time.

## Reproduction

1. Start the hook with a preload file that replaces `git` with a program that runs for 8 seconds, and stop the hook after 5
   seconds, as Claude Code does.
2. No state folder exists, so the close is not recorded.
3. With a healthy git, the preload file counts two `git rev-parse` calls.

Reproduced on 2026-12-25 on Windows, on the code of version 1.0.37.

## Suspected Code Paths

- `plugins/copilot/scripts/session-lifecycle-hook.mjs:87` (`cleanupSessionJobs`): `resolveWorkspaceRoot(cwd)` starts git with
  no time limit, after the deadline is set.
- `plugins/copilot/scripts/lib/state.mjs:52` (`resolveWorkspaceRoots`): keeps the root by the folder that was asked for. The
  hook then asks for the root itself, which is another key, so git runs a second time.
- `plugins/copilot/scripts/lib/process.mjs:40` (`runCommand`): `spawnSync` with a time limit still waits until the child has
  ended. A git that hangs on a dead drive cannot always be ended. `runCommandAsync` (line 67) returns at its time limit.

## Root Cause Hypothesis

The budget of the hook covers the lock waits and the stops, but not the search for the workspace. Confidence: high.

## Proposed Remediation

**Preferred**:

1. `lib/workspace.mjs`: a new async function `resolveWorkspaceRootWithin(cwd, timeoutMs)`. It runs
   `git rev-parse --show-toplevel` through `runCommandAsync` with the time limit. On success it returns the folder that git
   prints. In every other case (a time limit, an error, a `spawn` that throws, no output) it returns what `resolveWorkspaceRoot` returns when git
   fails: the nearest folder above with a `.git`, or else the folder itself. Both functions share that fallback.
   It passes the same safe git options as the other calls: `lib/git.mjs` exports a small function that gives the full
   arguments of this call, and `ensureGitRepository` uses it too.
2. `lib/state.mjs`: a new function `rememberWorkspaceRoot(workspaceRoot)`. It puts the root into the map under its own name, so
   no later call for that folder starts git. Only the hook calls it. The other commands look up a root as before.
3. `session-lifecycle-hook.mjs`: `cleanupSessionJobs` uses both. The time limit for git is 1000 ms of the 3500 ms
   (`GIT_TIMEOUT_MS`), so 2500 ms are left for the lock, the stops and the last update. After a time limit, the hook uses the
   folder of the fallback for all its steps and never starts git again.

In a normal repository the fallback finds the same folder as git, so the close goes to the state folder that the companions
of the session use, and the jobs there are stopped. The state folder is named from the root's own name and its real path, so
`C:/repo` from git and `C:\repo` from the fallback give the same one.

**Alternatives**:

- A `timeout` for the `spawnSync` in `runCommand`: a smaller change, but the hook can still wait for a git that cannot be
  ended.
- Look for `.git` only, with no git call: another root for a repository with `core.worktree`, or with `GIT_DIR` set.
- Close the session under the folder of git and also under the folder of the fallback: not needed, because only one of them is
  known in each case.

**Files likely to change**: `plugins/copilot/scripts/session-lifecycle-hook.mjs`, `plugins/copilot/scripts/lib/workspace.mjs`,
`plugins/copilot/scripts/lib/state.mjs`, `plugins/copilot/scripts/lib/git.mjs`, `tests/runtime-hooks.test.mjs`, `README.md` ("Differences from the Codex plugin"), `CHANGELOG.md` and the version files (1.0.38, patch).

**Tests to add** (a preload file replaces or counts `git` in the hook's process, so they run on every system):

- A git that runs for longer than 5 s and that a stop does not end (the preload file makes `kill` of the child do nothing),
  with the hook started from a subfolder of a repository, and with a running job of the session: the hook ends with exit 0
  within 5 s, the session is closed in the one state folder that the companion made, the running job is stopped, and git was
  started once. With `spawnSync` and a time limit, the hook would wait for that child.
- The same git outside a repository: the close is recorded under the folder itself.
- A git that ends with exit 0 and prints nothing, a git that is not installed (`ENOENT`), and a `spawn` that throws: the close
  is in the state folder of the repository root, also from a subfolder.
- A healthy git from a subfolder: exactly one `git rev-parse`, and the close is in the state folder of the root.
- A git that prints another folder than the one with the `.git`: the close is in the state folder of the printed one.
- The present tests on a broken git and on a missing state stay as they are.

## Risks & Considerations

- A healthy git that needs more than 1 second is now treated as blocked. The fallback gives the same root, except with
  `core.worktree`, `GIT_DIR`, or a folder inside `.git`. Then the close goes to another state folder, and the jobs of the
  session keep running. That is so today for each git that fails, and before this fix a blocked git closed no session at
  all. A saved copy of the root for each session would fix it, but the issue asks for the fallback.
- On a drive that sleeps, the file reads of the fallback and of the state can block too. Node cannot limit those. This fix
  covers a git that blocks, as the issue asks.
- The start of the git process itself has no time limit, because Node starts a process in one blocking call. A helper process
  for it is too much for this case.
- The other commands (review, task, status) keep a git call with no time limit. A user can stop them.
- The issue asks for CI on macOS. That job is paused in this repository, so CI runs on Ubuntu and Windows. The PR says so.

## Constitution Check

- I. Upstream parity: met. The README names the difference. Upstream has the same call with no limit.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. The safe git options stay on the call, and no shell is used.
- V. Cross-platform: met. The async runner is used on all systems already.
- VI. Tested: met.

## Open Questions

None.
