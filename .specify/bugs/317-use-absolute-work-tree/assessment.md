# Bug Assessment: A review with a relative GIT_WORK_TREE holds the wrong changes

- **Slug**: 317-use-absolute-work-tree
- **Created**: 2026-12-26
- **Source**: pasted text (issue #317)
- **Verdict**: valid
- **Severity**: low. The review is wrong, but few people set a relative `GIT_WORK_TREE`.

## Report (summarized)

A review collects its changes with git calls that run in the root of the repo. Git reads a relative `GIT_WORK_TREE` from the folder that
it runs in. So `..`, which is right in a subfolder, means the parent of the repo in the root.

## Reproduction

A repo in a folder of its own, with a committed `pkg/app.js` and one new file. Set `GIT_DIR` to the absolute path of the git folder and
`GIT_WORK_TREE` to `..`, and review from `pkg`. Tried on 2026-12-26 on Windows, on `main` (1.0.41):

- the review shows `pkg/app.js` as deleted;
- in a linked worktree, it also has no text of the new file.

Expected: the same changes as without the two variables.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/git.mjs`, `collectReviewContext` and `writeReviewPatches`: each git call gets the root as its folder and
  the environment as it is.
- `git` and `gitChecked` in the same file: every call that collects changes goes through one of them.

## Root Cause Hypothesis

As above. Confidence: high.

## Proposed Remediation

**Preferred**: `git` and `gitChecked` replace a relative `GIT_WORK_TREE`, for the one child process, with an absolute path: the option
`workTree` when the caller gives it, or else the folder of the call. That is right because every call that reads the work tree already
runs in the root, with these exceptions, which run in the folder of the command:

- `ensureGitRepository` does not use the two functions. It stays as it is: it must read the relative value.
- `getRepoRoot` must read the relative value too. It passes `workTree: null`, which leaves the environment as it is. Its error text
  stays the same.
- `getWorkingTreeState(cwd, repoRoot)`, when `resolveReviewTarget` calls it: it passes the root as `workTree` in each of its three git
  calls. One of them is in `listUnstagedFiles`, which gets the root too.
- `detectDefaultBranch` reads only refs, so the work tree does not matter.

An unset, empty or absolute `GIT_WORK_TREE` changes nothing: the child then gets the environment that it gets today. An `env` that a
caller passes is kept, and only this one variable in it is replaced.

**What is covered**:

- the prompt, the sizes and the patch folder: all go through the two functions;
- the branch review: it reads commits. Only the diff of a submodule can need the work tree, and it now gets the right one;
- the review gate: it calls `collectReviewContext`.

**Alternatives**:

- Make the variable absolute once, when the companion or a hook starts. That is shorter, but it also changes which folder holds the
  jobs and the review gate setting. Nobody asked for that.
- Carry the root through each function as an environment (Codex, Copilot). It does the same with many more changed calls.

**Not covered**: a relative `GIT_DIR`. From the root it names another folder, so git fails, and the review stops with that error, as on
`main`. No review is wrong because of it. Other relative git variables, such as `GIT_INDEX_FILE`, are not covered either.

**Files likely to change**: `plugins/copilot/scripts/lib/git.mjs`, `tests/git.test.mjs`, `tests/runtime-review.test.mjs`,
`tests/runtime-hooks.test.mjs`, `docs/configuration.md` (the row of `GIT_WORK_TREE`), `README.md` ("Differences from the Codex
plugin"), `plugins/copilot/CHANGELOG.md` and the version files (1.0.62, patch).

**Tests to add**, each with an absolute `GIT_DIR` and `GIT_WORK_TREE=..`, from a subfolder, in a repo that is not directly in the system's
temp folder (git reads the parent on the old code):

- A working tree review: no deleted file, and the text of the new file.
- The same in a linked worktree.
- The companion's `review` above the limit of the prompt, with a real change of a tracked file: the prompt names the patch folder, the
  patch holds the change and no deletion, and a part holds the text of the new file.
- The companion's `review` from a subfolder: the prompt holds the new file and no deletion.
- The review gate from a subfolder: the same.
- Scope `auto` from a subfolder, when the only change is an edit of a tracked file elsewhere: the working tree.
- A branch review from a subfolder: the same text as without the variables.
- `GIT_WORK_TREE=.` from the root, and an absolute one: the same changes as without the variables.

The present tests stay as they are.

## Risks & Considerations

- A later git call that reads the work tree from another folder than the root would get the wrong folder. One comment at the two
  functions says so.

## Constitution Check

- I. Upstream parity: met. Upstream has the same defect. The README names the difference.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. The review stays read-only, and it no longer reads the parent of the repo.
- V. Cross-platform: met. Git reads the variable in the same way on each system.
- VI. Tested: met.

## Open Questions

None.
