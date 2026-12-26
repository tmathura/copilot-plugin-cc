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
| `tests/git.test.mjs` | tests added | six tests, and the notice at the top |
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
- `tests/git.test.mjs`: "a review from a subfolder with a relative GIT_WORK_TREE has the text of a new file elsewhere" and
  "a review from a subfolder with an explicit base does not list the new files". Added in review round 1. Both failed
  before the change of that round.
- `tests/git.test.mjs`: "resolveReviewTarget from a subfolder works with pathspec settings that git refuses together".
  Added in review round 2. It failed before the change of that round.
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
- 2026-12-26, review round 1: only the choice of the target lists the new files of the whole repo. The two callers that
  collect the changes run git in the root and use the list of before. With a relative `GIT_WORK_TREE`, the new list gave
  them names of the parent folder, and the text of new files was lost. `resolveReviewTarget` now reads the state only
  for the scope `auto` with no base, because the other targets do not use it. Before, a branch review from a subfolder
  could fail on a very long list of new files elsewhere.
- 2026-12-26, review round 2: the call that lists the new files of the whole repo now sets `GIT_LITERAL_PATHSPECS`,
  `GIT_GLOB_PATHSPECS` and `GIT_NOGLOB_PATHSPECS` to `0` for itself. This replaces the switch
  `--no-literal-pathspecs`. With the last two both set, git refuses every call with a path, so `auto` failed. Before
  this fix it worked, because the call had no path.
- Known limits, as before this fix: with a relative `GIT_WORK_TREE`, the diff of tracked files is taken in the root and
  shows false deletions.

## Follow-ups

None.
