# Bug Verification: A --cwd folder that does not exist gives a wrong answer

- **Slug**: 327-check-working-folder
- **Tested**: 2026-12-27
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, and the full checks showed no failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the case of the assessment | pass | `review`, `setup`, `status` and `task` with `--cwd no-such-folder` each give exit 1 and the error that names the folder. No Copilot, nothing saved. |
| New / updated tests | `tests/runtime-cwd.test.mjs`, as part of the full run | pass | 27 tests: 27 pass, 0 fail. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 956 tests: 912 pass, 0 fail, 44 skipped. The test files ran in parallel, not one by one. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.63. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Reproduction (exit 0, the temporary folder is shown as `<tmp>`):

    review | exit 1 | stdout bytes 0 | The --cwd folder does not exist or is not a folder: <tmp>\repo\no-such-folder
    setup | exit 1 | stdout bytes 0 | The --cwd folder does not exist or is not a folder: <tmp>\repo\no-such-folder
    status | exit 1 | stdout bytes 0 | The --cwd folder does not exist or is not a folder: <tmp>\repo\no-such-folder
    task | exit 1 | stdout bytes 0 | The --cwd folder does not exist or is not a folder: <tmp>\repo\no-such-folder
    copilot version calls: 0
    copilot run record exists: false
    entries in plugin data: 0

Full run (43 test runs):

    tests: 956
    pass: 912
    fail: 0
    cancelled: 0
    skipped: 44
    result: PASS

## Residual Risks

- The checks ran on Windows only. macOS and Linux were not checked here.
- The reproduction used a fake Copilot, not the real one.
- The deleted folder cases and the background worker are covered by the tests only.
- 44 tests were skipped.
- The jobs of a deleted folder are found only by its real path (see `fix.md`).

## Recommendation

Close the bug. The reproduction and the checks passed.
