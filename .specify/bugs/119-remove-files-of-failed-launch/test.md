# Bug Verification: A background launch that fails leaves its files

- **Slug**: 119-remove-files-of-failed-launch
- **Tested**: 2026-12-27
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The same script still reproduces it on the code of main. The full checks ran and no test
failed.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the steps of the assessment, in a new temporary folder | pass | The launch gives the closed session error. No job is listed and `jobs/` is empty. |
| Reproduction (code of main) | the same script on the code of main | bug shown | The same error. No job is listed, but `jobs/` holds a `.json` and a `.log` file. |
| New / updated tests | `tests/runtime-jobs.test.mjs`, in the full run | pass | 40 pass, 0 fail, 0 skipped. Both new tests passed. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 898 tests: 854 pass, 0 fail, 44 skipped. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.58. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| Whitespace check | `git diff --check HEAD` | pass | Exit 0. It covers the changes that were not committed yet. |

The test files ran in parallel, not one by one. The SessionEnd test file ran first, in parts, at most 3 at once. Then the
other files with a time limit ran, at most 5. Then the rest ran, at most 10.

## Output Excerpts

Reproduction after the fix:

    error: Claude session s has ended. Start a new Copilot job from the current session.
    listed: 0 files: []

Reproduction on the code of main:

    error: Claude session s has ended. Start a new Copilot job from the current session.
    listed: 0 files: ["task-repro.json","task-repro.log"]

Full run, 42 test runs:

    tests: 898, pass: 854, fail: 0, cancelled: 0, skipped: 44

## Residual Risks

- A process that is killed during a launch still leaves the files (`assessment.md`, "Risks & Considerations").
- A file that cannot be deleted stays. The user still sees the launch error.
- A worker that cannot start comes after the save of the job list. The files of that job stay (`fix.md`).
- A foreground job that fails can still leave its log. The issue does not ask for that case (`assessment.md`).
- The checks of this report ran on Windows only. macOS and Linux were not tested here.
- 44 tests were skipped.
- No real Copilot run was done. The fix does not change the Copilot call.

## Recommendation

Close the bug. The reproduction passed and no test failed.
