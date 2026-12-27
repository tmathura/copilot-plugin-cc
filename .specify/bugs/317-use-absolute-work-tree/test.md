# Bug Verification: A review with a relative GIT_WORK_TREE holds the wrong changes

- **Slug**: 317-use-absolute-work-tree
- **Tested**: 2026-12-27
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The same scripts show it on the code before the fix. The full checks showed no failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | two scripts with the case of the assessment, in new temporary folders | pass | Normal repo: no deletion of `pkg/app.js`. Linked worktree: the review has the text of the new file. |
| Reproduction (before the fix) | the same scripts on a copy of the code before the fix | fails as expected | Normal repo: `pkg/app.js` shows as deleted. Linked worktree: no text of the new file. |
| New / updated tests | `tests/git.test.mjs`, `tests/runtime-review.test.mjs`, `tests/runtime-hooks.test.mjs`, as part of the full run | pass | 171 tests: 170 pass, 0 fail, 1 skipped. The eight tests that `fix.md` names passed. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 929 tests: 885 pass, 0 fail, 44 skipped. The test files ran in parallel, not one by one. The SessionEnd tests ran first, at most 3 runs at the same time. Then the other files with a time limit, at most 5. Then the rest, at most 10. The slowest files ran in four parts, by test name. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.62. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| Whitespace check | `git diff --check` against the base commit | pass | Exit 0. |

## Output Excerpts

Reproduction after the fix (exit 0):

    new file elsewhere, auto | working-tree | text of the new file: true
    new file in the subfolder, auto | working-tree | text of the new file: true
    new file elsewhere, scope working-tree | working-tree | text of the new file: true
    relative work tree, new file elsewhere | working-tree | deletion of app.js: false | new file: true
    relative work tree, explicit working-tree | working-tree | deletion of app.js: false | new file: true
    relative work tree, tracked change | working-tree | deletion of app.js: false | new file: false
    relative work tree, new file in the subfolder | working-tree | deletion of app.js: false | new file: true
    glob and noglob, working tree | working-tree | deletion of app.js: false | new file: true
    glob and noglob, --base | branch | deletion of app.js: false | new file: false

The two `new file: false` lines are right. Those cases have no new file in the review.

Before the fix (exit 0), the three linked worktree lines say `text of the new file: false`. The four
`relative work tree` lines say `deletion of app.js: true`.

Full run (42 test runs):

    tests: 929
    pass: 885
    fail: 0
    cancelled: 0
    skipped: 44
    all in 281s, result: PASS

## Residual Risks

- The checks ran on Windows only. macOS and Linux were not checked here.
- The scripts do not cover the companion's `review` command, the large review or the review gate. Only the tests cover
  them.
- No live review with Copilot ran.
- 44 tests were skipped.
- A relative `GIT_DIR` is not covered, as the assessment says.
- `fix.md` gives 95 passed and 1 skipped test for `tests/git.test.mjs`. This run had 108 passed and 1 skipped. The
  reason for the difference was not checked.

## Recommendation

Close the bug. The reproduction and the checks passed.
