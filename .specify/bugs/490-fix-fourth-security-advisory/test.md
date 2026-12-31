# Bug Verification: text in a reviewed file can end the part of the prompt that holds the repo text

- **Slug**: 490-fix-fourth-security-advisory
- **Tested**: 2026-12-31
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce in the tests, which use a fake Copilot. The fix held, and the full checks showed no failed
test. The tested code is the branch with its uncommitted changes (version 1.0.64).

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | the new tests with a new file that holds `</repository_context>`, for `/copilot:review`, `/copilot:adversarial-review` and the review gate | pass | The automated form of the steps in the assessment. The line of the file stays between the two random tags. Part of the full run, on Windows. |
| Reproduction, case of the path | the two new tests with a file path that holds the closing tag | skipped | Windows allows no such file name. See the Linux run below. |
| Linux run (by the main session) | the four new tests on Ubuntu (Node 22.24.0, git 2.53.0), in a throwaway copy | pass | Run by the main session, not for this report. With the fix 4 pass. With the old plugin code 4 fail. |
| New / updated tests | `runtime-review` and `runtime-hooks` test files, as part of the full run | pass | `runtime-review`: 21 tests, 20 pass, 0 fail, 1 skipped. `runtime-hooks`: 45 tests, 44 pass, 0 fail, 1 skipped. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 1245 tests: 1202 pass, 0 fail, 43 skipped. 46 test runs, all ended. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.64. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Full run (exit 0):

    tests: 1245
    pass: 1202
    fail: 0
    cancelled: 0
    skipped: 43
    result: PASS

New tests on Windows:

    ✔ a new file with a closing tag stays in the repo part of both review prompts, and each run has its own tag
    ﹣ a new file whose path has a closing tag stays in the repo part of both review prompts # Windows allows no such file name
    ✔ a new file with a closing tag stays in the repo part of the gate's prompt
    ﹣ a new file whose path has a closing tag stays in the repo part of the gate's prompt # Windows allows no such file name

## Residual Risks

- No real review with Copilot was run. The prompts were checked through the fake Copilot only.
- A model can still follow text that stands inside the repo part. The random tag does not rule this out.
- The full run was on Windows only. On Linux only the four new tests ran. macOS was not tested.
- 43 tests were skipped.

## Recommendation

Go on with the PR. The reproduction and the checks passed. The CI run on Linux must pass before the merge.
