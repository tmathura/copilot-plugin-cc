# Bug Verification: a stop can end another program that got the pid of an ended job

- **Slug**: 114-check-stored-pid-belongs
- **Tested**: 2026-12-24
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. Cancel and SessionEnd leave another program on a job's pid alive. No
regressions were found on Windows 11.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | `node --test --test-reporter=tap --test-name-pattern "now has a job's pid" tests/runtime-jobs.test.mjs tests/runtime-hooks.test.mjs` | pass | Real processes. The other program stayed alive. |
| New / updated tests | `npm run test:short` | pass | The fix's tests are part of this run. |
| Regression suite | `npm run test:short` | pass | All test files. Exit 0. |
| Lint / type-check | `npm run build` | pass | Exit 0. |
| Versions | `npm run check-version` | pass | All match 1.0.29. |
| Plugin | `claude plugin validate .` | pass | Validation passed. |
| Load check | Test "SessionEnd stops three running jobs" in loops under load, each `taskkill` of the hook logged (run by the main session) | pass | See below. |
| Real Copilot CLI | Cancel of a running background read-only task (run by the main session) | pass | See below. |

## Output Excerpts

Reproduction:

```
ok 1 - SessionEnd does not stop a program that now has a job's pid; it removes that job, and notes the pid in one that stays
ok 2 - a cancel does not stop a program that now has a job's pid, and says so
# pass 2
# fail 0
```

Version check: `All version metadata matches 1.0.29.`

Load check, run by the main session on Windows 11: five loops at once for 150 s. All 232 runs in that
window passed. With a first run of 20 s, that is 267 hook runs. In none of them did the hook start a
`taskkill` for the pid of the companion that was killed before. The old code does that in every run.

Real Copilot CLI, run by the main session on Windows 11: the cancel took 0.8 s and exited with 0. Both
processes were gone (ESRCH).

## Residual Risks

- The load check did not meet a real reuse. No dead pid was in use again at the start of a hook. The
  tests make that case on purpose.
- macOS was not checked. Its CI job is paused (#244).
- The Linux-only test and the real `ps` lookup did not run here. CI runs them first.
- The PowerShell lookup of the issue was run by the tests with real processes, not by hand.

## Recommendation

The fix is verified on Windows 11. Go on to the PR and let CI run the Linux tests before the merge. Do
the release run after the merge.
