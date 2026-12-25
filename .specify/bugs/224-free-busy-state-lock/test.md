# Bug Verification: A state lock that another program holds for a moment stays behind

- **Slug**: 224-free-busy-state-lock
- **Tested**: 2026-12-25
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, and the full checks showed no failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the cases of the assessment | pass | Each update is saved with no error. A lock stays only while its delete stays busy, and the next update frees it. |
| New / updated tests | `tests/state.test.mjs` | pass | From the full run below: 56 pass, 0 fail, 3 skipped (not for Windows). |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 731 tests: 688 pass, 0 fail, 43 skipped. Files with a time limit ran first, at most 5 runs at the same time. Then the rest ran, at most 10 at the same time. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.39. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Reproduction:

```
release, delete busy once: ok, 17 ms; lock left: false; saved jobs: 1
  next update: ok, 14 ms; lock left: false; saved jobs: 2
release, read busy once: ok, 15 ms; lock left: false; saved jobs: 3
  next update: ok, 5 ms; lock left: false; saved jobs: 4
release, delete busy for long: ok, 259 ms; lock left: true; saved jobs: 5
  next update: ok, 4 ms; lock left: false; saved jobs: 6
dead lock, delete busy once: ok, 76 ms; lock left: false; saved jobs: 7
```

Full run (42 test runs):

```
tests: 731
pass: 688
fail: 0
cancelled: 0
skipped: 43
result: PASS
```

## Residual Risks

- The checks ran on Windows only. macOS and Linux were not tested.
- 43 tests were skipped.
- The reproduction makes the file calls fail inside the script. A real virus scanner was not tried.
- A lock that stays busy and gets no further update from the same process still makes other processes wait until that
  process ends.

## Recommendation

Close the bug. The reproduction and the checks passed.
