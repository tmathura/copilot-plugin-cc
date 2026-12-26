# Bug Fix: A tag with the name of the default branch gives a wrong review

- **Slug**: 222-review-against-default-branch
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The plugin now gives git the full ref of the default branch that it found, such as `refs/heads/main`. A tag with the
same short name no longer takes its place. This also holds when `origin/HEAD` points at a branch that does not exist: the
review then fails, and git does not take the tag. The label and the summary still show the short name. Patch release 1.0.41.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/git.mjs` | modified | `detectDefaultBranch`, `resolveReviewTarget`, `collectReviewContext`, and the new function `defaultBranchTarget` for the two places that use the default branch |
| `plugins/copilot/commands/review.md`, `plugins/copilot/commands/adversarial-review.md` | modified | the size check uses the full name of the default branch when there is no `--base` |
| `tests/git.test.mjs` | tests added, one assertion changed | six new tests, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.41 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.41 |

## Tests Added or Updated

All are in `tests/git.test.mjs`. There are six new tests:

- "a tag main does not replace the default branch main", with and without `origin/HEAD`.
- "a tag origin/main does not replace the default branch origin/main", with and without `origin/HEAD`.
- "a tag origin/gone does not replace a missing branch that origin/HEAD points at".
- "--base main takes the tag main, as git does".

The first four run with scope `branch` and with `auto`. They also check the label, the summary, and that the JSON of the
target has no `baseFullRef`. The tests were written first. On the old code these four failed. The one on `--base main`
passes before and after the fix, because that behaviour stays. The one on `origin/gone` came with the early review. It
failed before the change of 2026-12-26: the review was made against the tag.

One assertion of an existing test changed, in "an origin/HEAD that points at a missing ref gives origin/<name> and fails
at merge-base". It now expects `merge-base HEAD refs/remotes/origin/gone` in the error, not `merge-base HEAD origin/gone`.
Only the full name keeps the tag out, and the error shows the name that git gets.

## Local Verification

- `node --test tests/git.test.mjs` → 64 pass, 0 fail, 1 skipped (not for Windows), on 2026-12-26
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
- 2026-12-26, early review: point 3 of the assessment no longer holds. It says that an `origin/HEAD` that points to a
  missing branch gets no full ref, and fails with the same message. Git then got the short name, and took a tag
  `origin/<name>` when there was one. Now git gets the full ref here too, with no check that it exists. The review still
  fails at `merge-base`, but the message shows `refs/remotes/origin/<name>`.
- 2026-12-26, early review: the test helper `cloneWithTag` runs `git tag` with `tag.gpgsign=false`. With that setting on
  in the global git config, git could open an editor.

## Follow-ups

None.
