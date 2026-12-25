# Bug Fix: A review picks a working tree that has nothing to review

- **Slug**: 221-pick-right-review-target
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

An untracked nested repo no longer counts as a change when scope `auto` chooses the target. The working tree is read
only where `auto` needs it, after `--base` and the other scopes. Patch release 1.0.43.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/git.mjs` | modified | `isDirty` in `getWorkingTreeState`, the place of the read in `resolveReviewTarget`, and the notice at the top |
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

The tests were written first. On the old code the first and the last one failed. The other three pass before and after
the fix: they show that a normal new file, or a link, still counts as a change.

## Local Verification

- `node --test tests/git.test.mjs` → 69 pass, 0 fail, 1 skipped (not for Windows)
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.43."
- `git diff --check` → exit 0
- The reproduction of the assessment, as a script: with only a nested repo, `auto` picks "branch diff against main".
  With a damaged index, `--base main` and `--scope branch` pick the branch, and `auto` gives git's error.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

None.

## Follow-ups

None.
