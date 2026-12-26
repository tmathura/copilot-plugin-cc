# Bug Verification: A review picks a working tree that has nothing to review

- **Slug**: 221-pick-right-review-target
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce, the fix held, and all tests passed. The rule about a nested repo is in both review commands, and
it fits what the code does.

This run was made after the merge of the newer `main` and after review round 2. The changes of that round are not committed
yet.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | scripts with the two cases of the assessment | pass | `auto` picks the branch, and the context holds `b.txt`. With a damaged index, the branch reviews still choose the branch. |
| Rule in the review commands | read the diff of both files; compared the status of the estimate with the choice of `auto` in 9 temporary repos | pass | Both files have the rule, with the same text. It asks to size the branch too and to use the larger size. So the size covers the target that the review takes in all 9 repos. A nested repo named `café` shows as `"caf\303\251/"`, with the `/` inside the quotes, as the rule says. On Windows. |
| New / updated tests | `tests/git.test.mjs` and `tests/commands.test.mjs`, from the full run | pass | `git`: 76 tests, 75 pass, 0 fail, 1 skipped. `commands`: 13 pass. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 802 tests: 758 pass, 0 fail, 44 skipped. 42 of 42 test runs ended. Exit 0. The test files ran in parallel, not one by one. Files with a time limit ran first, at most 5 runs at the same time. Then the rest ran, at most 10. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.43. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| Whitespace | `git diff --check` | pass | Exit 0. |

## Output Excerpts

Reproduction (exit 0; the git error lines are shortened):

    auto: branch diff against main | holds b.txt: true
    --base main: branch diff against main
    --scope branch: branch diff against main
    auto: ERROR ... error: bad signature
    --scope working-tree: working tree diff
    working-tree context: ERROR ... error: bad signature

Full run:

    test runs: 42, ended: 42
    tests: 802
    pass: 758
    fail: 0
    cancelled: 0
    skipped: 44
    all in 150s, result: PASS

Status of the size estimate next to the choice of `auto` (Git 2.56.1 for Windows):

    nested repo (no commit, with a commit, from a subfolder)  status "?? nested/", "?? ../nested/"   auto: branch
    nested repo with a space in its name                      "?? \"my repo/\""                     auto: branch
    nested repo named café                                    "?? \"caf\303\251/\""                 auto: branch
    nested repo and a new file                                "?? nested/", "?? new.js"             auto: working tree
    new folder with a file                                    "?? d/new.js"                         auto: working tree
    junction to a nested repo outside                         "?? link/"                            auto: working tree
    junction to a nested repo inside, both new                "?? link/", "?? nested/"              auto: working tree

## Residual Risks

- Junction on Windows: the status shows it with `/` at its end, but the code counts it as a change. The rule then also sizes
  the branch and takes the larger size. The advice can be "background" when the working tree alone is small. The review takes
  the right target.
- The test of the new rule checks only that one sentence of it is in both files. It does not check the sentence about quotes,
  or that the rule fits the code.
- The checks ran on Windows only. Not checked: macOS and Linux.
- A directory symlink that is not a junction was not tried.
- No live review was run, and the two commands were not run in Claude Code.
- 44 tests were skipped.

## Recommendation

The bug is fixed and can be closed. CI can check the other systems.
