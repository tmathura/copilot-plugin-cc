# Bug Verification: A locked file of a removed job stays for good

- **Slug**: 226-delete-locked-files-later
- **Tested**: 2026-12-27
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. With the code of main, the job file stays after a later update. With the fixed code, a later
update deletes it. The full checks ran and no test failed.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script: the delete of a job file fails once, the job is removed, then one more update | pass | The file is there after the removal. It is gone after the later update. |
| Reproduction on the code of main | the same script on `git archive origin/main plugins package.json` | bug seen | The file is still there after the later update. |
| New / updated tests | `tests/state.test.mjs`, in the full run | pass | 94 pass, 0 fail, 4 skipped. The thirteen tests that `fix.md` names all passed. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 911 tests: 867 pass, 0 fail, 44 skipped. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.59. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| Whitespace check | `git diff --check` | pass | Exit 0. It covers the changes that are not committed yet. |

The test files ran in parallel, not one by one. The SessionEnd test file ran first, in parts, at most 3 at once. Then the
other files with a time limit ran, at most 5 at once. Then the rest ran, at most 10 at once.

## Output Excerpts

Reproduction, fixed code:

    after the removal, file there: true
    after a later update, file there: false

Reproduction, code of main:

    after the removal, file there: true
    after a later update, file there: true

Full run, 42 test runs:

    tests: 911, pass: 867, fail: 0, cancelled: 0, skipped: 44

## Residual Risks

- The checks ran on Windows only. macOS and Linux were not tested here.
- The reproduction makes the delete fail by a replaced `fs.unlinkSync`. No other program held a real lock on the file.
- The reproduction covers a job file. A log and a patch folder are covered by the tests only.
- Files stay when an older version already removed their job. They also stay when an older version saves the job list
  after a failed delete.
- 44 tests were skipped.

## Recommendation

Close the bug. The reproduction passed and no test failed.
