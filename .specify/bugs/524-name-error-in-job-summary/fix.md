# Bug Fix: The summary of a job that ended with an error does not name the error

- **Slug**: 524-name-error-in-job-summary
- **Fixed**: 2027-01-01
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

When a run ends with an error, the job now saves a summary that names it: `Task failed: ` or `Review failed: ` and the first line of the
error. When Copilot still runs, the summary is the whole stop error, and `runSummary` keeps the earlier summary for a later cancel. Patch
release 1.0.72.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/tracked-jobs.mjs` | modified | the `catch` in `runTrackedJob` builds the summary once and saves it in the job list and in the job file; the file header names it |
| `tests/tracked-jobs.test.mjs`, `tests/runtime-jobs.test.mjs`, `tests/runtime-task.test.mjs` | added tests | five: two pairs, each from one table, and one single test |
| `docs/operations.md`, `README.md` | modified | the new summary, and the difference from Codex |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.72 |

## Tests Added or Updated

No present test changed. The new tests were written before the fix and failed:

- `tests/runtime-jobs.test.mjs`, "the summary of a failed task names a Copilot that still runs, and a cancel puts the request back": a failed
  result and a stop that fails. It checks both records and `status <job id>`, and both records again after a cancel that worked.
- `tests/tracked-jobs.test.mjs`, "the summary of a task that ends with an error says that it failed, and why", and the same for a review: an
  error of two lines. It checks the summary, the whole `errorMessage`, and that there is no `runSummary`, in both records.
- `tests/runtime-task.test.mjs`, "the summary of a task with a too old Copilot says that it failed, and why", and the same for a review. It
  checks the exit code, the empty stdout, the error on stderr, the summary in the job list, and `status <job id>`.

## Local Verification

All on Windows.

- Before the fix, only the five new tests were run → exit code 1, 5 tests, 5 failed. Each one stopped at the check of the summary in the job
  list, so it did not get to the checks after that. The checks before it passed.

  | Test | Summary before the fix | Expected |
  | --- | --- | --- |
  | a Copilot that still runs | `look at the null check`, no `runSummary` | `Copilot (process <pid>) could not be stopped: the stop failed`, with the request in `runSummary` |
  | a task that ends with an error | `the request` | `Task failed: copilot exited with code 1` |
  | a review that ends with an error | `the request` | `Review failed: copilot exited with code 1` |
  | a task with a too old Copilot | `look at it` | `Task failed: Copilot CLI 1.0.92 is not supported. …` |
  | a review with a too old Copilot | `Review working tree diff` | `Review failed: Copilot CLI 1.0.92 is not supported. …` |

- After the fix, `node --test --test-concurrency=4 tests/tracked-jobs.test.mjs tests/runtime-jobs.test.mjs tests/runtime-task.test.mjs` →
  exit code 0, 124 tests, 124 passed.
- `npm run build` → passed; `npm run check-version` → all versions are 1.0.72; `git diff --check` → no problems.
- The whole `npm test` and `claude plugin validate .` are not part of this step.

## Deviations from Assessment

None.

## Follow-ups

None.
