# Bug Verification: The answer of a finished run is dropped when its Copilot cannot be stopped

- **Slug**: 120-keep-finished-answer
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The two cases of the early review work as `fix.md` says. All tests of the full run passed, and a run before it had one failure on the time limit (the test "SessionEnd stops three running jobs within 5 s", 7488 ms), whose file passed when run on its own.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the case of the assessment | pass | The run returns "Fake Copilot answer.". The job is `failed` and keeps the Copilot pid. |
| Reproduction (old code) | the same script on the code before the fix (`1238ac9`) | pass | The run rejects, so the script shows the bug. |
| Early review: failed result | the same script, with a result that has exit code 1 | pass | The run throws the stop error. The first commit of the fix (`c741c54`) returned the text. |
| Early review: last save fails | the same script, with a background task | pass | The error and the status summary name the process. The first commit of the fix named only the save error. |
| Background task | the same script, with `status` and `result` of the job | pass | The status summary names the process. The result shows the answer and the stop error. |
| New / updated tests | `tests/runtime-jobs.test.mjs`, `tests/runtime-review-safety.test.mjs`, `tests/tracked-jobs.test.mjs` | pass | 88 tests: 87 pass, 0 fail, 1 skipped. Results from the full run. |
| Related tests | `tests/copilot.test.mjs` | pass | 34 tests: 34 pass, 0 fail. Results from the full run. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 821 tests: 777 pass, 0 fail, 44 skipped. The test files ran in parallel, not one by one: files with a time limit first, at most 5 runs at the same time, then the rest, at most 10. |
| Failed file on its own | `node --test tests/runtime-hooks.test.mjs` | pass | 41 tests: 41 pass, 0 fail. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.46. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Reproduction script (exit 0). Process numbers and job ids are left out. Only the main lines are shown.

    == code before the fix (1238ac9)
    reproduction rejected: Copilot (process N) could not be stopped: the stop failed
      job: failed | keeps the Copilot pid: true
    == first commit of the fix (c741c54)
    failed result returned: {"status":1,"answer":"Fake Copilot answer.","error":"Copilot (process N) could not be stopped: the stop failed"}
    last save fails: job: failed | keeps the Copilot pid: true
      error: "The background worker stopped: its final status could not be saved; the job log has its output"
    == present code
    reproduction returned: {"status":1,"answer":"Fake Copilot answer.","error":"Copilot (process N) could not be stopped: the stop failed"}
      job: failed | keeps the Copilot pid: true
    failed result rejected: Copilot (process N) could not be stopped: the stop failed
      job: failed | keeps the Copilot pid: true
    background task: job: failed | keeps the Copilot pid: true
      status: Summary: Copilot (process N) could not be stopped: the stop failed
      result: "Fake Copilot answer.", then "The Copilot run failed: Copilot (process N) could not be stopped: the stop failed"
    last save fails: job: failed | keeps the Copilot pid: true
      error: "The background worker stopped: Copilot (process N) could not be stopped: the stop failed\nAlso, its final status could not be saved; the job log has its output"
      status: Summary: Copilot (process N) could not be stopped: the stop failed

Full run (42 test runs):

    tests: 821
    pass: 777
    fail: 0
    cancelled: 0
    skipped: 44
    result: PASS

## Residual Risks

- One test can fail on its time limit when the computer is busy. It passed when its file ran on its own.
- The checks ran on Windows only. Not checked: macOS and Linux.
- The stop failure is simulated, and Copilot is a fake. No run used the real Copilot CLI.
- The script covers the task run only. `/copilot:cancel` and the reviews are covered by the tests only.
- 44 tests were skipped.
- The new tests were not run on the old code or on the first commit of the fix.

## Recommendation

Close the bug. The reproduction and the checks passed.
