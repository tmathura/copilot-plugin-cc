# Bug Verification: text in a reviewed file can end the part of the prompt that holds the repo text

- **Slug**: 490-fix-fourth-security-advisory
- **Tested**: 2026-12-31
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce in the tests, which use a fake Copilot, and the tests of the fix passed. One test of the full
run failed: a SessionEnd test with a time limit of 5 s took 5123 ms. The fix does not change the SessionEnd hook. The main
session ran it again: 3 times alone and once with its whole file, and it passed each time. So the likely cause is the load of
the full run. The tested code is the branch with its
uncommitted changes (version 1.0.64).

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | the tests with a new file that holds `</repository_context>`, for `/copilot:review`, `/copilot:adversarial-review` and the review gate | pass | The automated form of the steps in the assessment. The line of the file stays between the two random tags. Part of the full run, on Windows. |
| Reproduction, case of the path | the two tests with a file path that holds the closing tag | skipped | Windows allows no such file name. See the Linux run. |
| Base branch name | "a default branch whose name has a closing tag is named only in the repo part of both review prompts" | pass | The name stands only in the repo part. The output still shows the full label. |
| Claude's last message in the gate | "Claude's last message stands between two tags of its own ..." and "without a last message, ... no tags and no sentence for it" | pass | The second test also passes on the old code. |
| Warning about new files | the checks in `tests/git.test.mjs` and `tests/runtime-review-safety.test.mjs` | pass | The warning stands in the reading guide, before the opening tag, not in the repo part. There is none when the text of the new files is in the prompt. |
| Linux run (by the main session) | 8 tests chosen by name, on Ubuntu (Node 22.24.0, git 2.53.0), in a throwaway copy | pass | Run by the main session, not for this report. With the fix 8 pass. With the old plugin code 6 fail. The other two do not test this fix by failing on old code. |
| New / updated tests | `git`, `runtime-review`, `runtime-review-safety` and `runtime-hooks` test files, as part of the full run | pass | `git`: 109 tests, 108 pass, 1 skipped. `runtime-review`: 22 tests, 21 pass, 1 skipped. `runtime-review-safety`: 32 tests, 31 pass, 1 skipped. `runtime-hooks`: 47 tests, 45 pass, 1 skipped, and 1 fail, which is the SessionEnd test below. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | 1 failure, passed when repeated | 1248 tests: 1204 pass, 1 fail, 43 skipped. 46 test runs, all ended. |
| The failed file again (by the main session) | `node --test tests/runtime-hooks.test.mjs` | pass | 47 tests: 46 pass, 0 fail, 1 skipped. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.64. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Full run (exit 1):

    tests: 1248
    pass: 1204
    fail: 1
    cancelled: 0
    skipped: 43
    FAILED test-runtime-hooks-3 (exit 1)
    result: FAIL

The failed test, `tests/runtime-hooks.test.mjs` line 564, assertion at line 610:

    ✖ SessionEnd stops three running jobs within 5 s, also a Copilot whose companion is dead, and removes only those jobs (10887.0923ms)
      AssertionError [ERR_ASSERTION]: 5123 ms

The measured time also includes two companion runs that the test makes while the hook runs.

## Residual Risks

- The SessionEnd test can miss its time limit on a busy computer.
- No real review with Copilot was run. The prompts were checked through the fake Copilot only.
- A model can still follow text that stands inside the repo part. The random tag does not rule this out.
- The full run was on Windows only. On Linux only the 8 chosen tests ran. macOS was not tested.
- 43 tests were skipped.

## Recommendation

Go on with the PR. The CI runs on Linux and Windows must pass before the merge.
