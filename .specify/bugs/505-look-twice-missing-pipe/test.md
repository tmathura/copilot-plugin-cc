# Bug Verification: One list of pipes that misses a pipe counts as an ended process

- **Slug**: 505-look-twice-missing-pipe
- **Tested**: 2027-01-01
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce with a stand-in list that misses the pipe once. The full test run had no failed test.
The real fault of Windows was not seen in this check.

## Checks Performed

All on Windows, with Git Bash and Node 24.18.0. The checks ran on commit e5e5344b plus the uncommitted change of review round 1.

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | stand-in list that misses the pipe once, in `tests/process.test.mjs` | pass | stop ends the process |
| New tests | `node --test --test-name-pattern="two lists in a row\|held child gets its pipe" tests/process.test.mjs` | pass | 6 of 6 |
| New tests without the fix | not run here | from fix.md | 3 cases and the Windows test failed |
| Regression suite | `npm ci --include=dev`, then `npm test` | pass | 1270 tests, 1227 passed, 0 failed, 43 skipped |
| Type check | `npm run build` | pass | exit code 0 |
| Versions | `npm run check-version` | pass | all are 1.0.67 |
| Plugin | `claude plugin validate .` | pass | exit code 0 |
| Whitespace | `git diff HEAD --check` | pass | no problems |

## Output Excerpts

- `npm test`: `tests 1270`, `pass 1227`, `fail 0`, `skipped 43`.
- New tests: `tests 6`, `pass 6`, `fail 0`.
- `npm run check-version`: `All version metadata matches 1.0.67.`
- `claude plugin validate .`: `Validation passed`.

## Residual Risks

- The real fault was not reproduced. It is rare and depends on the load of the computer. The tests stand in for the list.
- The Windows test changed in review round 1. That it fails without the fix was seen again then, in a copy of the code, not in this check.
- Two misses in a row stay possible in theory. The result is then the same as before the fix.
- Not run on Linux or macOS here. Only Windows has these pipes.

## Recommendation

Close the bug after the merge. The symptom is gone with the stand-in list, and the full test run had no failed test.
