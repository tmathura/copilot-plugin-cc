# Bug Verification: A tag with the name of the default branch gives a wrong review

- **Slug**: 222-review-against-default-branch
- **Tested**: 2026-12-25
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, and the full checks showed no failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the case of the assessment | pass | With a tag `main` on the newest commit, the review context holds `b.txt`. |
| New / updated tests | `tests/git.test.mjs` | pass | 64 tests: 63 pass, 0 fail, 1 skipped (not for Windows). |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 745 tests: 702 pass, 0 fail, 43 skipped. Files with a time limit ran first, at most 5 runs at the same time. Then the rest ran, at most 10 at the same time. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.41. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Reproduction (exit 0):

    branch diff against main | holds b.txt: true | {"mode":"branch","label":"branch diff against main","baseRef":"main","explicit":true}

Full run (42 test runs):

    tests: 745
    pass: 702
    fail: 0
    cancelled: 0
    skipped: 43
    result: PASS

## Residual Risks

- The checks ran on Windows only. Not checked: macOS (its CI job is paused) and Linux (CI covers it).
- The reproduction uses scope `branch` with a tag `main`. The other cases of the assessment are covered by the tests only.
- The size check in `commands/review.md` and `commands/adversarial-review.md` was not run in a live review.
- 43 tests were skipped.
- A user who wants the branch while a tag has its name must leave out `--base`, or give `--base refs/heads/main`.

## Recommendation

Close the bug. The reproduction and the checks passed.
