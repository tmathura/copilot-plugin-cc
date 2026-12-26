# Bug Fix: A review picks a working tree that has nothing to review

- **Slug**: 221-pick-right-review-target
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

An untracked nested repo no longer counts as a change when scope `auto` chooses the target. Patch release 1.0.43. The
other half of the plan, the late read of the working tree, came with #113 in 1.0.42 (see "Deviations from Assessment").

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/git.mjs` | modified | `isDirty` in `getWorkingTreeState`, and the notice at the top |
| `tests/git.test.mjs` | tests added | five tests, see below; the notice at the top names them |
| `README.md` | modified | the `--scope` row and the differences from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.43 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.43 |

## Tests Added or Updated

All are in `tests/git.test.mjs`. No existing test changed.

- "scope auto picks the branch when an untracked nested repo is the only new entry".
- "scope auto picks the working tree when new.js is new next to a nested repo".
- "scope auto picks the working tree when newdir/new.js is new next to a nested repo".
- "scope auto picks the working tree when a link to a nested repo is new next to a nested repo".
- "a damaged index stops only the choice of scope auto and the read of the working tree".

The tests were written first. On the code of that day the first and the last one failed. The other three pass before and
after the fix: they show that a normal new file, or a link, still counts as a change. On 1.0.42 the last one passes too.

## Local Verification

- `node --test tests/git.test.mjs` → 69 pass, 0 fail, 1 skipped (not for Windows)
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.43."
- `git diff --check` → exit 0
- The reproduction of the assessment, as a script: with only a nested repo, `auto` picks "branch diff against main".
  With a damaged index, `--base main` and `--scope branch` pick the branch, and `auto` gives git's error.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- 2026-12-26: a review round of #113 moved the read of the working tree in `resolveReviewTarget`, so 1.0.42 has that half
  of the plan already. The test with the damaged index, the README entry and the notice in `git.mjs` stay here. The notes
  of 1.0.42 do not name that fix, so the notes of 1.0.43 do.
- 2026-12-26, review round 1: `commands/review.md` and `commands/adversarial-review.md` estimate the size of a review
  before they ask whether to wait. They still counted a nested repo as a change, so they could size the working tree while
  the review took the branch. One rule in each now says to size the branch too and to use the larger size, with one test in
  `tests/commands.test.mjs`. It is not "the branch only", because on Windows the status shows a link to a nested repo with a
  `/` too, and that link counts as a change.
- 2026-12-26, review round 2: the rule also names a folder whose name git puts in quotes.

## Follow-ups

None.
