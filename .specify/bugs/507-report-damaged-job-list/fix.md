# Bug Fix: A damaged job list looks like an empty one

- **Slug**: 507-report-damaged-job-list
- **Fixed**: 2027-01-01
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

`listJobs` now reads the state file strictly. So `status`, `result`, `cancel` and `task-resume-candidate` name a state file that cannot be
read, with the reason, and do not act as if there are no jobs. Patch release 1.0.69.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/state.mjs` | modified | `listJobs` passes `strict: true` |
| `plugins/copilot/scripts/copilot-companion.mjs` | modified | `hasOwnJobs` reads with `loadState(folder).jobs`, not strictly |
| `plugins/copilot/scripts/stop-review-gate-hook.mjs` | modified | config and jobs come from one strict read; `main` has no options |
| `plugins/copilot/commands/rescue.md` | modified | one line: show the message and stop |
| `tests/runtime-helpers.mjs` | modified | new helper `damageJobState` |
| `tests/runtime-jobs.test.mjs`, `tests/state.test.mjs`, `tests/runtime-cwd.test.mjs`, `tests/commands.test.mjs` | added tests | two in the first file, one in each other |
| `docs/operations.md`, `README.md` | modified | the new answer, and the difference from Codex |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.69 |

## Tests Added or Updated

No present test changed. These three were written before the fix and failed:

- `tests/runtime-jobs.test.mjs`, "status, result, cancel and the resume check name a damaged job state and its reason, and do not change
  it": seven cases.
- `tests/state.test.mjs`, "listJobs gives an empty list with no state file, and an error for a file with no JSON object".
- `tests/commands.test.mjs`, "rescue shows the error of a job state that cannot be read, and starts no subagent".

These two passed before the fix too, and guard what must stay:

- `tests/runtime-jobs.test.mjs`, "setup still gives its report when the job state is damaged".
- `tests/runtime-cwd.test.mjs`, "status, result and cancel refuse a deleted folder whose job state is damaged".

## Local Verification

All on Windows.

- Before the fix, only the new tests: exit code 1 for the first three files, and 0 for the two guards.
  - `tests/runtime-jobs.test.mjs`: all seven cases failed with "Expected values to be strictly deep-equal". `status` gave exit code 0 and
    "No jobs recorded yet.", `result` gave "No finished Copilot jobs found for this repository yet.", and `cancel` gave "No active Copilot
    jobs to cancel." Each of the three with a job id gave "No job found for "task-gone"." `task-resume-candidate --json` gave exit
    code 0 and `"available": false`.
  - `tests/state.test.mjs`: "Missing expected exception: { not json". The test stopped there, so it did not get to the file with `[]`.
  - `tests/commands.test.mjs`: "The input did not match the regular expression". The line was not there.
- After the fix, the new tests pass. Then each whole file, one after the other, with exit code 0:

  | File | Tests | Passed | Skipped |
  | --- | --- | --- | --- |
  | `tests/state.test.mjs` | 99 | 95 | 4 |
  | `tests/runtime-jobs.test.mjs` | 52 | 52 | 0 |
  | `tests/runtime-cwd.test.mjs` | 28 | 28 | 0 |
  | `tests/runtime-setup.test.mjs`, with the setup test that is now in `tests/runtime-jobs.test.mjs` | 15 | 13 | 2 |
  | `tests/commands.test.mjs` | 21 | 21 | 0 |
  | `tests/runtime-hooks.test.mjs` | 62 | 61 | 1 |
  | `tests/runtime-gate-stop.test.mjs` | 13 | 12 | 1 |

- `npm run build` → passed; `npm run check-version` → all versions are 1.0.69; `git diff --check` → no problems.
- The whole `npm test` and `claude plugin validate .` are not part of this step.

## Deviations from Assessment

- 2027-01-01: the test for `setup` is in `tests/runtime-jobs.test.mjs`, next to the other test for a damaged file, and not in
  `tests/runtime-setup.test.mjs` as first planned. That file has a made-up token in an older test, which the check before a commit reports.
  The test itself checks the same.

## Follow-ups

None.
