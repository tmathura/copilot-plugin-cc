# Bug Verification: A cancel stops nothing when the job file cannot be written

- **Slug**: 283-stop-job-on-file-error
- **Tested**: 2026-12-25
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug no longer reproduces. A cancel sends the stop and saves `cancelled` when the job file cannot be written. All checks passed.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script that calls `cancelJob` while the job file write fails | pass | exit 0, one stop sent |
| New / updated tests | part of the full run of all test files | pass | the four new tests are in `tests/runtime-jobs.test.mjs` |
| Regression suite | every test file, after `npm ci --include=dev` | pass | 708 tests, 665 pass, 0 fail, 43 skipped |
| Type check | `npm run build` | pass | exit 0 |
| Version check | `npm run check-version` | pass | all versions match 1.0.36 |
| Plugin check | `claude plugin validate .` | pass | exit 0 |

The test files ran in 42 parallel runs, with the slow files split into parts. `npm test` itself was not run.

## Output Excerpts

Reproduction after the fix:

```
cancel ended
stops sent: 1 status: cancelled
```

Before the fix it printed `cancel failed: disk full` and `stops sent: 0 status: running`. That output was not run again in this check.

Test run:

```
tests: 708
pass: 665
fail: 0
cancelled: 0
skipped: 43
```

## Residual Risks

- A really full disk was not checked. The tests and the script make the file rename fail.
- macOS was not checked. The checks ran on Windows.
- The 43 skipped tests did not run here.

## Recommendation

Close the bug. It is verified, apart from the limits above.
