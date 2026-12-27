# Bug Fix: A review with a relative GIT_WORK_TREE holds the wrong changes

- **Slug**: 317-use-absolute-work-tree
- **Fixed**: 2026-12-26
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The git calls of a review now get a relative `GIT_WORK_TREE` as an absolute path: the root of the repo. Before, git read
`..` from the root and took the parent of the repo. One new helper, `workTreeEnv`, builds the environment for `git` and
`gitChecked`. When the variable is unset, empty or absolute, nothing changes. Patch release 1.0.62.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/git.mjs` | modified | `workTreeEnv`, `git`, `gitChecked`, `getRepoRoot`, `listUnstagedFiles`, `getWorkingTreeState`, one comment in `resolveReviewTarget`, and the notice of changes from upstream |
| `tests/git.test.mjs` | tests added | five tests, and the notice at the top |
| `tests/runtime-review.test.mjs` | tests added | two tests, and the notice at the top |
| `tests/runtime-hooks.test.mjs` | test added | one test, and the notice at the top |
| `docs/configuration.md` | modified | the row of `GIT_WORK_TREE` |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.62 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.62 |

## Tests Added or Updated

No existing test changed. The tests were written first and run on the old code.

These failed on the old code, because the review showed a tracked file as deleted:

- `tests/git.test.mjs`: "a review from a subfolder with a relative GIT_WORK_TREE holds the real changes", and the same
  "of a linked worktree".
- `tests/runtime-review.test.mjs`: "review from a subfolder with a relative GIT_WORK_TREE gives Copilot the real changes".
- `tests/runtime-review.test.mjs`: "a large review from a subfolder with a relative GIT_WORK_TREE writes the real changes
  to the patch folder".
- `tests/runtime-hooks.test.mjs`: "the gate in a subfolder with a relative GIT_WORK_TREE reviews the real changes".

These passed on the old code too. They only pin behaviour that must stay:

- `tests/git.test.mjs`: "resolveReviewTarget from a subfolder with a relative GIT_WORK_TREE sees an edit of a tracked file
  elsewhere".
- `tests/git.test.mjs`: "a branch review from a subfolder is the same with a relative GIT_WORK_TREE".
- `tests/git.test.mjs`: "a review with GIT_WORK_TREE as . from the root, or as an absolute path, is the same as without
  it".

## Local Verification

- `node --test tests/git.test.mjs` → 95 pass, 0 fail, 1 skipped
- `node --test tests/runtime-review.test.mjs` → 19 pass, 0 fail
- `node --test tests/runtime-hooks.test.mjs` → 42 pass, 0 fail
- `node --test tests/shared-settings.test.mjs` → 8 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.62."
- `git diff --check` → exit 0
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- The comment in `resolveReviewTarget` gave a relative `GIT_WORK_TREE` as the reason to run git in the folder of the
  command. That is no longer the reason, so the comment now names a relative `GIT_DIR`. The code there did not change.
- 2026-12-27, review round 1: "Not covered" in the assessment says that git always fails with a relative `GIT_DIR` and that no
  review is wrong because of it. That is not so in a repo that lies directly inside another one. There `../.git` can name the
  outer repo, and the review reads that one, as on `main`. With `GIT_WORK_TREE=..` as well, the review now shows the files of
  the outer repo as deleted. Before, it showed the whole folder as one new entry. Neither has the real change. The code stays
  as it is, because the issue is about `GIT_WORK_TREE` only.

## Follow-ups

None. As the assessment says, a relative `GIT_DIR` is not covered. The folder that holds the jobs and the setting of the
review gate also stays as it was: with a relative `GIT_WORK_TREE` it can be the folder of the parent. So the gate test
turns the gate on with the same variables.
