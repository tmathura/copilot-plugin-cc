# Bug Verification: A patch folder that cannot be removed replaces the review

- **Slug**: 268-keep-review-result
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held on the committed branch, after the move to a newer main. The full checks showed no failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the two runs of the assessment | pass | With `fs.rmSync` failing with `EBUSY`, run 1 gives the review and run 2 gives its first error with `copilotStillRunning`. Each reports the folder once. |
| New / updated tests | `tests/runtime-review-safety.test.mjs`, `tests/runtime-hooks.test.mjs` | pass | Run as part of the full run. The eight new tests passed. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 810 tests: 766 pass, 0 fail, 44 skipped. The test files run in parallel, not one by one. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.44. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Reproduction (exit 0):

    inputMode: self-collect
    run 1 (review) -> result: THE REVIEW
      reports: 1 | folder stays: true
      names folder: true
    run 2 (still running) -> error: Copilot still runs | copilotStillRunning: true
      reports: 1 | folder stays: true
      names folder: true

Full run (42 test runs):

    tests: 810
    pass: 766
    fail: 0
    cancelled: 0
    skipped: 44
    result: PASS

## Residual Risks

- The checks ran on Windows only. Not checked: macOS and Linux.
- The reproduction makes `fs.rmSync` fail. It did not use a folder that another program really holds open.
- The reproduction calls `withReviewPatches` only. The signal handler and the review gate are covered by the tests only.
- No live review with a real Copilot was run.
- 44 tests were skipped.
- A folder that stays still holds the whole diff until a later removal works (#226).

## Recommendation

Close the bug. The reproduction and the checks passed.
