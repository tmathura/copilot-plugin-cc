# Bug Verification: A folder that is opened by another name gets a second job list

- **Slug**: 225-one-job-list-per-workspace
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, with the change of code review round 2. The full checks ran twice. In the first
run one test failed on its time limit: 5233 ms, limit 5000 ms. Its file passed on its own. The second run had no failed
test. With the test on its own, the SessionEnd hook took about the same time on the branch and on main.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the cases of the assessment | pass | A folder and a junction to it have the same state folder. The folder with a name of 250 characters saves its job. |
| Case of code review round 1 | a second script, see below | pass | The job is listed and the review gate is on. |
| New / updated tests | `tests/state.test.mjs`, in the first full run | pass | 81 pass, 0 fail, 3 skipped. This includes all twenty-four new tests. |
| Regression suite, run 1 | `npm ci --include=dev`, then every test file with `node --test` | fail | 793 tests: 749 pass, 1 fail, 43 skipped. |
| File with the failed test, on its own | `node --test tests/runtime-hooks.test.mjs` | pass | 38 pass, 0 fail, 0 skipped. |
| Regression suite, run 2 | the same as run 1 | pass | 793 tests: 750 pass, 0 fail, 43 skipped. |
| SessionEnd test, branch and main | the one test, five times on each side, in turns | pass | 10 of 10 passed. See below. |
| Time of the SessionEnd hook | a timed copy of that test, five times on each side, in turns | pass | Branch 2118 to 2137 ms. Main 2111 to 2168 ms. |
| Type check | `npm run build` | pass | Exit 0 in both runs. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.40. |
| Plugin check | `claude plugin validate .` | pass | Validation passed in both runs. |

In both full runs the test files ran in parallel, not one by one. Files with a time limit ran first, at most 5 runs at the
same time. Then the rest ran, at most 10 at the same time.

## Output Excerpts

Reproduction:

    real -> real-69ad499c1965754a saved
    alias -> real-69ad499c1965754a saved
    long -> 81 characters saved

Case of code review round 1. The session end hook of version 1.0.39 runs in the real folder and ran no job. It makes a
state folder of the real name with only a closed session. The folder of a link name holds a job and has the review gate on.
The fixed code then reads this:

    hook exit 0 real-name folder made: true
    used: alias-1e9d1275f1b20d67 jobs: job-old gate: true

Full runs, 42 test runs each:

| Run | tests | pass | fail | cancelled | skipped | time   | result |
|-----|-------|------|------|-----------|---------|--------|--------|
| 1   | 793   | 749  | 1    | 0         | 43      | 300 s  | FAIL   |
| 2   | 793   | 750  | 0    | 0         | 43      | 149 s  | PASS   |

The failed test of run 1. The test ran for 13724 ms in all. The value with the limit of 5000 ms was 5233 ms:

    ✖ SessionEnd stops three running jobs within 5 s, also a Copilot whose companion is dead, and removes only those jobs
      AssertionError [ERR_ASSERTION]: 5233 ms

The one test on its own, on the branch (version 1.0.40) and on main (version 1.0.39). The test file is the same on both.
These times are for the whole test, with its setup:

| Turn | Branch  | Main    |
|------|---------|---------|
| 1    | 6093 ms | 5967 ms |
| 2    | 5927 ms | 6053 ms |
| 3    | 6078 ms | 6095 ms |
| 4    | 5847 ms | 5873 ms |
| 5    | 5992 ms | 5946 ms |

The value that the test compares with 5000 ms. A copy of the test outside the repo printed it. The copy also noted when the
hook ended. In all ten runs that was the same number:

| Turn | Branch  | Main    |
|------|---------|---------|
| 1    | 2137 ms | 2133 ms |
| 2    | 2126 ms | 2168 ms |
| 3    | 2123 ms | 2131 ms |
| 4    | 2130 ms | 2159 ms |
| 5    | 2118 ms | 2111 ms |

## Residual Risks

- The checks ran on Windows only. macOS and Linux were not tested.
- A real short Windows name (`C:\PROGRA~1`) was tried by the main session. It gives the same state folder as its long name.
  This check did not repeat it.
- The cause of the 5233 ms in run 1 was not found. The load of the computer was not measured. The branch and main were not
  compared during a full run.
- The script of `fix.md` for a state file that cannot be read was not repeated. The tests cover that error.
- 43 tests were skipped.
- A folder that already has two job lists shows only one of them. The other stays on disk.

## Recommendation

Close the bug. The reproduction passed. The one failure was a time limit. It did not happen in the second full run.
