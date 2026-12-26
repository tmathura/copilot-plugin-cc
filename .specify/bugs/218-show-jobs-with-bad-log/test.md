# Bug Verification: One job log that cannot be read hides every job

- **Slug**: 218-show-jobs-with-bad-log
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, and the full checks showed no failed test. The branch was moved to a newer
`main`, so all checks ran again on the committed branch.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with three jobs, where the log of one is a folder | pass | `status` and `status bad` end with exit code 0. `status` lists all three jobs. |
| New / updated tests | `tests/runtime-jobs.test.mjs` | pass | 29 tests: 29 pass, 0 fail, 0 skipped. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 832 tests: 788 pass, 0 fail, 44 skipped. The test files ran in parallel, not one by one. The SessionEnd test file ran first, in parts, at most 3 runs at the same time. Then the other files with a time limit ran, at most 5 at the same time. Then the rest ran, at most 10 at the same time. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.49. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| Whitespace check | `git diff --check`, also from `main` to the branch | pass | Exit 0. |

## Output Excerpts

Reproduction (exit 0):

    status     -> exit 0: jobs "bad" and "good" are active, job "gone" is the latest finished
    status bad -> exit 0: the job is shown with its log path and no progress block
    good       -> still shows "Running command: git log"

Full run (42 test runs):

    tests: 832
    pass: 788
    fail: 0
    cancelled: 0
    skipped: 44
    result: PASS

## Residual Risks

- The checks ran on Windows only. macOS and Linux were not checked here.
- The reproduction did not use `--json`. The new test covers it.
- The reproduction uses a folder as the log. A log without read permission was not tried.
- 44 tests were skipped.
- Another test run was still using the computer when the checks started. No test failed.
- The user is not told that the log cannot be read. The status still shows its path.

## Recommendation

Close the bug. The reproduction and the checks passed.
