# Bug Verification: The summary of a job that ended with an error does not name the error

- **Slug**: 524-name-error-in-job-summary
- **Tested**: 2027-01-01
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The summary of each failed job in the reproduction names the error. When Copilot could not be stopped, the summary
is the stop error. The test run had no failed test.

## Checks Performed

All on Windows, with Git Bash and Node 24.18.0. The checks ran on commit 373e857c plus the uncommitted change of the fix.

The tests ran 4 files at a time on this computer. CI runs plain `npm test`.

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix), Copilot still runs | a small script, not in the repo: a task with the fake Copilot, a failed result and a stop that fails | pass | `status` shows the stop error as the summary |
| Reproduction (post-fix), too old Copilot | a small script, not in the repo: a review and a task | pass | exit code 1, the error on stderr, nothing on stdout; the summaries start with `Review failed: ` and `Task failed: ` |
| Reproduction (before the fix) | not run here | not-run | assessment.md and fix.md give the summaries from before the fix |
| New tests | part of the regression suite | pass | 5 of 5 |
| Install | `npm ci --include=dev` | pass | exit code 0 |
| Regression suite | `node --test --test-concurrency=4 tests/*.test.mjs` | pass | 1299 tests, 1256 passed, 0 failed, 43 skipped |
| Type check | `npm run build` | pass | exit code 0 |
| Versions | `npm run check-version` | pass | all are 1.0.72 |
| Plugin | `claude plugin validate .` | pass | exit code 0 |
| Whitespace | `git diff HEAD --check` | pass | no problems |

## Output Excerpts

- Tests: `tests 1299`, `pass 1256`, `fail 0`, `skipped 43`.
- `npm run check-version`: `All version metadata matches 1.0.72.`
- `claude plugin validate .`: `Validation passed`.

The summary of the job, before and after the fix. The "Before" column is from fix.md and assessment.md.

| Case | Before | After |
| --- | --- | --- |
| Copilot could not be stopped | `look at the null check` | `Copilot (process <pid>) could not be stopped: the stop failed` |
| Task with a too old Copilot | `look at it` | `Task failed: Copilot CLI 1.0.92 is not supported. …` |
| Review with a too old Copilot | `Review working tree diff` | `Review failed: Copilot CLI 1.0.92 is not supported. …` |

## Residual Risks

- A real Copilot run was not checked. Only the fake Copilot was used.
- Not run on Linux or macOS.
- The limits in assessment.md stay: some failed jobs do not get a new summary.

## Recommendation

Close the bug after the merge. The symptom is gone, and the test run had no failed test.
