# Bug Verification: A new file with a code block breaks out of its own block in a review

- **Slug**: 297-fence-new-file-text
- **Tested**: 2026-12-27
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, and the full checks showed no failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the case of the assessment, in a new temporary repo | pass | The outer fence has four backticks. The inner code block and the line `### src/auth.js` are inside it. |
| New / updated tests | `tests/git.test.mjs`, `tests/runtime-review-safety.test.mjs` (in the full run) | pass | 99 tests: 98 pass, 0 fail, 1 skipped. 32 tests: 31 pass, 0 fail, 1 skipped. The five new tests passed. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 864 tests: 820 pass, 0 fail, 44 skipped. The test files ran in parallel, not one by one. The SessionEnd test file ran first, in parts, at most 3 at once. Then the other files with a time limit ran, at most 5 at once. Then the rest ran, at most 10 at once. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.54. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Reproduction (exit 0):

    ### guide.md
    ````
    ```js
    x
    ```
    ### src/auth.js
    ````

Full run (42 test runs):

    tests: 864
    pass: 820
    fail: 0
    cancelled: 0
    skipped: 44
    result: PASS

## Residual Risks

- The checks ran on Windows only. Not checked: macOS and Linux.
- The reproduction calls the review context for the working tree. The prompt that goes to Copilot and `untracked.md` are covered by the tests only, with a fake Copilot CLI.
- No live review was run.
- The reproduction was not run again on the old code.
- 44 tests were skipped.
- As the assessment says: the name of a file is still not checked, and a file can still hold text that asks for something.

## Recommendation

Close the bug. The reproduction and the checks passed.
