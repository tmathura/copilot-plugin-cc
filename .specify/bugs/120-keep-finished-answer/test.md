# Bug Verification: The answer of a finished run is dropped when its Copilot cannot be stopped

- **Slug**: 120-keep-finished-answer
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The two cases of the early review work as `fix.md` says, and the full checks showed no failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the case of the assessment | pass | The run returns "Fake Copilot answer.". The job is `failed` and keeps the Copilot pid. |
| Reproduction (old code) | the same script on the code of `HEAD~1` | pass | The run rejects, so the script shows the bug. |
| Early review: failed result | the same script, with a result that has exit code 1 | pass | The run throws the stop error. The first version of the fix (`HEAD`) returned the text. |
| Early review: last save fails | the same script, with a background task | pass | The error and the status summary name the process. The first version of the fix named only the save error. |
| New / updated tests | `tests/runtime-jobs.test.mjs`, `tests/runtime-review-safety.test.mjs`, `tests/tracked-jobs.test.mjs` | pass | 88 tests: 87 pass, 0 fail, 1 skipped. Results from the full run. |
| Related tests | `tests/copilot.test.mjs` | pass | 34 tests: 34 pass, 0 fail. Results from the full run. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 814 tests: 771 pass, 0 fail, 43 skipped. The test files ran in parallel, not one by one: files with a time limit first, at most 5 runs at the same time, then the rest, at most 10. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.46. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Reproduction script (exit 0). Process numbers are left out.

    == code before the fix (HEAD~1)
    reproduction rejected: Copilot (process N) could not be stopped: the stop failed
      job: failed | keeps the Copilot pid: true
    == first version of the fix (HEAD)
    failed result returned: {"status":1,"answer":"Fake Copilot answer.","error":"Copilot (process N) could not be stopped: the stop failed"}
    last save fails: job: failed | keeps the Copilot pid: true
      error: The background worker stopped: its final status could not be saved; the job log has its output
    == present code
    reproduction returned: {"status":1,"answer":"Fake Copilot answer.","error":"Copilot (process N) could not be stopped: the stop failed"}
      job: failed | keeps the Copilot pid: true
    failed result rejected: Copilot (process N) could not be stopped: the stop failed
      job: failed | keeps the Copilot pid: true
    last save fails: job: failed | keeps the Copilot pid: true
      error: The background worker stopped: Copilot (process N) could not be stopped: the stop failed\nAlso, its final status could not be saved; the job log has its output
      status: Summary: Copilot (process N) could not be stopped: the stop failed

Full run (42 test runs):

    tests: 814
    pass: 771
    fail: 0
    cancelled: 0
    skipped: 43
    result: PASS

## Residual Risks

- The checks ran on Windows only. Not checked: macOS and Linux.
- The stop failure is simulated, and Copilot is a fake. No run used the real Copilot CLI.
- The script covers the task run only. `/copilot:result`, `/copilot:cancel` and the reviews are covered by the tests only.
- 43 tests were skipped.
- The new tests were not run on the old code or on the first version of the fix.

## Recommendation

Close the bug. The reproduction and the checks passed.
