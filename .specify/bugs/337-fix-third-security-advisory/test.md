# Bug Verification: The git config of a submodule or of a partial clone can start a program during a review

- **Slug**: 337-fix-third-security-advisory
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, and the full checks showed no failed test. The tested code is the branch with
the uncommitted changes of PR review round 1.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the two cases of the assessment, in a new temporary folder | pass | No program started: submodule config (branch and working-tree review) and missing object (branch review). |
| Reproduction (without the fix) | the same script on main | pass | The program started in all three cases, so the setup works. With `GIT_NO_LAZY_FETCH=1` it did not start. |
| Size check of the command files | the branch command of `commands/review.md`, in a repo with a missing object | pass | As written: no program started, exit 128. Without `--no-lazy-fetch`: the program started. |
| Command of the README | `git fetch --refetch --no-filter origin` in six partial clones | pass | A missing blob, tree and commit, for a branch review and for a staged change. Before the command, each review stopped with the added sentence. After it, each review worked. |
| Command of the README, another branch | a single-branch partial clone with a second branch fetched by name | pass | After the command with `origin`, the diff of the default branch worked and the diff of the other branch did not. After a second run with the name of that branch, both diffs worked. |
| Review of an old commit | a review with `--base <old commit>` on a detached HEAD | pass | The review context holds the change of the new commit. |
| New / updated tests | `tests/git.test.mjs`, `tests/commands.test.mjs` and `tests/runtime-hooks.test.mjs`, as part of the full run | pass | `git`: 95 tests, 94 pass, 0 fail, 1 skipped. `commands`: 14 tests, 14 pass. `runtime-hooks`: 42 tests, 42 pass. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 847 tests: 803 pass, 0 fail, 44 skipped. The SessionEnd test file ran first, in parts, at most 3 at once. Then the other files with a time limit ran, at most 5. Then the rest ran, at most 10. No test failed on its time limit. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.51. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Reproduction with the fix (exit 0):

    submodule config, branch review: program started: false
    submodule config, working-tree review: program started: false
    missing object, branch review: program started: false
    missing object with GIT_NO_LAZY_FETCH=1: program started: false

Command of the README (exit 0), each of the six cases:

    fetch 0  | after: works: true

Single-branch clone, after the second run (exit 0):

    and once more with dev | main^{commit}..origin/dev: 0
    and once more with dev | main..origin/main: 0

Full run (42 test runs):

    tests: 847
    pass: 803
    fail: 0
    cancelled: 0
    skipped: 44
    result: PASS

## Residual Risks

- The checks ran on Windows with git 2.56.1 only. macOS, Linux and an older git were not checked.
- The size check ran as a plain git command, not in a live review. Only the branch command of `commands/review.md` ran.
- No real review with Copilot was run. The review gate ran only in its test.
- 44 tests were skipped.
- Clean filters of the repo's config, also of a changed submodule, still start in a review of the working tree. The
  README names this limit.

## Recommendation

Close the bug. The reproduction and the checks passed.
