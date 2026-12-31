# Bug Verification: The end of a session can leave Copilot running

- **Slug**: 503-clean-up-session-jobs-detached
- **Tested**: 2027-01-01
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

With the fixed plugin, the bug did not reproduce in two real session ends. The full test suite passed five times in a row on Windows 11, with no
failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (before the fix) | `claude -p` with the plugin of `main`, and a running test job of two processes | reproduces | two of two session ends left processes running (Claude Code 2.1.358, Windows 11) |
| Reproduction (post-fix) | the same, with the fixed plugin | pass | two of two session ends returned while the processes still ran; 13 seconds later all processes were stopped and the job was removed |
| Install | `npm ci --include=dev` | pass | exit 0 |
| Type check | `npm run build` | pass | exit 0 |
| Short test run | `npm run test:short` | pass | exit 0 |
| Version check | `npm run check-version` | pass | exit 0, all at 1.0.65 |
| Plugin validation | `claude plugin validate .` | pass | exit 0 |
| New and regression tests, run 1 | `npm test` | pass | exit 0; 1253 tests, 1210 pass, 0 fail, 43 skipped; 281 s |
| New and regression tests, run 2 | `npm test` | pass | exit 0; 1253 tests, 1210 pass, 0 fail, 43 skipped; 279 s |
| New and regression tests, run 3 | `npm test` | pass | exit 0; 1253 tests, 1210 pass, 0 fail, 43 skipped; 294 s |
| New and regression tests, run 4 | `npm test` | pass | exit 0; 1253 tests, 1210 pass, 0 fail, 43 skipped; 286 s |
| New and regression tests, run 5 | `npm test` | pass | exit 0; 1253 tests, 1210 pass, 0 fail, 43 skipped; 281 s |

The two reproduction rows are trials of the main session on 2027-01-01. The five test runs ran one after another.

## Output Excerpts

```
ℹ tests 1253
ℹ pass 1210
ℹ fail 0
ℹ cancelled 0
ℹ skipped 43

All version metadata matches 1.0.65.
✔ Validation passed
```

## Residual Risks

- Not checked: an interactive session.
- Not checked: macOS and Linux. CI runs the tests on Linux.
- An error of the cleanup after its start is not shown to anyone (see "What gets worse" in the assessment).

## Recommendation

Go on to the merge: the fix is verified on Windows 11. Check that CI passes on Linux first.
