# Bug Verification: A cancel fails on a Windows that is not in English

- **Slug**: 220-accept-ended-process
- **Tested**: 2026-12-25
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce with the simulated German answer. The fix held, and the full checks showed no failed test.
No real Windows in another language was tried.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script outside the repo with the case of the assessment | pass | Simulated German answer, exit code 128: no error, `delivered` is false. The real `taskkill` of an English Windows gives the same result. |
| Reproduction (old code) | the same script on `process.mjs` of the last commit | fails, as expected | The German answer gives an error. The real `taskkill` gives no error. |
| New / updated tests | `tests/process.test.mjs`, in the full run | pass | 63 tests: 57 pass, 0 fail, 6 skipped. The new test passed. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 781 tests: 738 pass, 0 fail, 43 skipped. The test files ran in parallel, not one by one. Files with a time limit ran first, at most 5 runs at the same time. Then the rest ran, at most 10 at the same time. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.53. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| Whitespace check | `git diff --check` | pass | Exit 0. |

## Output Excerpts

Reproduction, new code (exit 0):

    German, simulated: delivered: false exit: 128 FEHLER: Der Prozess "999999" wurde nicht gefunden.
    real taskkill: delivered: false exit: 128 ERROR: The process "999999" not found.

Reproduction, old code (exit 1):

    German, simulated: ERROR: taskkill /PID 999999 /T /F: exit=128: FEHLER: Der Prozess "999999" wurde nicht gefunden.
    real taskkill: delivered: false exit: 128 ERROR: The process "999999" not found.

Full run (42 test runs):

    tests: 781
    pass: 738
    fail: 0
    cancelled: 0
    skipped: 43
    result: PASS

## Residual Risks

- A real Windows in another language was not tried. The German text is made up from the known form of the answer.
- A system that writes the pid with other digits or with a separator still gets an error, as before.
- The checks ran on Windows only. Not checked: macOS and Linux.
- The reproduction covers an ended process. The cases that must still give an error are covered by the tests only.
- A cancel of a real job was not run from start to end.
- 43 tests were skipped.

## Recommendation

Close the bug. The reproduction and the checks passed. A user with a Windows in another language can confirm the real text.
