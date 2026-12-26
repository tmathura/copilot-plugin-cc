# Bug Verification: the git config of a submodule or of a partial clone can start a program during a review

- **Slug**: 337-fix-third-security-advisory
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, and the full checks showed no failed test. The tested code is the uncommitted
change on the bug branch. The main branch has one newer commit, a history export, that the tested code does not have.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with both cases of the assessment | pass | No program started: submodule config (branch and working-tree review) and missing object (branch review). The same script on main, without the fix, started the program in all three. |
| Reproduction, size check | the size check command of `commands/review.md` for a branch, in a repo with a missing blob | pass | As written: no program started. Without `--no-lazy-fetch`: the program started. |
| New / updated tests | `tests/git.test.mjs` and `tests/commands.test.mjs`, as part of the full run | pass | `git.test.mjs`: 90 tests, 89 pass, 0 fail, 1 skipped. `commands.test.mjs`: 14 pass, 0 fail. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 841 tests: 797 pass, 0 fail, 44 skipped. The SessionEnd test file ran first, in parts, at most 3 at once. Then the other files with a time limit ran, at most 5 at once. Then the rest ran, at most 10 at once. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.51. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| Whitespace check | `git diff --check` | pass | Exit 0. |

## Output Excerpts

Reproduction with the fix (exit 0):

    submodule config, branch review: program started: false
    submodule config, working-tree review: program started: false
    missing object, branch review: program started: false (the review stops with a git error)
    missing object with GIT_NO_LAZY_FETCH=1: program started: false

Reproduction on main, without the fix (exit 0):

    submodule config, branch review: program started: true
    submodule config, working-tree review: program started: true
    missing object, branch review: program started: true
    missing object with GIT_NO_LAZY_FETCH=1: program started: false

Size check (git exit 128 in both runs, because the blob is missing):

    as written: "warning: lazy fetching disabled; some objects may not be available", program started: false
    without --no-lazy-fetch: "fatal: Could not read from remote repository.", program started: true

Full run (42 test runs):

    tests: 841
    pass: 797
    fail: 0
    cancelled: 0
    skipped: 44
    result: PASS

## Residual Risks

- The checks ran on Windows with git 2.56.1 only. Linux, macOS and older git were not checked. So git before 2.45 and
  git 2.45.0 were not tried.
- The size check ran as a git command, for a branch only. The command files were not run in a live review, and no real
  review with Copilot was run.
- The reproduction script does not cover `textconv`, a driver command or the patch files. The tests cover them.
- 44 tests were skipped.
- The clean filters of the config of the repo and of a changed submodule still start in a review of the working tree.
  This is a known limit.

## Recommendation

Close the bug after the merge and the release steps of the assessment. The reproduction and the checks passed.
