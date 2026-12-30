---
kind: "issue"
number: 116
title: "Give the git calls in the SessionEnd hook a time limit"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:13:04Z"
updated_at: "2026-12-30T22:38:54Z"
closed_at: "2026-12-25T23:51:36Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/116"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,45]
---

# Issue #116: Give the git calls in the SessionEnd hook a time limit

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:04Z, https://github.com/tmathura/copilot-plugin-cc/issues/116

## Problem

The SessionEnd hook has a 5-second limit (`plugins/copilot/hooks/hooks.json`) and a 3500 ms budget (`SESSION_END_BUDGET_MS`, `plugins/copilot/scripts/session-lifecycle-hook.mjs:30`). The budget bounds the lock waits and the stops, but not the two `git rev-parse` calls that run before it applies: `session-lifecycle-hook.mjs:86` calls `resolveWorkspaceRoot` (`lib/workspace.mjs:40`, then `lib/git.mjs:95`, then `lib/process.mjs:20`, a `spawnSync` with no `timeout`). It runs a second time at `lib/state.mjs:51`, because the root cache is keyed by `cwd` and the second call uses `workspaceRoot` as its key.

If `git` blocks (a network share, an antivirus or WSL-interop `git` shim, a repo on a sleeping drive) for more than about 4.5 s, Claude Code kills the hook before it records the session close. Then nothing of that session is cancelled or stopped, and later companions from the session are not refused. Found by code review on 2026-10-21, from the code; not seen in a run.

## Expected behaviour

Every step of the SessionEnd hook, also the git calls, ends inside the hook's budget. When git does not answer in time, the hook still records the close and stops what it can with the time left.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Pass a `timeout` to the `spawnSync` that `getRepoRoot` uses, taken from the hook's deadline, or resolve the root once and reuse it. Key the root cache by the resolved root so the second spawn goes away.
- When git fails or times out, fall back to the cwd-keyed state folder, as the hook does when cwd is not a repo, so the close is still recorded.
- A test with a `git` stub that sleeps longer than the budget: the hook exits within 5 s and the session is recorded as closed.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [x] With a `git` that blocks, the SessionEnd hook ends within 5 s and records the close.
- [x] A normal SessionEnd runs `git rev-parse` once, not twice.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and CI passes on ubuntu, macOS and Windows.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: a time limit for the `git rev-parse` of the hook, taken from its budget; the close goes to the nearest folder with a `.git`, or to the folder itself, when git does not answer; the root is found once; a test with a git that blocks.
- Taken from Codex: the call uses the runner that does not wait for a git that cannot be stopped. Copilot planned a `timeout` for the present call, which can still wait.
- Taken from the plan review: only the hook keeps the root for later calls, so the other commands do not change; the test git cannot be stopped; tests for a git that prints nothing, prints another folder, is missing, or cannot be started.
- Not taken: closing the session under two folders (only one of them is known); a saved copy of the root for each session (Codex, Copilot: with `core.worktree` or `GIT_DIR` the close still goes to another state folder when git blocks, as with a broken git today); a helper process that starts git (Codex); a limit on file reads of a sleeping drive (Codex; Node has none).
- Plan review: 2 rounds, Codex and Copilot `needs-attention` in both. Each finding is applied, or rejected as above.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/116-limit-git-in-session-end/

***

**Comment** by `tmathura`, 2026-12-30T22:38:53Z, https://github.com/tmathura/copilot-plugin-cc/issues/116#issuecomment-8236870241

Acceptance criteria that are not met

- `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and CI passes on ubuntu, macOS and Windows.
  Reason: The commands passed and CI passed on Ubuntu and Windows, but CI did not run on macOS because that job was paused, and the PR lists macOS as not checked.
