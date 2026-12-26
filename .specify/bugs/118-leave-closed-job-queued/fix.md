# Bug Fix: A worker claims a queued job whose session has closed

- **Slug**: 118-leave-closed-job-queued
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

A worker now checks the Claude session of a queued job before it claims the job. When the session closed after the job
was made, the job stays `queued`, its log says why, and the worker ends with exit code 0. Patch release 1.0.48.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/copilot-companion.mjs` | modified | `runClaimedTask` and `handleTaskWorker`; the notice at the top |
| `tests/runtime-jobs.test.mjs` | tests added | three tests, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.48 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.48 |

## Tests Added or Updated

All are in `tests/runtime-jobs.test.mjs`. No existing test changed.

- "a queued job whose session closed before its worker starts stays queued, and a cancel then works". It runs with and
  without a saved worker pid.
- "a queued job of a closed session stays queued when its log cannot be written".
- "a worker runs a queued job of a resumed session, which closed before the job was made".

The tests were written first. On the old code the first two failed: Copilot ran and the job ended as `completed`. The
third passes before and after the fix.

## Local Verification

- `node --test tests/runtime-jobs.test.mjs` → 28 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.48."
- `git diff --check` → exit 0
- A script that closes the session between the job and its worker: the old code ran Copilot once. The new code did not
  run it, the job stayed `queued`, and a cancel worked.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- The last check of the status, after the run, moved from `handleTaskWorker` to the end of `runClaimedTask`. That check
  needs to know whether Copilot still runs, and a return value of `true` cannot say that. The behaviour is the same.
  `runClaimedTask` therefore does not return whether it claimed the job, as the plan said.
- 2026-12-26, review round 1: a correction of the last risk in the assessment. The status shows a refused job only in the
  Claude session that made it, also after `claude --resume`. There it counts as an active job, so `--resume` of a task
  refuses until the job is cancelled. Another session does not list it, and only a cancel with its id removes it. The code
  did not change: the issue asks that the job stays `queued`.

## Follow-ups

None.
