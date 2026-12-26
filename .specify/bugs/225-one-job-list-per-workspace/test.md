# Bug Verification: A folder that is opened by another name gets a second job list

- **Slug**: 225-one-job-list-per-workspace
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The full checks ran on the code with the new test of PR review round 1. No test failed. One
case is a known limit: an empty folder of the real name wins over an older folder of a link name that holds jobs.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the cases of the assessment | pass | A folder and a junction to it have the same state folder. The folder with a name of 250 characters saves its job. |
| Case of code review round 1 | a second script, see below | known limit | The folder of the real name is used. No job is listed and the review gate is off. |
| New / updated tests | `tests/state.test.mjs`, in the full run | pass | 69 pass, 0 fail, 4 skipped. Of the thirteen new tests, twelve passed. The one for Linux only was skipped here. It ran and passed in the CI run of the PR on Linux. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 782 tests: 738 pass, 0 fail, 44 skipped. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.40. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

The test files ran in parallel, not one by one. Files with a time limit ran first, at most 5 runs at the same time. Then
the rest ran, at most 10 at the same time.

## Output Excerpts

Reproduction:

    real -> real-b52e354d9a7c208a saved
    alias -> real-b52e354d9a7c208a saved
    long -> 81 characters saved

Case of code review round 1. The session end hook of version 1.0.39 runs in the real folder and ran no job. It makes a
state folder of the real name with only a closed session. The folder of a link name holds a job and has the review gate on.
The fixed code then reads this:

    hook exit 0 real-name folder made: true
    used: real-65982bb72b396cb7 jobs: none gate: false

Full run, 42 test runs:

    tests: 782, pass: 738, fail: 0, cancelled: 0, skipped: 44

## Residual Risks

- Known limit: the folder of the real name wins when it exists, also when it is empty. Code review round 3 decided this
  (`fix.md`, "Deviations from Assessment"). The jobs of the other folder stay on disk but are not listed, and its review
  gate setting does not count. It concerns only a folder outside git that was opened by two names before 1.0.40.
- The checks of this report ran on Windows only. macOS was not tested. For Linux, this report relies on the CI run of the
  PR for the test of two names that differ only in letter case.
- A real short Windows name (`C:\PROGRA~1`) was tried by the main session. It gives the same state folder as its long name.
  This check did not repeat it.
- 44 tests were skipped.

## Recommendation

Close the bug. The reproduction passed and no test failed.
