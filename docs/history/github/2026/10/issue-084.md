---
kind: "issue"
number: 84
title: "Keep a stopped gate job cancelled when its companion saves it as failed first"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-15T20:17:29Z"
updated_at: "2026-10-20T00:30:02Z"
closed_at: "2026-10-20T00:30:02Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/84"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,66]
---

# Issue #84: Keep a stopped gate job cancelled when its companion saves it as failed first

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-15T20:17:29Z, https://github.com/tmathura/copilot-plugin-cc/issues/84

## Problem

When the Stop gate's review runs past its limit, the gate stops its companion and then cancels the
job. On Windows the job can end `failed` instead of `cancelled`, without the message "The stop-time
review timed out."

Evidence: PR #83, CI run https://github.com/tmathura/copilot-plugin-cc/actions/runs/38798188101
(attempt 2), job `CI (windows-latest)`. The test "a gate run past its limit blocks, stops the
companion, Copilot and its child, and removes the patch folder"
(`tests/runtime-gate-stop.test.mjs:95`) failed:

```
+   'failed',
-   'cancelled',
```

The rerun of the same job passed. Cause, from the code:

- On a timeout, `runCompanionTask` first stops the companion's process tree
  (`terminateProcessTree`, `taskkill /T /F` on Windows), then calls `cancelCompanionJob`
  (`plugins/copilot/scripts/stop-review-gate-hook.mjs:228-236`).
- `taskkill /T /F` does not stop the tree in a fixed order. When Copilot dies first, the companion
  still runs for a moment. Its runner fails, and it saves the job as `failed`
  (`plugins/copilot/scripts/lib/tracked-jobs.mjs:225-256`).
- `cancelCompanionJob` cancels only a job whose status is `running`
  (`plugins/copilot/scripts/stop-review-gate-hook.mjs:174-181`), so it leaves the `failed` job as
  it is.

The split of the runtime tests (#81) runs more test files at the same time, which makes this race
more likely in CI.

## Expected behaviour

A gate run that the gate stops (past its limit, or by a signal) always leaves its job `cancelled`,
with the gate's reason as its error message, on every OS.

## Solution requirements

- Fix the race in the gate's stop path, not in the test.
- Keep the order that stops the companion before the job is cancelled, so no new Copilot can start.
- Do not change the test's assertions or its time limits.

## Acceptance criteria

- [ ] The gate's job is `cancelled` with "The stop-time review timed out." (or "was stopped") even
      when the companion saved it as `failed` while it was being stopped.
- [ ] A test covers the case where the job is already `failed` when the gate cancels it.
- [ ] CI passes on ubuntu, macOS and Windows.


## Plan comparison

- **Agree:** Claude, Codex and Copilot find the same root cause: the `running` filter in `cancelCompanionJob`, and `cancelJob` refusing a finished job. All three add an internal `cancelJob` option that turns a `failed` job into `cancelled`. Only the gate's timeout and signal branch uses it, after the companion is stopped. The "companion ended before its job did" branch stays as it is. All three test with the `terminateImpl` seam. All three rejected having the gate rewrite the record itself, because `cancelJob` already has the lock, log and pid handling.
- **Differ:** Codex suggested overriding the job whatever its status. Claude keeps a `completed` job `completed`, because a finished review has a real result.
- **Plan review (3 rounds):** added tests for a `failed` job that keeps a `copilotPid`, the signal path ("was stopped"), and a natural failure that stays `failed`. The Risks section now says that a run that failed for its own reason just before the limit also ends `cancelled`.

Bug notes: .specify/bugs/084-keep-stopped-gate-job-cancelled/
