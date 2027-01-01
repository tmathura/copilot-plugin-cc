# Bug Assessment: The summary of a job that ended with an error does not name the error

- **Slug**: 524-name-error-in-job-summary
- **Created**: 2027-01-01
- **Source**: pasted text (issue #524)
- **Verdict**: valid
- **Severity**: low. The status is right, but `/copilot:status` gives no reason, and it can hide that a Copilot still runs.

## Report (summarized)

A job whose run throws an error is saved as `failed`, with the error in `errorMessage`. Its summary stays the text of the request.

## Reproduction

On 2027-01-01, on commit 373e857c, with the fake Copilot: a task with the request "look at the null check", a failed result, and a stop that
fails.

- `runTrackedJob` throws `Copilot (process 80188) could not be stopped: the stop failed`, and the job has this text in `errorMessage`.
- `/copilot:status task-x` prints `Summary: look at the null check`. Only `/copilot:result task-x` shows the error.

The same shows in a simple case: with a Copilot CLI that is too old, a task and a review end with exit 1 and the error on stderr. Their jobs are
`failed`, with the summaries "look at it" (the request) and "Review working tree diff".

Expected: the summary names the error.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/tracked-jobs.mjs`, `runTrackedJob`: the `catch` around `runner()` saves `status`, `phase`, `errorMessage` and the
  pids in the job list and in the job file, but no summary.
- `plugins/copilot/scripts/copilot-companion.mjs`, `cancelJob`: it puts `runSummary` back as the summary when the stop of Copilot worked. It
  needs no change.

`/copilot:status`, `/copilot:result` and `task-resume-candidate --json` show the saved summary. No code reads its text to decide something.

## Root Cause Hypothesis

The `catch` saves `errorMessage` in both records and leaves the summary that the job had at its start. Confidence: high, the code shows it and it is
reproduced. #120, #502 and #517 changed the summary only for a run that returns a result.

## Proposed Remediation

**Preferred**: the `catch` in `runTrackedJob` also saves a summary, in the job list and in the job file. Tasks and reviews share this code.

- Copilot still runs (`error.copilotStillRunning`): `summary` is the error, and `runSummary` keeps the earlier summary. This is what a run that
  succeeded and whose Copilot cannot be stopped does today. A later `/copilot:cancel` that stops the Copilot puts the earlier summary back, with the
  code that is there, so the summary names no process that is gone.
- Any other error: `summary` is `Task failed: ` and the first line of the error, or `Review failed: ` for a job of the class `review`. This is
  the form of #502 and #517.

`errorMessage` does not change. The `task` command and the two review commands still print the whole error on stderr and end with the same exit
code, because the `catch` throws the same error again. `status`, `result` and `task-resume-candidate --json` show the saved summary, so they
show the new text.

**Limits**:

- When a run fails and its Copilot cannot be stopped either, only the error of the stop reaches the job. So after a cancel that worked, the summary is the
  text of the request again, next to the status `failed`. The reason of the failed run is not known there.
- A job that did not get to this code keeps its summary: a background worker that could not start, or that stopped before its run began, and
  a worker whose first save of the failed status did not work. The issue asks for one change, where the failed job is saved.

**Alternatives**:

- Build the text when the status is shown: then the job list and the job file still hold the old summary, and the issue asks for the saved one.
- Change the callers of `runTrackedJob`: two places in place of one.

**Upstream**: codex-plugin-cc does not change the summary there either. No code is taken from there.

**Files likely to change**: `plugins/copilot/scripts/lib/tracked-jobs.mjs`, `tests/tracked-jobs.test.mjs`, `tests/runtime-jobs.test.mjs`, `tests/runtime-task.test.mjs`,
`docs/operations.md` ("Status and result", "Fields of a job"), the row in the README section "Differences from the Codex plugin",
`plugins/copilot/CHANGELOG.md` and the version files (1.0.72, patch).

**Tests to add**, written first. All three must fail before the fix:

- `tests/runtime-jobs.test.mjs`: a task with a failed result and a stop that fails. The summary in the job list and in the job file is the stop error,
  `runSummary` is the request, and `status <job id>` shows the error. After a cancel that worked, both records have the request as the summary and no `runSummary`.
- `tests/tracked-jobs.test.mjs`: a task and a review that throw an error of two lines. The summary in both records is `Task failed: ` or
  `Review failed: ` and the first line. `errorMessage` has the whole error, and there is no `runSummary`.
- `tests/runtime-task.test.mjs`: a task and a review with a Copilot CLI that is too old. Exit 1, nothing on stdout, and the whole error on stderr, as
  today. The summary is `Task failed: ` or `Review failed: ` and the error, and `status <job id>` shows it.

Tests that are there stay as they are.

**Checks**: the tests of `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .`.

## Risks & Considerations

- A script that compares the summary of a failed job with the request sees another text. The summary is a text for people, and the status field is
  there for scripts.

## Open Questions

None.

## Constitution Check

- I. Upstream parity: met. The difference has its row in the README with its reason (correctness).
- II. Only reviewed code: met. The code is written here, and the normal review loops run.
- III. Copilot CLI through documented interfaces only: not relevant. No Copilot call changes.
- IV. Safe by default: met. The error was in the job list and in the job file already, as `errorMessage`. The plugin puts no token in it.
- V. Cross-platform: met. No path or process code changes.
- VI. Tested: met by the plan. The proof is still to come: the tests above at the merge, and the release run on Windows before the release. The
  failure paths are an error with and without a Copilot that still runs.

Mode: bug triage
