# Bug Verification: A review from a subfolder misses new files elsewhere in the repo

- **Slug**: 113-list-untracked-from-root
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, with the changes of the early review, and the full checks showed no failed test. The checks ran again on the committed branch after it moved to a newer main.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the case of the assessment | pass | With one new file `lib/new.js`, the root and `pkg` both pick "working tree diff". With no change, both pick the branch. |
| New / updated tests | `tests/git.test.mjs`, `tests/runtime-review.test.mjs`, `tests/runtime-hooks.test.mjs` | pass | 68, 16 and 39 tests. 1 skipped in `tests/git.test.mjs`, 0 fail. The five new tests passed. Results are from the full run. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 793 tests: 749 pass, 0 fail, 44 skipped. The test files ran in parallel, not one by one. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.42. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| Whitespace check | `git diff HEAD --check` and `git diff origin/main...HEAD --check` | pass | Exit 0. |

## Output Excerpts

Reproduction (exit 0):

    clean root: branch diff against main | pkg: branch diff against main
    new root: working tree diff | pkg: working tree diff
    junction root: {"staged":[],"unstaged":[],"untracked":["lib/new.js","link"],"linkFolders":["link"],"isDirty":true}
    junction pkg:  {"staged":[],"unstaged":[],"untracked":["lib/new.js","link"],"linkFolders":["link"],"isDirty":true}
    GIT_LITERAL_PATHSPECS=1 root: ["lib/new.js","link"] working tree diff

Full run (42 test runs):

    tests: 793
    pass: 749
    fail: 0
    cancelled: 0
    skipped: 44
    result: PASS

## Residual Risks

- The checks ran on Windows only. Not checked: macOS and Linux.
- The reproduction was not run again on the old code, or on the first two versions of the fix. `fix.md` records those results.
- The reproduction does not cover the prompt text, `untracked.md`, the stop gate or a relative `GIT_WORK_TREE`. The tests cover them.
- No live review with Copilot was run.
- 44 tests were skipped.

## Recommendation

Close the bug. The reproduction and the checks passed.
