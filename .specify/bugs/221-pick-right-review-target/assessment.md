# Bug Assessment: A review picks a working tree that has nothing to review

- **Slug**: 221-pick-right-review-target
- **Created**: 2026-12-25
- **Source**: pasted text (issue #221)
- **Verdict**: valid
- **Severity**: medium. The commits of a branch are not reviewed, and the user sees an empty review.

## Report (summarized)

1. An untracked folder that is a git repo of its own counts as a change, so scope `auto` picks the working tree. The review skips
   nested repos, so it has nothing to review, and the commits of the branch are never reviewed.
2. The working tree is read before `--base` and `--scope branch` are looked at. An error there stops a branch review that does not need
   the working tree.

## Reproduction

1. A branch with one commit more than `main` and an untracked nested repo: `auto` picks "working tree diff".
2. `GIT_INDEX_FILE` points to a damaged index: `--base main` and `--scope branch` fail when they choose the target.

Reproduced on 2026-12-25 on Windows, on the code of version 1.0.38.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/git.mjs:177` (`getWorkingTreeState`): `isDirty` counts each untracked entry.
- `plugins/copilot/scripts/lib/git.mjs:277` (`resolveReviewTarget`): it reads the state first.

## Root Cause Hypothesis

As above. Confidence: high. `git ls-files --others` lists normal new files one by one. An entry that ends in `/` is a nested repo.

## Proposed Remediation

**Preferred**:

1. `isDirty` counts only untracked entries that do not end in `/`. Only the choice of `auto` uses `isDirty`. The list itself keeps the
   nested repo, so a review of the working tree still says that it skipped the folder.
2. `resolveReviewTarget` reads the state only where `auto` needs it, after `--base` and the other scopes.

A link or a junction to a nested repo is one entry without `/`. It still counts as a change, as each new link does.

**Alternatives**: a look on disk for a `.git` in each folder. Git's own output already says it.

**Files likely to change**: `plugins/copilot/scripts/lib/git.mjs`, `tests/git.test.mjs`, `README.md` (the `--scope` row and
"Differences from the Codex plugin"), `CHANGELOG.md` and the version files (1.0.43, patch).

**Tests to add** in `tests/git.test.mjs`:

- A branch with a commit and only an untracked nested repo: `auto` picks the branch, and the context holds the commit's change.
- The same with one normal new file next to it, and with a new file in a new normal folder: `auto` picks the working tree.
- With a damaged index (`GIT_INDEX_FILE`), `--base main` and `--scope branch` choose the branch, and `auto` gives git's error. `--scope
  working-tree` chooses the working tree, and the collection of its context gives git's error.
- Only a nested repo and a link to a nested repo are new: `auto` picks the working tree, because of the link.

The present tests stay as they are.

## Risks & Considerations

- On `main` with only a nested repo, `auto` now gives a branch review of `main` against itself. It is empty too, as for a clean tree.

## Constitution Check

- I. Upstream parity: met. Upstream has the same defect. The README names the difference.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. The review stays read-only.
- V. Cross-platform: met. The change uses git output that is the same on each system.
- VI. Tested: met.

## Open Questions

None.
