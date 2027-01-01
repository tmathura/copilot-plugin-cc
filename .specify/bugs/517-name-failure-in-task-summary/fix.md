# Bug Fix: The summary of a failed task reads like a success

- **Slug**: 517-name-failure-in-task-summary
- **Fixed**: 2027-01-01
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The summary of a failed task is now `Task failed: ` and the first line of the reason, with or without an answer from Copilot. The summary
of a task that succeeded did not change. Patch release 1.0.70.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/copilot-companion.mjs` | modified | `executeTaskRun` has one constant, `failureReason`, for `payload.failureMessage` and the summary |
| `tests/runtime-task.test.mjs` | added tests | three, from one table |
| `docs/operations.md`, `README.md` | modified | the new summary, and the difference from Codex |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.70 |

## Tests Added or Updated

No present test changed. These three are in `tests/runtime-task.test.mjs`. They were written before the fix and failed:

- "the summary of a task that fails after it sent a text says that it failed, and why": behaviour `fail` with an answer.
- "the summary of a task that fails after it sent a text, with no error text says that it failed, and why": behaviour `fail-silent` with an
  answer.
- "the summary of a task that fails with no answer says that it failed, and why": behaviour `fail` with no answer.

Each one checks the exit code, the whole printed output, the job status, the whole saved summary, and the summary in `status <job id>`.

## Local Verification

All on Windows.

- Before the fix, `node --test tests/runtime-task.test.mjs` → exit code 1, 34 tests, 31 passed, 3 failed. The three new tests failed with
  "Expected values to be strictly deep-equal", and only the summary was different. The checks of the exit code and the printed output
  passed. The tests stopped there, so they did not get to the check of `status <job id>`.

  | Test | Summary before the fix | Expected |
  | --- | --- | --- |
  | `fail` with an answer | `I fixed the null check.` | `Task failed: fake copilot: model request failed` |
  | `fail-silent` with an answer | `I fixed the null check.` | `Task failed: Copilot reported a failed run (exit code 2).` |
  | `fail` with no answer | `fake copilot: model request failed` | `Task failed: fake copilot: model request failed` |

- After the fix, `node --test tests/runtime-task.test.mjs tests/runtime-review.test.mjs` → exit code 0, 59 tests, 58 passed, 1 skipped.
- `npm run build` → passed; `npm run check-version` → all versions are 1.0.70; `git diff --check` → no problems.
- The whole `npm test` and `claude plugin validate .` are not part of this step.

## Deviations from Assessment

- 2027-01-01, review round 1: the file header of `copilot-companion.mjs` now names the summary of a failed task, and `docs/operations.md`
  says what the summary is when only the stop of Copilot failed. No behaviour changed.

## Follow-ups

- When a run ends with a thrown error, for example when a failed run cannot be stopped, the summary stays the text of the request, as before.
  Tasks and reviews share that code. It gets its own ticket.
