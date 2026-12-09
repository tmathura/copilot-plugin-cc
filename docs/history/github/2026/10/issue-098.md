---
kind: "issue"
number: 98
title: "Stop the Copilot that a gate job kept when its companion ends by itself"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-20T00:38:34Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/98"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,31]
---

# Issue #98: Stop the Copilot that a gate job kept when its companion ends by itself

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-20T00:38:34Z, https://github.com/tmathura/copilot-plugin-cc/issues/98

## Problem

When the Stop gate's companion ends by itself, the gate cancels the companion's job only when its status is `running` (`cancelCompanionJob` in `plugins/copilot/scripts/stop-review-gate-hook.mjs`, the "companion ended before its job did" branch). A job can also end with a stop still pending: `runTrackedJob` saves it as `failed` but keeps its `copilotPid` when Copilot could not be stopped (`copilotStillRunning`, `plugins/copilot/scripts/lib/tracked-jobs.mjs`). A `cancelled` job whose Copilot stop failed also keeps its pids. In both cases the gate skips the job, so that Copilot keeps running after the hook returns, until someone runs `/copilot:cancel`.

Found by `code-review` on PR #97 (#84), from the code; not seen in a run. `cancelJob` already handles such a job (`hasPendingStop` in `plugins/copilot/scripts/lib/state.mjs`): it stops its processes and keeps its outcome.

## Expected behaviour

When the gate's companion ends by itself, any Copilot that its job still names is stopped, and the job keeps its outcome (`failed` stays `failed`).

## Solution requirements

- In the "ended before its job did" branch, also find the gate's job when it has a pending stop (`hasPendingStop`), and let `cancelJob` stop its processes.
- Do not change the job's outcome there: no `overrideFailed`.
- Keep the timeout and signal branch as it is (#84).
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A test: the companion ends by itself with its job `failed` and a live `copilotPid`; after the gate, that pid is gone and the job is still `failed`.
- [ ] A job that ended with no pids is left as it is (no "nothing to cancel" error on stderr).
- [ ] `npm test`, `npm run build` and `claude plugin validate .` pass, and CI passes on ubuntu, macOS and Windows.

***

**Comment** by `tmathura`, 2026-10-21T08:50:39Z, https://github.com/tmathura/copilot-plugin-cc/issues/98#issuecomment-6311964026

Review notes from a code read on 2026-10-21 (main at 960d3c1).

- The fix is one condition. In `cancelCompanionJob` (`stop-review-gate-hook.mjs:180`) the finder is `entry.status === "running" || (overrideFailed && entry.status === "failed")`. Add `|| hasPendingStop(entry)`. `cancelJob` (`copilot-companion.mjs:1168`) already accepts a pending-stop job without `overrideFailed` and keeps its status, so nothing else changes.
- Keep `hasPendingStop(entry)` as the condition, not a plain `status === "failed"`. For a `failed` job with no pids, `cancelJob` throws "Job ... is already failed, so there is nothing to cancel." (`copilot-companion.mjs:1171`). A plain status check would hit that and fail the third acceptance criterion (no error on stderr).
- The reason text in the normal-exit branch is "The stop-time review's companion ended before its job did." For a pending-stop job that is not true: the job did end, only its Copilot lived on. The reason only goes to the log line, so it is harmless, but a second reason string for this case would read right.
