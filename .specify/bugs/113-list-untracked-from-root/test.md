# Bug Verification: A review from a subfolder misses new files elsewhere in the repo

- **Slug**: 113-list-untracked-from-root
- **Tested**: 2026-12-25
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, and the full checks showed no failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the case of the assessment | pass | With one new file `lib/new.js`, the root and `pkg` both pick "working tree diff". With no change, `pkg` picks the branch. |
| New / updated tests | `tests/git.test.mjs`, `tests/runtime-review.test.mjs`, `tests/runtime-hooks.test.mjs` | pass | 65, 16 and 30 tests. 1 skipped in `tests/git.test.mjs`, 0 fail. The three new tests passed. Results are from the full run. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 748 tests: 705 pass, 0 fail, 43 skipped. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.42. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Reproduction (exit 0):

    clean from pkg: branch diff against main
    new file, from root: working tree diff
    new file, from pkg: working tree diff

Full run (42 test runs):

    tests: 748
    pass: 705
    fail: 0
    cancelled: 0
    skipped: 43
    result: PASS

## Residual Risks

- The checks ran on Windows only. Not checked: macOS and Linux.
- The reproduction was not run again on the old code. `fix.md` records that result.
- The reproduction covers the choice of the review target. The prompt text, `untracked.md` and the stop gate are covered by the tests only.
- No live review with Copilot was run.
- 43 tests were skipped.

## Recommendation

Close the bug. The reproduction and the checks passed.
