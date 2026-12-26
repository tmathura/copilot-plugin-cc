# Bug Fix: A review from a subfolder misses new files elsewhere in the repo

- **Slug**: 113-list-untracked-from-root
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

`resolveReviewTarget` now sees new files in the whole repo, not only in the folder of the command. Git still runs in the
folder of the command. The list of new files asks for the whole repo with `--full-name -- :/`, so its names start at the
root. The check for folder links uses the root that `ensureGitRepository` gives already, so there is no new git call.
Patch release 1.0.42.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/git.mjs` | modified | `getWorkingTreeState`, `resolveReviewTarget`, and the notice of changes from upstream |
| `tests/git.test.mjs` | tests added | three tests, and the notice at the top |
| `tests/runtime-review.test.mjs` | test added | one test, see below |
| `tests/runtime-hooks.test.mjs` | test added | one test, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.42 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.42 |

## Tests Added or Updated

No existing test changed.

- `tests/git.test.mjs`: "resolveReviewTarget from a subfolder prefers the working tree when the only change is a new file
  elsewhere".
- `tests/git.test.mjs`: "resolveReviewTarget from a subfolder with a relative GIT_WORK_TREE picks the branch when repo is
  clean". Added on 2026-12-26.
- `tests/git.test.mjs`: "a review sees a new file with GIT_LITERAL_PATHSPECS set". Added on 2026-12-26.
- `tests/runtime-review.test.mjs`: "review from a subfolder gives Copilot a new file elsewhere in the repo, in the prompt
  or in untracked.md".
- `tests/runtime-hooks.test.mjs`: "the gate in a subfolder reviews a new file elsewhere in the repo".

The tests were written first. On the old code, the test with the new file elsewhere and the review test failed. The
review test stopped at its first part, the small review, so its part on `untracked.md` did not run on the old code. The
gate test passes before and after the fix, as the assessment says. The test with
`GIT_WORK_TREE` failed on the first version of this fix, which ran git in the root. The test with
`GIT_LITERAL_PATHSPECS` failed on the second version, which had no `--no-literal-pathspecs`.

## Local Verification

- `node --test tests/git.test.mjs` → 66 pass, 0 fail, 1 skipped (not for Windows)
- `node --test tests/runtime-review.test.mjs` → 16 pass, 0 fail
- `node --test tests/runtime-hooks.test.mjs` → 39 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.42."
- `git diff --check` → exit 0
- The reproduction of the assessment, as a script: from `pkg`, the old code picks "branch diff against main" and the new
  code picks "working tree diff". From the root, both pick "working tree diff". With no change in the repo, the new code
  still picks the branch from `pkg`.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- 2026-12-26, early review: the assessment said that `resolveReviewTarget` reads the state from the root. It now reads it
  from the folder of the command again. A relative `GIT_WORK_TREE`, such as `..`, means another folder when git runs in
  the root. A clean repo then looked changed, and `auto` picked the working tree. Now only the list of new files covers
  the whole repo. `getWorkingTreeState` takes the root as an optional second parameter. The two other callers did not
  change.
- 2026-12-26, early review: the call that lists the new files has the git switch `--no-literal-pathspecs`. With
  `GIT_LITERAL_PATHSPECS=1` in the environment, git reads `:/` as a plain file name, and the list is empty. The switch
  turns that off for this one call.

## Follow-ups

None.
