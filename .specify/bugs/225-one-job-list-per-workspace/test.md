# Bug Verification: A folder that is opened by another name gets a second job list

- **Slug**: 225-one-job-list-per-workspace
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, with the change of code review round 1, and the full checks showed no failed test.
The checks ran on the branch after it was moved to a newer main.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the cases of the assessment | pass | A folder and a junction to it have the same state folder. The folder with a name of 250 characters saves its job. |
| Case of code review round 1 | a second script, see below | pass | The job is listed and the review gate is on. |
| New / updated tests | `tests/state.test.mjs`, in the full run | pass | 74 pass, 0 fail, 3 skipped. All seventeen new tests passed. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 786 tests: 743 pass, 0 fail, 43 skipped. The test files ran in parallel, not one by one. Files with a time limit ran first, at most 5 runs at the same time. Then the rest ran, at most 10 at the same time. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.40. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Reproduction:

    real -> real-30d93a5f2a8aa8ca saved
    alias -> real-30d93a5f2a8aa8ca saved
    long -> 81 characters saved

Case of code review round 1. The session end hook of version 1.0.39 runs in the real folder and ran no job. It makes a
state folder of the real name with only a closed session. The folder of a link name holds a job and has the review gate on.
The fixed code then reads this:

    hook exit 0 real-name folder made: true
    used: alias-784f4fc0a9c4a4f9 jobs: job-old gate: true

Full run (42 test runs):

    tests: 786
    pass: 743
    fail: 0
    cancelled: 0
    skipped: 43
    result: PASS

## Residual Risks

- The checks ran on Windows only. macOS and Linux were not tested.
- A real short Windows name (`C:\PROGRA~1`) was tried by the main session. It gives the same state folder as its long name.
  This check did not repeat it.
- 43 tests were skipped.
- A folder that already has two job lists shows only one of them. The other stays on disk.

## Recommendation

Close the bug. The reproduction and the checks passed.
