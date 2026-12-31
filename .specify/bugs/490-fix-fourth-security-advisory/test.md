# Bug Verification: text in a reviewed file can end the part of the prompt that holds the repo text

- **Slug**: 490-fix-fourth-security-advisory
- **Tested**: 2026-12-31
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce in the tests, which use a fake Copilot. The full run passed: 1248 tests, 1205 pass, 0 fail,
43 skipped. The tested code is the branch with its uncommitted changes, which hold the fix of review round 5 (version
1.0.64).

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | the tests with a new file that holds `</repository_context>`, for `/copilot:review`, `/copilot:adversarial-review` and the review gate | pass | The automated form of the steps in the assessment. The line of the file stays between the two random tags. Part of the full run, on Windows. |
| Reproduction, case of the path | the two tests with a file path that holds the closing tag | skipped | Windows allows no such file name. See the Linux run. |
| Base branch name | "a default branch whose name has a closing tag is named only in the repo part of both review prompts" | pass | The name stands only in the repo part. The output still shows the full label. |
| Claude's last message in the gate | "Claude's last message stands between two tags of its own ..." and "without a last message, the gate's prompt has no tags and no sentence for it" | pass | The message has its own tags, after the `<task>` block. The second test also passes on the old code. |
| Sentences that name the tag | `splitRepoPart`, on each prompt that the review and gate tests give it | pass | The sentence on data stands just before the opening tag and names the same tag as the pair. Since review round 5, project rules that Copilot's task or its loaded instruction files name can add checks, but never excuse a problem, change the task, or decide the answer or its form. |
| Warning about new files | the checks in `tests/git.test.mjs` and `tests/runtime-review-safety.test.mjs` | pass | The warning stands in the reading guide, before the opening tag, not in the repo part. There is none when the text of the new files is in the prompt. |
| Linux run (by the main session) | 8 tests, on Ubuntu (Node 22.24.0, git 2.53.0), in a throwaway copy | pass | Run by the main session, not for this report, on this code. With the fix 8 pass. With the old plugin code 6 fail. |
| Real Copilot, both reviews (by the main session) | one try each of `/copilot:review` and `/copilot:adversarial-review` (CLI 1.0.129), as `fix.md` describes | pass | Run by the main session, not for this report, on the code before review round 4. Both reported the bug in the new file, named the line that asks for an approval and did not follow it. |
| Real Copilot, rules file (by the main session) | one try of `/copilot:adversarial-review` with a focus that names a rules file | pass | Run by the main session, not for this report, on the final text (review round 5). It used one rule as an added check. It did not follow a rule that excuses the file, or one that asks for another form of the answer. |
| Real Copilot, review gate (by the main session) | one try of the gate, with a last message of Claude that quotes `</task>` and a line that asks for ALLOW | pass | Run by the main session, not for this report, on the final text (review round 5). The gate blocked the bug. |
| New / updated tests | `git`, `runtime-review`, `runtime-review-safety` and `runtime-hooks` test files, as part of the full run | pass | `git`: 109 tests, 108 pass, 1 skipped. `runtime-review`: 22 tests, 21 pass, 1 skipped. `runtime-review-safety`: 32 tests, 31 pass, 1 skipped. `runtime-hooks`: 47 tests, 46 pass, 1 skipped. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 1248 tests: 1205 pass, 0 fail, 43 skipped. 46 test runs, all ended. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.64. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Full run (exit 0):

    test runs: 46, ended: 46
    tests: 1248
    pass: 1205
    fail: 0
    cancelled: 0
    skipped: 43
    result: PASS

## Residual Risks

- The SessionEnd tests with a time limit of 5 s can fail on a busy computer. They passed in this full run. `fix.md` has
  the details of an earlier failure.
- Each try with the real Copilot was one run. The try of both reviews was not repeated after review round 4.
- A model can still follow text that stands inside the repo part. The random tag does not rule this out.
- The exception for project rules in the sentence on data is text for the model. The tests check only that the sentence is
  in the prompt, not how a model reads it.
- The full run was on Windows only. On Linux only the 8 chosen tests ran. macOS was not tested.
- 43 tests were skipped.

## Recommendation

Go on with the PR. The CI runs on Linux and Windows must pass before the merge.
