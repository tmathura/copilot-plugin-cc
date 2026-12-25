# Bug Verification: The review context differs from git and the disk

- **Slug**: 061-show-review-context
- **Tested**: 2026-12-25
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, and the full checks showed no failed test.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the three cases of the assessment | pass | New files show their whole text, the stat line keeps its space, and there are no colour codes. |
| New / updated tests | `node --test tests/git.test.mjs` | pass | 76 tests: 75 pass, 0 fail, 1 skipped. |
| Regression suite | `npm ci --include=dev`, then all test files | pass | 767 tests: 724 pass, 0 fail, 43 skipped. 42 test runs. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.45. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| White space in the diff | `git diff HEAD --check` | pass | Exit 0. |

## Output Excerpts

Reproduction on the fixed code (exit 0):

    untracked: "### new.txt\n```\nx  \n\n\n```\n\n### no-end.txt\n```\ny\n```\n\\ No newline at end of file\n"
    stat: " a.js | 2 +-"
    color.ui {"base":"main"} colour codes: false patch files: 2
    color.ui {"scope":"working-tree"} colour codes: false patch files: 2
    color.diff {"base":"main"} colour codes: false patch files: 2
    color.diff {"scope":"working-tree"} colour codes: false patch files: 2

The same script on the old code (exit 0):

    untracked: "### new.txt\n```\nx\n```\n\n### no-end.txt\n```\ny\n```\n"
    stat: "a.js | 2 +-"
    color.ui and color.diff, both targets: colour codes: true patch files: 1

Full run:

    test runs: 42, ended: 42
    tests: 767
    pass: 724
    fail: 0
    cancelled: 0
    skipped: 43
    result: PASS

## Residual Risks

- The checks ran on Windows only. Not checked: macOS and Linux.
- The reproduction does not cover `\r\n`, an empty file, staged changes or the inline limit. The tests cover them.
- No live review with Copilot was run.
- 43 tests were skipped in the full run.
- An empty new file and a new file with only one line feed look the same in the review.
- The branch is behind `origin/main`. The checks ran on the branch as it is, not on a merge with `main`.

## Recommendation

Close the bug after the branch has the latest `main` and the checks pass there.
