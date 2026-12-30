---
kind: "issue"
number: 98
title: "Stop the Copilot that a gate job kept when its companion ends by itself"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-20T00:38:34Z"
updated_at: "2026-12-30T22:38:20Z"
closed_at: "2026-12-26T12:56:32Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/98"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,44]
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

- [x] A test: the companion ends by itself with its job `failed` and a live `copilotPid`; after the gate, that pid is gone and the job is still `failed`.
- [x] A job that ended with no pids is left as it is (no "nothing to cancel" error on stderr).
- [ ] `npm test`, `npm run build` and `claude plugin validate .` pass, and CI passes on ubuntu, macOS and Windows.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree on the condition from the owner's comment: the gate also takes a job for which `hasPendingStop` is true. `cancelJob` does the rest and keeps the status.
- Taken from the plan review: the test of a job with no pid makes the gate show its stderr, so that a wrong condition cannot pass (Codex); a test where the stop fails again (Codex); the text says that the gate tries once more, not that no Copilot stays (Codex).
- Copilot (plan review) found no other point: the folder of the notes is always part of a bug fix.
- Not taken: the new condition only when the companion ends by itself (Codex). The owner's comment gives it for both cases, and the stop of a `cancelled` job with a pid left is the same. The macOS criterion is not decided again (Codex, Copilot): its CI job is paused by an earlier decision, and the PR says that macOS was not checked.
- Plan review: 1 round. The other findings are applied.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/098-stop-kept-gate-copilot/

***

**Comment** by `tmathura`, 2026-10-21T08:50:39Z, https://github.com/tmathura/copilot-plugin-cc/issues/98#issuecomment-6311964026

Review notes from a code read on 2026-10-21 (main at 960d3c1).

- The fix is one condition. In `cancelCompanionJob` (`stop-review-gate-hook.mjs:180`) the finder is `entry.status === "running" || (overrideFailed && entry.status === "failed")`. Add `|| hasPendingStop(entry)`. `cancelJob` (`copilot-companion.mjs:1168`) already accepts a pending-stop job without `overrideFailed` and keeps its status, so nothing else changes.
- Keep `hasPendingStop(entry)` as the condition, not a plain `status === "failed"`. For a `failed` job with no pids, `cancelJob` throws "Job ... is already failed, so there is nothing to cancel." (`copilot-companion.mjs:1171`). A plain status check would hit that and fail the third acceptance criterion (no error on stderr).
- The reason text in the normal-exit branch is "The stop-time review's companion ended before its job did." For a pending-stop job that is not true: the job did end, only its Copilot lived on. The reason only goes to the log line, so it is harmless, but a second reason string for this case would read right.

***

**Comment** by `tmathura`, 2026-12-30T22:38:20Z, https://github.com/tmathura/copilot-plugin-cc/issues/98#issuecomment-8236857794

Acceptance criteria that are not met

- `npm test`, `npm run build` and `claude plugin validate .` pass, and CI passes on ubuntu, macOS and Windows.
  Reason: The commands passed and CI passed on Ubuntu and Windows, but CI did not run on macOS because that job was paused, and the PR lists macOS as not checked.
