# Bug Verification: A folder that is opened by another name gets a second job list

- **Slug**: 225-one-job-list-per-workspace
- **Tested**: 2026-12-25
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, and the full checks showed no failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the cases of the assessment | pass | A folder and a junction to it have the same state folder. The folder with a name of 250 characters saves its job. |
| New / updated tests | `tests/state.test.mjs` | pass | 65 pass, 0 fail, 3 skipped (not for Windows). |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 740 tests: 697 pass, 0 fail, 43 skipped. Files with a time limit ran first, at most 5 runs at the same time. Then the rest ran, at most 10 at the same time. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.40. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Reproduction:

    real -> real-23057d1d648d696f saved
    alias -> real-23057d1d648d696f saved
    long -> 81 characters saved

Full run (42 test runs):

    tests: 740
    pass: 697
    fail: 0
    cancelled: 0
    skipped: 43
    result: PASS

## Residual Risks

- The checks ran on Windows only. macOS and Linux were not tested.
- A short Windows name of a folder was not tested.
- 43 tests were skipped.
- A folder that already has two job lists shows only the one of its real name. The other stays on disk.

## Recommendation

Close the bug. The reproduction and the checks passed.
