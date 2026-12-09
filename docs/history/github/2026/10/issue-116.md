---
kind: "issue"
number: 116
title: "Give the git calls in the SessionEnd hook a time limit"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:13:04Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/116"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,32]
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

- [ ] With a `git` that blocks, the SessionEnd hook ends within 5 s and records the close.
- [ ] A normal SessionEnd runs `git rev-parse` once, not twice.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and CI passes on ubuntu, macOS and Windows.
