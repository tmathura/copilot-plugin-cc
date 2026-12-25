# Bug Fix: A review from a subfolder misses new files elsewhere in the repo

- **Slug**: 113-list-untracked-from-root
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

`resolveReviewTarget` now looks for changes from the root of the repo, not from the folder of the command. It uses the
root that `ensureGitRepository` gives already, so there is no new git call. Patch release 1.0.42.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/git.mjs` | modified | `resolveReviewTarget`, and the notice of changes from upstream |
| `tests/git.test.mjs` | test added | one test, and the notice at the top |
| `tests/runtime-review.test.mjs` | test added | one test, see below |
| `tests/runtime-hooks.test.mjs` | test added | one test, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.42 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.42 |

## Tests Added or Updated

No existing test changed.

- `tests/git.test.mjs`: "resolveReviewTarget from a subfolder prefers the working tree when the only change is a new file
  elsewhere".
- `tests/runtime-review.test.mjs`: "review from a subfolder gives Copilot a new file elsewhere in the repo, in the prompt
  or in untracked.md".
- `tests/runtime-hooks.test.mjs`: "the gate in a subfolder reviews a new file elsewhere in the repo".

The tests were written first. On the old code the first two failed. The review test stopped at its first part, the small
review, so its part on `untracked.md` did not run on the old code. The gate test passes before and after the fix, as
the assessment says.

## Local Verification

- `node --test tests/git.test.mjs` → 64 pass, 0 fail, 1 skipped (not for Windows)
- `node --test tests/runtime-review.test.mjs` → 16 pass, 0 fail
- `node --test tests/runtime-hooks.test.mjs` → 30 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.42."
- `git diff --check` → exit 0
- The reproduction of the assessment, as a script: from `pkg`, the old code picks "branch diff against main" and the new
  code picks "working tree diff". From the root, both pick "working tree diff". With no change in the repo, the new code
  still picks the branch from `pkg`.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

None.

## Follow-ups

None.
