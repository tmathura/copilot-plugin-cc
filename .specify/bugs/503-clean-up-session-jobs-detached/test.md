# Bug Verification: The end of a session can leave Copilot running

- **Slug**: 503-clean-up-session-jobs-detached
- **Tested**: 2027-01-01
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: partial

## Summary

All automated checks pass on the present code: commit 63130ab3 and the changes of code review round 1. The real session end was not repeated on
this code, so the result is `partial`. No check failed.

## Checks Performed

All commands ran on Windows 11, one after another.

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | real `claude -p` session end | not-run | Not run on the present code. See "Earlier trial" below. |
| Reproduction (automated) | the slow stop test, in `npm test` | pass | The hook returns within 1.5 s. The job is then stopped and removed. |
| New / updated tests | `npm test` (`tests/runtime-hooks.test.mjs`, `tests/process.test.mjs`) | pass | Includes the deleted folder test and the `forceKillAfterMs` test. |
| Regression suite | `npm test` | pass | Run once. 0 failed, 43 skipped. |
| Short tests | `npm run test:short` | pass | exit 0 |
| Type check | `npm run build` | pass | exit 0 |
| Versions | `npm run check-version` | pass | All at 1.0.65. |
| Plugin | `claude plugin validate .` | pass | exit 0 |
| Whitespace | `git diff --check` | pass | exit 0 |
| Install | `npm ci --include=dev` | pass | exit 0 |

### Earlier trial

The main session reported these facts. They were not checked again for this report.

- Before the fix: two of two real `claude -p` session ends left processes running. Setup: the plugin of `main`, a running test job of two processes,
  Claude Code 2.1.358, Windows 11.
- With the fix of commit 63130ab3: two of two session ends returned while the processes still ran. 13 seconds later all were stopped and the job was
  removed.
- Also on commit 63130ab3: five full test runs in a row.

## Output Excerpts

`npm test`:

```text
ℹ tests 1255
ℹ pass 1212
ℹ fail 0
ℹ cancelled 0
ℹ skipped 43
ℹ duration_ms 287655.0272
```

Other checks:

```text
npm ci:         found 0 vulnerabilities
check-version:  All version metadata matches 1.0.65.
validate:       ✔ Validation passed
```

## Residual Risks

- The real session trial and the five full test runs were done on commit 63130ab3, before the changes of review round 1. They have not been repeated
  on the present code. These changes touch the hook, the cleanup and the wait before a kill.
- An interactive session was not checked.
- macOS and Linux were not checked. CI runs Linux. Some tests that need real signals are skipped on Windows. The new `forceKillAfterMs` test only
  fakes Linux.

## Recommendation

Do not call the fix verified yet. Repeat the real `claude -p` session end on the present code, and check that CI passes on Linux. If the trial is not
repeated, say why in the pull request.
