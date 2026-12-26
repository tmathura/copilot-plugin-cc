# Bug Verification: A worker claims a queued job whose session has closed

- **Slug**: 118-leave-closed-job-queued
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held on the newer main, and the full checks showed no failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script that closes the session after the job is made and before its worker starts | pass | The worker ends with exit code 0, the job stays `queued`, Copilot does not run, and a cancel works. |
| Reproduction (before the fix) | the same script on a copy of the commit before the fix | pass (bug shows) | Copilot ran once and the job ended as `completed`. The cancel then ended with exit code 1. |
| New / updated tests | `node --test tests/runtime-jobs.test.mjs` | pass | 28 tests: 28 pass, 0 fail. The three new tests are in them. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 831 tests: 787 pass, 0 fail, 44 skipped. The test files ran in parallel, not one by one. The SessionEnd test file ran first, in parts, at most 3 runs at the same time. Then the other files with a time limit ran, at most 5 at the same time. Then the rest ran, at most 10 at the same time. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.48. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| Whitespace check | `git diff --check HEAD~1 HEAD` | pass | Exit 0. |

## Output Excerpts

Reproduction with the fix (exit 0):

    worker exit 0 | job queued | copilot runs 0
    Not started: Claude session s1 has ended. Start a new Copilot job from the current session.
    cancel exit 0 | job cancelled | copilot runs 0

The same script without the fix:

    worker exit 0 | job completed | copilot runs 1
    cancel exit 1 | job completed | copilot runs 1

Full run (42 test runs):

    tests: 831
    pass: 787
    fail: 0
    cancelled: 0
    skipped: 44
    result: PASS

## Residual Risks

- The checks ran on Windows only. Not checked: macOS and Linux.
- `npm test` was not run as one command. The test files ran as separate commands, in parallel. The slow files ran in parts.
- The reproduction uses a fake Copilot CLI and writes the closed session into the state itself. No real Claude session was closed.
- The log that cannot be written and the resumed session are covered by the tests only.
- 44 tests were skipped.
- When the SessionEnd hook did not run, no close is saved, and the worker still starts the job. The assessment names this limit.

## Recommendation

Close the bug. The reproduction and the checks passed.
