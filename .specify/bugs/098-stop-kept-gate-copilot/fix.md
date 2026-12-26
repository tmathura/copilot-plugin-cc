# Bug Fix: The review gate leaves a Copilot that its ended job still names

- **Slug**: 098-stop-kept-gate-copilot
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

When the companion of the review gate has ended, the gate now also takes its job when that job is `failed` or
`cancelled` and still names a process. It stops the process and keeps the status and the error of the job.

This stop can fail too. When the review run failed, the block reason then has the error of the stop after the other text.
It names the job and the `/copilot:cancel` command. This is also so when the companion gives a `failureMessage` in its JSON.
The job keeps the pid. Patch release 1.0.47.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/stop-review-gate-hook.mjs` | modified | `cancelCompanionJob` also takes a job with `hasPendingStop`, with its own reason; `runCompanionTask` gives the error of a failed stop back in `stopError`, and `runStopReview` adds it to the block reason of a failed run; the notice at the top |
| `tests/runtime-gate-stop.test.mjs` | tests added | five tests, see below |
| `docs/operations.md` | modified | what the gate does with such a job |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.47 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.47 |

## Tests Added or Updated

All are in `tests/runtime-gate-stop.test.mjs`. No existing test changed.

- "a gate whose companion ended stops the Copilot that its failed job still names".
- "a gate whose companion ended stops the Copilot that its cancelled job still names".
- "a gate that cannot stop the Copilot of its failed job blocks, and a cancel can still stop it".
- "a gate that cannot stop the Copilot of its failed job also gives the failure message of the companion".
- "a gate whose job failed and names no process does not try to cancel it".

The tests were written first. On the old code the first three failed. The fourth came with the early review. It failed on
the first version of this fix. The last one passes before and after the fix, because it guards behaviour that stays.

On Windows, Copilot ends together with its companion. So in the first four tests, the test writes the ended job itself,
with another live process in the place of Copilot. The first three then kill the companion. The fourth kills the first
Copilot, so the companion prints its JSON with a `failureMessage` and ends with 1.

## Local Verification

- `node --test tests/runtime-gate-stop.test.mjs` → 10 pass, 0 fail, 1 skipped (not for Windows)
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.47."
- `git diff --check` → exit 0
- The case of the assessment, as a script, with a `failed` and a `cancelled` job: on the old code the process still runs
  after the gate. On the new code it is gone, and the job keeps its status and its first error.
- The test, build, version and `git diff` checks ran again after the early review, with these results. The script did not
  run again.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- 2026-12-26, early review: one case was wrong in the first version of this fix. The companion printed a `failureMessage` in
  its JSON and ended with 1, and the gate could not stop Copilot either. The gate added the error of the stop to stderr, but
  it shows the JSON message in place of stderr. So the user did not see the job ID and the `/copilot:cancel` command. Now
  the block reason has both texts.

## Follow-ups

None.
