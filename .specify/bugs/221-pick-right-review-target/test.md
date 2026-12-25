# Bug Verification: A review picks a working tree that has nothing to review

- **Slug**: 221-pick-right-review-target
- **Tested**: 2026-12-25
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce, and the fix held. A second full run passed with exit 0 and no failed tests. The first full run
had two failed tests. Both are `SessionEnd` tests with time limits. Both passed when they ran again on their own, and the
second full run had no failures.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the two cases of the assessment | pass | `auto` picks the branch, and the context holds `b.txt`. With a damaged index, the branch reviews still choose the branch. |
| New / updated tests | `node --test tests/git.test.mjs` | pass | 70 tests: 69 pass, 0 fail, 1 skipped (not for Windows). |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | fail | 753 tests: 708 pass, 2 fail, 43 skipped. Files with a time limit ran first, at most 5 runs at the same time. Then the rest ran, at most 10 at the same time. |
| The two failed tests again | `node --test --test-name-pattern="SessionEnd (stops three\|keeps a job)" tests/runtime-hooks.test.mjs` | pass | 2 tests: 2 pass. |
| Regression suite, second full run | the same commands as the first full run | pass | 753 tests: 710 pass, 0 fail, 43 skipped. 42 of 42 test runs ended. Exit 0. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.43. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Reproduction (exit 0; the git error lines are shortened):

    auto: branch diff against main | holds b.txt: true
    --base main -> branch diff against main
    --scope branch -> branch diff against main
    auto -> error: ... index file smaller than expected
    --scope working-tree -> working tree diff
    --scope working-tree -> error: ... index file smaller than expected

The last line is from the read of the context.

First full run (42 test runs):

    tests: 753
    pass: 708
    fail: 2
    cancelled: 0
    skipped: 43
    result: FAIL

The two failed tests:

    SessionEnd stops three running jobs within 5 s, ...: AssertionError: 5117 ms
    SessionEnd keeps a job whose stop fails, ...: Condition not met within 10000 ms

Second full run (exit 0):

    test runs: 42, ended: 42
    tests: 753
    pass: 710
    fail: 0
    cancelled: 0
    skipped: 43
    all in 215s, result: PASS

## Residual Risks

- The two failures of the first full run look like a slow computer under load. This is not proven. The first test took
  4982 ms for the whole test when it ran again on its own, so its 5 s limit has little room. It can fail again on a slow
  computer.
- The two tests were not run on the code without the fix.
- The checks ran on Windows only. Not checked: macOS and Linux.
- The link case of the assessment is covered by the tests only.
- No live review was run.
- 43 tests were skipped.

## Recommendation

The reproduction passed, and the second full run was clean. The bug can be closed. CI can check the other systems.
