# Bug Fix: The answer of a finished run is dropped when its Copilot cannot be stopped

- **Slug**: 120-keep-finished-answer
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

When Copilot has sent its result and only its stop fails, the run now comes back with its answer. The job is `failed`,
keeps the answer and the Copilot pid, and names the process. Every other failed stop throws, as before. Patch release
1.0.46.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/copilot.mjs` | modified | `withPromptMode` returns the turn with `status: 1`, the stop error and `copilotStillRunning` |
| `plugins/copilot/scripts/lib/tracked-jobs.mjs` | modified | `runTrackedJob` keeps the pid, its mark and the stop error of such a run |
| `plugins/copilot/scripts/copilot-companion.mjs` | modified | the three runs pass on the flag and the error; the worker keeps the pid when the final status cannot be saved; `executeTaskRun` and `executeReviewRun` are exported for the tests |
| `tests/runtime-jobs.test.mjs`, `tests/runtime-review-safety.test.mjs`, `tests/tracked-jobs.test.mjs` | tests changed and added | see below |
| `tests/runtime-helpers.mjs`, `tests/fake-copilot-fixture.mjs` | modified | broken stops, and a line that the fake Copilot sends after its result |
| `docs/operations.md` | modified | the new outcome of a job |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.46 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.46 |

## Tests Added or Updated

Changed, as the assessment says:

- "a run whose Copilot cannot be stopped keeps its answer and the Copilot pid, so a cancel can still stop it"
  (`tests/runtime-jobs.test.mjs`).
- "a second try whose Copilot cannot be stopped keeps its answer and the Copilot pid, so a cancel can still stop it"
  (`tests/runtime-review-safety.test.mjs`).

New:

- "a background task whose Copilot cannot be stopped shows its answer and the process, also after a cancel".
- "a worker whose final status cannot be saved keeps the pid of a Copilot that still runs".
- "a run with no result, or with an error after its result, still throws when its Copilot cannot be stopped".
- "a review whose Copilot cannot be stopped shows its answer and starts Copilot only once".
- "the status names a Copilot that still runs when neither the job file nor the log can be written".

The tests were written first. On the old code all of them failed, except "a run with no result, or with an error after
its result, still throws...". That one passes before and after the fix, because it guards behaviour that stays.

## Local Verification

- `node --test tests/tracked-jobs.test.mjs` → 32 pass, 0 fail
- `node --test tests/runtime-jobs.test.mjs` → 25 pass, 0 fail
- `node --test tests/runtime-review-safety.test.mjs` → 30 pass, 0 fail, 1 skipped (not for Windows)
- `node --test tests/copilot.test.mjs` → 34 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.46."
- The reproduction of the assessment, as a script: on the old code the run rejects. On the new code it returns "Fake
  Copilot answer.", and the job is `failed` with its pid.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- The three runs pass on the error text too, not only `copilotStillRunning`. `runTrackedJob` needs it for the
  `errorMessage` and the `summary`.
- The background worker passes `copilotStillRunning` on when the final status could not be saved. Before the fix, the
  thrown error did this. Without it, the job would lose the Copilot pid.
- `executeTaskRun` and `executeReviewRun` are now exported, so that the two changed tests use the real mapping. On
  Windows, Copilot ends together with its companion process, so these tests run the companion's code in the test process.
- The test files `tests/tracked-jobs.test.mjs`, `tests/runtime-helpers.mjs` and `tests/fake-copilot-fixture.mjs` are not
  in the list of the assessment. The new tests need them.

## Follow-ups

None.
