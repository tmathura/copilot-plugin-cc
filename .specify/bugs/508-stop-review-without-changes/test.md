# Bug Verification: A review with no changes still starts Copilot

- **Slug**: 508-stop-review-without-changes
- **Tested**: 2027-01-01
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce with the fix. Both review commands stop with an error, start no Copilot and save no job. The full test suite had no failures.
This check includes the `diff.relative` change from code review round 1.

## Checks Performed

All on Windows, on commit a19377d0 with the uncommitted change.

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a small script, not in the repo | pass | 8 of 8 runs as expected |
| New / updated tests | part of the regression suite | pass | the 20 new tests passed; they were not run on their own |
| Regression suite | `node --test --test-concurrency=4 tests/*.test.mjs` | pass | 1319 tests, 1276 passed, 0 failed, 43 skipped |
| Type check | `npm run build` | pass | exit code 0 |
| Versions | `npm run check-version` | pass | all are 1.0.73 |
| Plugin | `claude plugin validate .` | pass | exit code 0 |
| Whitespace | `git diff HEAD --check` | pass | no output |

The tests ran 4 files at a time on this computer. CI runs plain `npm test`.

The two new tests on `diff.relative` passed:

- `review still runs for a changed file outside the current folder, with diff.relative on`
- `adversarial-review still runs for a changed file outside the current folder, with diff.relative on`

## Reproduction

The script runs `review` and `adversarial-review` with `--json` and the fake Copilot, in a repo with no changes. It uses the scopes working-tree, branch
and auto. One more case has only a nested git repo, with the scope working-tree.

Each of the 8 runs had exit code 1, nothing on stdout, no Copilot run and no job. The text on stderr was:

- working-tree and nested repo: `Nothing to review: the working tree diff is empty.`
- branch and auto: `Nothing to review: the branch diff against main is empty.`

The values before the fix are in assessment.md and fix.md. This check did not run them again.

## Output Excerpts

```
ℹ tests 1319
ℹ pass 1276
ℹ fail 0
ℹ cancelled 0
ℹ skipped 43
All version metadata matches 1.0.73.
✔ Validation passed
```

## Residual Risks

- Only Windows was tested here.
- The 43 skipped tests did not run.
- The reproduction used the fake Copilot, not the real Copilot CLI.
- The script does not set `diff.relative`. Only the two tests above cover that case.
- The two command files got a new line. The tests check the text, not what Claude does with it.

## Recommendation

The fix is verified. Go on to the commit, and let CI run `npm test`.
