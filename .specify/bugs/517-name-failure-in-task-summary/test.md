# Bug Verification: The summary of a failed task reads like a success

- **Slug**: 517-name-failure-in-task-summary
- **Tested**: 2027-01-01
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The summary of each failed task in the reproduction starts with `Task failed: ` and gives
the reason. The summary of a task that succeeded did not change. The code from before the fix still gives the answers of
the assessment. The test run had no failed test.

## Checks Performed

All on Windows, with Git Bash and Node 24.18.0. The checks ran on commit e76d0542 plus the uncommitted change of review
round 1.

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script in a temp folder runs a task with the fake Copilot, in temp folders | pass | the three failed tasks say `Task failed: `; the `ok` task is as before |
| Reproduction (before the fix) | the same script on a copy of the code of commit 941606d1 | pass | all four rows match the table in the assessment |
| New tests, the review summary test and the stop error test | `node --test --test-name-pattern=<three patterns>` on three test files | pass | 5 of 5 |
| New tests without the fix | not run here | not-run | fix.md says that the three new tests failed before the fix |
| Install | `npm ci --include=dev` | pass | exit code 0 |
| Regression suite | `npm test` | pass | 1292 tests, 1249 passed, 0 failed, 43 skipped |
| Type check | `npm run build` | pass | exit code 0 |
| Versions | `npm run check-version` | pass | all are 1.0.70 |
| Plugin | `claude plugin validate .` | pass | exit code 0 |
| Whitespace | `git diff HEAD --check` | pass | no problems |

## Output Excerpts

- `npm test`: `tests 1292`, `pass 1249`, `fail 0`, `skipped 43`.
- Named tests: `tests 5`, `pass 5`, `fail 0`, `skipped 0`.
- `npm run check-version`: `All version metadata matches 1.0.70.`
- `claude plugin validate .`: `Validation passed`.

The summary of the job, before and after the fix:

| Behaviour | Answer | Exit code | Job | Before | After |
| --- | --- | --- | --- | --- | --- |
| `fail` | "I fixed the null check." | 1 | `failed` | `I fixed the null check.` | `Task failed: fake copilot: model request failed` |
| `fail-silent` | "I fixed the null check." | 1 | `failed` | `I fixed the null check.` | `Task failed: Copilot reported a failed run (exit code 2).` |
| `fail` | none | 1 | `failed` | `fake copilot: model request failed` | `Task failed: fake copilot: model request failed` |
| `ok` | "I fixed the null check." | 0 | `completed` | `I fixed the null check.` | `I fixed the null check.` |

The end of the printed output was the same before and after the fix.

## Residual Risks

- A real Copilot run that fails was not checked. Only the fake Copilot was used.
- Not run on Linux or macOS.
- A run that ends with a thrown error keeps the text of the request as its summary, as before (fix.md, Follow-ups).

## Recommendation

Close the bug after the merge. The symptom is gone, and the test run had no failed test.
