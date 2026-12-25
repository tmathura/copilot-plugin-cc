# Bug Fix: A tag with the name of the default branch gives a wrong review

- **Slug**: 222-review-against-default-branch
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The plugin now gives git the full ref of the default branch that it found, such as `refs/heads/main`. A tag with the
same short name no longer takes its place. The label and the summary still show the short name. Patch release 1.0.41.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/git.mjs` | modified | `detectDefaultBranch`, `resolveReviewTarget`, `collectReviewContext`, and the new function `defaultBranchTarget` for the two places that use the default branch |
| `plugins/copilot/commands/review.md`, `plugins/copilot/commands/adversarial-review.md` | modified | the size check uses the full name of the default branch when there is no `--base` |
| `tests/git.test.mjs` | tests added | five tests, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.41 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.41 |

## Tests Added or Updated

All are in `tests/git.test.mjs`. No existing test changed.

- "a tag main does not replace the default branch main", with and without `origin/HEAD`.
- "a tag origin/main does not replace the default branch origin/main", with and without `origin/HEAD`.
- "--base main takes the tag main, as git does".

The first four run with scope `branch` and with `auto`. They also check the label, the summary, and that the JSON of the
target has no `baseFullRef`. The tests were written first. On the old code these four failed. The one on `--base main`
passes before and after the fix, because that behaviour stays.

## Local Verification

- `node --test tests/git.test.mjs` → 63 pass, 0 fail, 1 skipped (not for Windows)
- `node --test tests/commands.test.mjs` → 12 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.41."
- `git diff --check` → exit 0
- The script of the assessment: before the fix the context does not hold `b.txt`, after the fix it does.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- The assessment keeps the JSON output as it is by leaving `baseFullRef` out of the target that `collectReviewContext`
  returns. That is not enough: the companion prints the target of `resolveReviewTarget`. So `baseFullRef` is also a
  property that is not enumerable there, and JSON leaves it out.

## Follow-ups

None.
