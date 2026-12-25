# Bug Verification: A healthy run fails when its job log cannot be written

- **Slug**: 217-keep-run-going-on-log-error
- **Tested**: 2026-12-25
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, and the checks showed no failed test. These checks ran after the texts
were corrected in review round 1. They ran on the branch with the latest main merged in, with at most 10 test
runs at the same time.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the steps of the assessment | pass | All three events say "reported". "events passed on: 3". The log error (`EISDIR`) is shown once. |
| New / updated tests | `tests/tracked-jobs.test.mjs` | pass | From the full run below: 31 pass, 0 fail. The six new tests are among them. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 704 tests: 661 pass, 0 fail, 43 skipped. Files with a time limit ran first, at most 5 runs at the same time. Then the rest ran, at most 10 at the same time. The five slow files ran in four parts each. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.35. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Reproduction:

```
[copilot] Starting.
[copilot] Could not write the job log, so it is incomplete: EISDIR: illegal operation on a directory, write
reported
[copilot] Block
reported
[copilot] Ending.
reported
events passed on: 3
```

Full run (42 test runs; the five slow files ran in four parts each):

```
tests: 704
pass: 661
fail: 0
cancelled: 0
skipped: 43
result: PASS
```

## Residual Risks

- An earlier run of all test files, with 37 test runs at the same time, had one failure. It was the test "after
  SessionEnd, a companion from before the close cannot create, claim or start a job, while a new one can". Its wait of
  10 seconds ended.
- Later, three full runs before the recorded one failed only on time limits, while many tests ran at the same time. In
  two of them another test suite also ran on the computer. The failures were in three tests:
  - "a version check that does not answer is stopped at its time limit, with the child that holds its pipes"
  - "SessionEnd ends within its 5 s timeout and changes nothing while a live process holds the state lock"
  - "after SessionEnd, a companion from before the close cannot create, claim or start a job, while a new one can"
- Alone, each of the three passed 3 of 3 times. All three pass in the recorded run. They can still fail on a busy
  computer.
- The checks ran on Windows only.
- 43 tests were skipped.
- The reproduction uses a folder as the log file. A full disk or a file held by another program was not tried.

## Recommendation

Close the bug. The reproduction and the checks passed.
