# Bug Verification: A state lock that another program holds for a moment stays behind

- **Slug**: 224-free-busy-state-lock
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held on the code after review round 1. The full checks showed no failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script outside the repo, in new temporary folders, with the cases of the assessment | pass | Each update is saved with no error. A lock stays only while its delete stays busy, and the next update frees it. |
| New / updated tests | `tests/state.test.mjs` | pass | From the full run below: 60 tests, 57 pass, 0 fail, 3 skipped. The twelve tests of the fix passed, also the one from review round 1. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 769 tests: 726 pass, 0 fail, 43 skipped. The test files ran in parallel, not one by one. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.39. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

The test files ran in parallel. Files with a time limit ran first, at most 5 runs at the same time. Then the rest ran, at most 10 at the same time. Four slow files ran in four parts each. The build, version and plugin checks ran while the tests ran.

## Output Excerpts

Reproduction (exit 0):

```
release, delete busy once: ok, 22 ms; lock left: false; saved jobs: 1
  next update: ok, 11 ms; lock left: false; saved jobs: 2
release, read busy once: ok, 18 ms; lock left: false; saved jobs: 3
  next update: ok, 3 ms; lock left: false; saved jobs: 4
release, delete busy for long: ok, 259 ms; lock left: true; saved jobs: 5
  next update: ok, 3 ms; lock left: false; saved jobs: 6
dead lock, delete busy once: ok, 67 ms; lock left: false; saved jobs: 7
```

Full run (42 test runs):

```
tests: 769
pass: 726
fail: 0
cancelled: 0
skipped: 43
result: PASS
```

## Residual Risks

- The checks ran on Windows only. macOS and Linux were not tested.
- 43 tests were skipped.
- The reproduction makes the file calls fail inside the script. A real virus scanner was not tried.
- The case from review round 1 (the release of the reclaim lock uses up the lock time) is not in the reproduction script. Only its test covers it.
- The new test of review round 1 was not run again on the code of the first fix, to see it fail there.
- A lock that stays busy and gets no further update from the same process still makes other processes wait until that process ends.

## Recommendation

Close the bug. The reproduction and the checks passed.
