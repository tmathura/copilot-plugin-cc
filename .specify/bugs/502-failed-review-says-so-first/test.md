# Bug Verification: A failed review shows its text without saying that it failed

- **Slug**: 502-failed-review-says-so-first
- **Tested**: 2027-01-01
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce with the new tests and a direct call of the renderer. A failed review now says first that it failed.
The test run had no failed test. No failed review of the real Copilot CLI was run.

## Checks Performed

All on Windows, with Git Bash and Node 24.18.0. The checks ran on commit 8e736543 plus the uncommitted change.

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | `renderNativeReviewResult`, status 1, a text and an error text | pass | failure first, then reason, then text |
| Reproduction (post-fix) | fake Copilot, in `tests/runtime-review.test.mjs` | pass | part of the new tests |
| New tests | `node --test --test-name-pattern=<six names> tests/render.test.mjs tests/runtime-review.test.mjs` | pass | 6 of 6 |
| New tests without the fix | not run here | from fix.md | 4 failed and 2 passed before the fix |
| Install | `npm ci --include=dev` | pass | exit code 0 |
| Regression suite | `npm run test:short` | pass | exit code 0, no failure mark; counts of passed and skipped not shown |
| Type check | `npm run build` | pass | exit code 0 |
| Versions | `npm run check-version` | pass | all are 1.0.68 |
| Plugin | `claude plugin validate .` | pass | exit code 0 |
| Whitespace | `git diff HEAD --check` | pass | no problems |

## Output Excerpts

- `npm run test:short`: 1276 result dots and no `X`. The dot reporter prints no totals.
- New tests: `tests 6`, `pass 6`, `fail 0`, `skipped 0`.
- `npm run check-version`: `All version metadata matches 1.0.68.`
- `claude plugin validate .`: `Validation passed`.

The report of a failed review with the text "No issues found so far." and the error "model request failed":

````text
# Copilot Review

Target: working tree diff

Copilot review failed.

stderr:

```text
model request failed
```

Raw final message:

```text
No issues found so far.
```
````

## Residual Risks

- A failed run of the real Copilot CLI was not seen. The tests use the fake Copilot.
- The number of skipped tests in the full run is not known.
- Not run on Linux or macOS here.

## Recommendation

Close the bug after the merge. The symptom is gone, and the test run had no failed test.
