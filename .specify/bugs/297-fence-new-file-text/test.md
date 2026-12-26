# Bug Verification: A new file with a code block breaks out of its own block in a review

- **Slug**: 297-fence-new-file-text
- **Tested**: 2026-12-25
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, and the full checks showed no failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the case of the assessment, in a new temporary repo | pass | The outer fence has four backticks. The inner code block and the line `### src/auth.js` are inside it. |
| New / updated tests | `tests/git.test.mjs`, `tests/runtime-review-safety.test.mjs` (in the full run) | pass | 79 tests: 78 pass, 0 fail, 1 skipped. 32 tests: 31 pass, 0 fail, 1 skipped. The four new tests passed. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 785 tests: 742 pass, 0 fail, 43 skipped. The test files ran in parallel, not one by one. Files with a time limit ran first, at most 5 runs at the same time. Then the rest ran, at most 10 at the same time. Some large files ran in four parts. |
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

    tests: 785
    pass: 742
    fail: 0
    cancelled: 0
    skipped: 43
    result: PASS

## Residual Risks

- The checks ran on Windows only. Not checked: macOS and Linux.
- The reproduction calls the review context for the working tree. The prompt that goes to Copilot and `untracked.md` are covered by the tests only, with a fake Copilot CLI.
- No live review was run.
- The reproduction was not run again on the old code.
- 43 tests were skipped.
- The checks ran on the branch as it is. They did not run on a merge with the current `main`.
- As the assessment says: the name of a file is still not checked, and a file can still hold text that asks for something.

## Recommendation

Close the bug. The reproduction and the checks passed.
