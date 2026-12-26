# Bug Verification: A run hangs when a child of Copilot keeps its output open

- **Slug**: 305-end-run-with-open-output
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce, and the fix held. The last full run passed. These checks ran on the committed branch on its
newer base, with a fix from the PR review that was not committed yet.

Two earlier full runs failed. In the first, a new test had a time limit that was too short (repaired since). In the
second, a SessionEnd test that this ticket does not touch waited 10 seconds for a program that Windows had not stopped,
and that file passed on its own.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | the script of the assessment, outside the repo | pass | Copilot exited at 0.0 s. The run ended at 2.2 s with exit code 0 and no error. The child holds the output for 20 s. |
| Reproduction (old code) | the same script on an export of commit `d4a2a55`, in a temporary folder | bug seen | The run ended at 20.1 s, when the child ended, with the error `Copilot did not finish within 6 seconds.` |
| New / updated tests | `node --test tests/prompt-mode.test.mjs`, in the full run | pass | 31 tests: 30 pass, 0 fail, 1 skipped. The ten new tests passed. |
| New / updated tests | `node --test tests/runtime-task.test.mjs`, in four parts in the full run | pass | 25 tests: 25 pass, 0 fail. The new test passed. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 858 tests: 814 pass, 0 fail, 44 skipped. The test files ran in parallel, not one by one. The SessionEnd test file ran first, in parts, at most 3 at once. Then the other files with a time limit ran, at most 5 at once. Then the rest ran, at most 10 at once. |
| SessionEnd tests again | `node --test tests/runtime-hooks.test.mjs`, the whole file on its own | pass | 42 tests: 42 pass, 0 fail. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.52. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| Whitespace check | `git diff --check d4a2a55`, commits and changes not committed | pass | Exit 0. |

## Output Excerpts

Reproduction, new code (exit 0):

    copilot exited at 0.0 s
    run ended at 2.2 s | exit 0 | error undefined | protocolError undefined

Reproduction, old code (exit 0):

    copilot exited at 0.0 s
    run ended at 20.1 s | exit 0 | error undefined | protocolError Copilot did not finish within 6 seconds.

Full run (42 test runs, 237 s):

    tests: 858
    pass: 814
    fail: 0
    cancelled: 0
    skipped: 44
    result: PASS

## Residual Risks

- The checks ran on Windows only. macOS and Linux were not checked here.
- No run with the real Copilot CLI. The reproduction and the tests use a stand-in.
- The reproduction uses a good result with a short grace time and a time limit. The other cases are covered by the tests only.
- The new tests were not run on the old code here.
- 44 tests were skipped.
- The other process can still run after the run ended.

## Recommendation

Close the bug. The reproduction no longer shows it, and the last full run passed.
