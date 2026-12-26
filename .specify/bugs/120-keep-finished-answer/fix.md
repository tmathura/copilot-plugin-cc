# Bug Fix: The answer of a finished run is dropped when its Copilot cannot be stopped

- **Slug**: 120-keep-finished-answer
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

When Copilot has reported success and only its stop fails, the run now comes back with its answer. The job is `failed`,
keeps the answer and the Copilot pid, and names the process. Every other failed stop throws, as before. This includes a
run that Copilot itself reports as failed, because its text can be only a part of the answer.

A background task can also fail to save its final status. The job then still names the process, in its error and in its
summary. The answer is then in the job log. Patch release 1.0.46.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/copilot.mjs` | modified | `withPromptMode` returns the turn with `status: 1`, the stop error and `copilotStillRunning`, only when the result has exit code 0 |
| `plugins/copilot/scripts/lib/tracked-jobs.mjs` | modified | `runTrackedJob` keeps the pid, its mark, the stop error and, in `runSummary`, the summary that the job had before the run ended |
| `plugins/copilot/scripts/copilot-companion.mjs` | modified | the three runs pass on the flag and the error; the worker keeps the pid, the stop error and a summary with it when the final status cannot be saved; a cancel that stops Copilot puts back the summary that the job had before the run ended; `executeTaskRun` and `executeReviewRun` are exported for the tests |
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

New, five tests:

- "a background task whose Copilot cannot be stopped shows its answer and the process, also after a cancel".
- "a worker whose final status cannot be saved keeps the pid and names a Copilot that still runs". It also checks the
  text of `/copilot:status`.
- "a run with no result, a failed result, or an error after its result still throws when its Copilot cannot be stopped".
- "a review whose Copilot cannot be stopped shows its answer and starts Copilot only once".
- "the status names a Copilot that still runs when neither the job file nor the log can be written".

The tests were written first. On the old code all of them failed, except "a run with no result, a failed result, or an
error after its result still throws...". That one guards behaviour that stays. Its case of a failed result, and the new
checks of the worker test, came with the early review. Both tests failed on the first version of this fix.

## Local Verification

- `node --test tests/tracked-jobs.test.mjs` → 32 pass, 0 fail
- `node --test tests/runtime-jobs.test.mjs` → 25 pass, 0 fail
- `node --test tests/runtime-review-safety.test.mjs` → 30 pass, 0 fail, 1 skipped (not for Windows)
- `node --test tests/copilot.test.mjs` → 34 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.46."
- The reproduction of the assessment, as a script: on the old code the run rejects. On the new code it returns "Fake
  Copilot answer.", and the job is `failed` with its pid.
- The test, build and version checks ran again after the early review, with these results. The script did not run again.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- 2026-12-26, code review round 2: after a cancel that worked, the summary could still be the stop error. This happened
  for an adversarial review, and for a task with an empty final message. The summary of such a run is the stop error
  itself, and `runTrackedJob` saved it as `runSummary`.
  - `runTrackedJob` now saves the summary that the job had before the run ended. The background worker did this already.
  - After the cancel, a task shows the short text of its prompt again, and a review shows its name and its target. The
    answer stays in the stored result.
  - A cancel now also puts back an empty summary. A task that is resumed with a blank prompt has one.
  - The tests of a stuck run, a stuck background task and a stuck second try now check this summary. These checks failed
    on the code before this change.
- 2026-12-26, code review round 1: after a cancel that worked, the cancel report and `/copilot:status` still said that
  Copilot could not be stopped. Nothing put back the summary that the job had before the run ended.
  - The state entry now keeps that summary in `runSummary` while the stop error is the `summary`. The background worker
    does the same when the final status cannot be saved.
  - A cancel that stops Copilot puts it back and removes `runSummary`. When the stop fails again, both stay as they are.
  - The error of the job and the stored result do not change. They say what happened in the run.
  - Three tests in `tests/runtime-jobs.test.mjs` have new checks for this. The checks of the restored summary failed on
    the code before this change.
- 2026-12-26, early review: two cases were wrong in the first version of this fix.
  - A run with a failed result (an exit code that is not 0) kept its text when its Copilot could not be stopped. The user
    could take a part of an answer for a complete one. Such a run now throws the stop error, as before the fix.
  - The final status of a background task could not be saved, and its Copilot could not be stopped. The job then held only
    the save error. Now its error has the stop error first and then the save error, and its summary is the stop error.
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
