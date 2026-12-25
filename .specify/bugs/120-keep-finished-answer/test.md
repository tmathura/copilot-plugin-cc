# Bug Verification: The answer of a finished run is dropped when its Copilot cannot be stopped

- **Slug**: 120-keep-finished-answer
- **Tested**: 2026-12-25
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, and the full checks showed no failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the case of the assessment | pass | The run returns "Fake Copilot answer.". The job is `failed` and keeps the Copilot pid. |
| Reproduction (old code) | the same script on the code of `HEAD` | pass | The run rejects, so the script shows the bug. |
| New / updated tests | `tests/runtime-jobs.test.mjs`, `tests/runtime-review-safety.test.mjs`, `tests/tracked-jobs.test.mjs` | pass | 88 tests: 87 pass, 0 fail, 1 skipped. |
| Related tests | `tests/copilot.test.mjs` | pass | 34 tests: 34 pass, 0 fail. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 772 tests: 729 pass, 0 fail, 43 skipped. Files with a time limit ran first, at most 5 runs at the same time. Then the rest ran, at most 10 at the same time. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.46. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Reproduction, new code (exit 0):

    returned: {"status":1,"answer":"Fake Copilot answer.","error":"Copilot (process 27240) could not be stopped: taskkill failed","copilotStillRunning":true}
    job: failed | keeps the Copilot pid: true

Reproduction, old code (exit 0):

    rejected: Copilot (process 59200) could not be stopped: taskkill failed
    job: failed | keeps the Copilot pid: true

Full run (42 test runs):

    tests: 772
    pass: 729
    fail: 0
    cancelled: 0
    skipped: 43
    result: PASS

## Residual Risks

- The checks ran on Windows only. Not checked: macOS and Linux.
- The stop failure is simulated, and Copilot is a fake. No run used the real Copilot CLI.
- The script covers the task run only. `/copilot:result`, `/copilot:status`, `/copilot:cancel` and the reviews are covered by the tests
  only.
- 43 tests were skipped.
- It was not checked that the new tests fail on the old code, as `fix.md` says they do.

## Recommendation

Close the bug. The reproduction and the checks passed.
