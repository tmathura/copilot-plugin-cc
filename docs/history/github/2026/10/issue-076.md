---
kind: "issue"
number: 76
title: "Keep the SessionEnd hook inside its timeout when taskkill is slow"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-14T16:39:30Z"
updated_at: "2026-12-30T22:37:52Z"
closed_at: "2026-10-14T18:57:56Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/76"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,53]
---

# Issue #76: Keep the SessionEnd hook inside its timeout when taskkill is slow

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-14T16:39:30Z, https://github.com/tmathura/copilot-plugin-cc/issues/76

## Problem

The SessionEnd hook must end inside Claude Code's 5 s hook timeout (`plugins/copilot/hooks/hooks.json`).
`cleanupSessionJobs` (`plugins/copilot/scripts/session-lifecycle-hook.mjs`) plans a 3500 ms budget,
but two parts of the Windows stop are outside it:

- `terminateProcessTree` (`plugins/copilot/scripts/lib/process.mjs`) runs `taskkill /PID <pid> /T /F`
  with no time limit. One call takes 750 to 1400 ms on the owner's Windows 11 machine. A `taskkill`
  that stalls keeps the hook waiting until Claude Code kills it.
- The hook computes `forceKillAfterMs` before the stops start, but on Windows that wait starts only
  after `taskkill` returns. A slow `taskkill` that names a child that is still alive adds up to
  2000 ms more, which can use up the 500 ms kept for the last state update.

If Claude Code kills the hook, the last state update does not run, and the stopped jobs stay in the
job list. Found in the code review of #72 (PR #75), which made the stops run at the same time but
left this as it was.

## Expected behaviour

The SessionEnd hook ends inside its 5 s timeout on Windows, also when `taskkill` is slow or stalls,
and still runs its last state update.

## Solution requirements

- Give each `taskkill` a time limit tied to the hook's deadline, and count its time against the
  budget, not only the wait after it.
- A `taskkill` that runs out of time counts as a stop that did not finish: the job keeps its pids,
  so `/copilot:cancel` can try again.
- Keep `/copilot:cancel` behaviour as it is, apart from the time limit.
- Do not add a shell, and do not change the result shape of `terminateProcessTree`.

## Acceptance criteria

- [x] A test with a `taskkill` runner that never ends shows that `cleanupSessionJobs` ends before its
      budget and keeps the job with its pids.
- [x] A test with a slow `taskkill` that names a live child shows that the wait after it ends at the
      deadline.
- [x] `npm test` passes, and CI passes on Windows, macOS and Linux.

Scope change, 2026-10-14: a `taskkill` that runs out of time keeps the pid only while that process
is still alive. A pid whose process has exited is cleared, as the hook and cancel already do,
because Windows can reuse it and a retry would then stop another program.

Bug notes: .specify/bugs/076-sessionend-hook-taskkill-timeout/

***

**Comment** by `tmathura`, 2026-10-14T19:19:43Z, https://github.com/tmathura/copilot-plugin-cc/issues/76#issuecomment-6176409770

Reported upstream: openai/codex-plugin-cc#815
