# Bug Verification: A run hangs when a child of Copilot keeps its output open

- **Slug**: 305-end-run-with-open-output
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, and the full checks showed no failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | the script of the assessment, outside the repo | pass | Copilot exited at 0.1 s. The run ended at 2.1 s with exit code 0 and no error. The child holds the output for 20 s. |
| Reproduction (old code) | the same script on an export of commit `c8cdaaf`, in a temporary folder | bug seen | The run ended at 20.1 s, when the child ended, with the error `Copilot did not finish within 6 seconds.` |
| New / updated tests | `node --test tests/prompt-mode.test.mjs` | pass | 28 tests: 27 pass, 0 fail, 1 skipped. The seven new tests passed. |
| New / updated tests | `node --test tests/runtime-task.test.mjs` | pass | 25 tests: 25 pass, 0 fail. The new test passed. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 831 tests: 788 pass, 0 fail, 43 skipped. The test files ran in parallel, not one by one. Files with a time limit ran first, at most 5 runs at the same time. Then the rest ran, at most 10 at the same time. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.52. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| Whitespace check | `git diff --check` | pass | Exit 0. |

## Output Excerpts

Reproduction, new code (exit 0):

    copilot exited at 0.1 s
    run ended at 2.1 s | exit 0 | error undefined | protocolError undefined

Reproduction, old code (exit 0):

    copilot exited at 0.1 s
    run ended at 20.1 s | exit 0 | error undefined | protocolError Copilot did not finish within 6 seconds.

Full run (42 test runs):

    tests: 831
    pass: 788
    fail: 0
    cancelled: 0
    skipped: 43
    result: PASS

## Residual Risks

- The checks ran on Windows only. macOS and Linux were not checked here.
- No run with the real Copilot CLI. The reproduction and the tests use a stand-in.
- The reproduction uses a good result with a short grace time and a time limit. The other cases are covered by the tests only.
- The new tests were not run on the old code here. `fix.md` says that all eight failed there.
- 43 tests were skipped.
- The other process can still run after the run ended.

## Recommendation

Close the bug. The reproduction and the checks passed.
