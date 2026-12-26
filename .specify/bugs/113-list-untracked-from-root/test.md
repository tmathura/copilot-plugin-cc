# Bug Verification: A review from a subfolder misses new files elsewhere in the repo

- **Slug**: 113-list-untracked-from-root
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, with the changes of review round 2, and the full run showed no failed test. The checks ran on the working tree, with the changes of review round 2 not yet committed.

In an earlier full run, one SessionEnd test in `tests/runtime-hooks.test.mjs` ran past its 10-second wait limit, and its file then passed alone. In this run no test ran past a time limit.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the case of the assessment | pass | With one new file `lib/new.js`, the root and `pkg` both pick "working tree diff". With no change, both pick the branch. |
| New / updated tests | `tests/git.test.mjs`, `tests/runtime-review.test.mjs`, `tests/runtime-hooks.test.mjs` | pass | 71, 16 and 39 tests. 1 skipped in `tests/git.test.mjs`, 0 fail. The eight new tests passed. Results are from the full run. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 796 tests: 752 pass, 0 fail, 44 skipped. The test files ran in parallel, not one by one. |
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

    tests: 796
    pass: 752
    fail: 0
    cancelled: 0
    skipped: 44
    result: PASS

## Residual Risks

- The checks ran on Windows only. Not checked: macOS and Linux.
- The reproduction was not run on the old code, or on earlier versions of the fix. `fix.md` records those results.
- The tests of review rounds 1 and 2 were not run on the code from before their round. `fix.md` records that they failed there.
- The reproduction does not cover the prompt text, `untracked.md`, the stop gate, a relative `GIT_WORK_TREE`, an explicit base, or `GIT_GLOB_PATHSPECS` with `GIT_NOGLOB_PATHSPECS`. The tests cover them.
- The long list of new files in a branch review, which `fix.md` names, was not reproduced.
- The SessionEnd test with the 10-second wait limit can fail again on a busy computer.
- No live review with Copilot was run.
- 44 tests were skipped.

## Recommendation

Close the bug. The reproduction and the checks passed.
