# Bug Assessment: A tag with the name of the default branch gives a wrong review

- **Slug**: 222-review-against-default-branch
- **Created**: 2026-12-25
- **Source**: pasted text (issue #222)
- **Verdict**: valid
- **Severity**: high. The review can be empty and still look like a review.

## Report (summarized)

The plugin finds the default branch and keeps its short name, for example `main`. When the repo also has a tag `main`, git takes the
tag first. The review then compares with the wrong commit, and it can be empty.

## Reproduction

A repo with one commit on `main`, a branch `feature` with one more commit that adds `b.txt`, and a tag `main` on that new commit.
`resolveReviewTarget` with scope `branch`, then `collectReviewContext`: the label is "branch diff against main", and the context does
not hold `b.txt`. Expected: it holds `b.txt`. Reproduced on 2026-12-25 on Windows, on the code of version 1.0.38.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/git.mjs:121` (`detectDefaultBranch`): it checks full refs (`refs/heads/main`), but gives the short name.
- `plugins/copilot/scripts/lib/git.mjs:95` (`buildBranchComparison`): it passes that name to `git merge-base`.

## Root Cause Hypothesis

As above. Confidence: high. The same holds for a tag `origin/main` when only the remote branch exists.

## Proposed Remediation

**Preferred**:

1. `detectDefaultBranch` gives the full ref next to the short name, when it checked that this ref exists. `resolveReviewTarget` keeps the
   short name in `baseRef`, which the label and the summary show, and adds the full ref as `baseFullRef` for a detected branch.
2. `collectReviewContext` passes `target.baseFullRef ?? target.baseRef` to `buildBranchComparison`, the only place where the name goes to
   git. It leaves `baseFullRef` out of the target that it returns, so the JSON output stays as it is.
3. An `origin/HEAD` that points to a missing branch gets no full ref. It fails as today, with the same message.
4. The size check in `commands/review.md` and `commands/adversarial-review.md` runs before the review, and an empty result can end it.
   With no `--base`, it now uses the full name of the default branch too.

A `--base` of the user stays as it is: with `--base main`, git's own order holds, and a user can name a tag on purpose.

**Alternatives**: the full ref everywhere, also in the label. The text for the user would then say `refs/heads/main`.

**Files likely to change**: `plugins/copilot/scripts/lib/git.mjs`, `plugins/copilot/commands/review.md`,
`plugins/copilot/commands/adversarial-review.md`, `tests/git.test.mjs`, `README.md` ("Differences from the Codex
plugin"), `CHANGELOG.md` and the version files (1.0.41, patch).

**Tests to add** in `tests/git.test.mjs`:

- A branch `main` and a tag `main` on the newest commit: the context against the default branch holds the change, with `origin/HEAD`
  and without it, with scope `branch` and with `auto` on a clean tree. The label and the summary say `main`, with no `refs/`.
- The same repo with `--base main`: git takes the tag, so the review has no changed file.
- Only `refs/remotes/origin/main` exists, and there is a tag `origin/main` on the newest commit: the context holds the change, with
  `origin/HEAD` and without it.
- The target in the result has no `baseFullRef`.

The present tests stay as they are.

## Risks & Considerations

- A user who wants the branch while a tag has its name must leave out `--base`, or give `--base refs/heads/main`.

## Constitution Check

- I. Upstream parity: met. Upstream has the same defect. The README names the difference.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. The review stays read-only.
- V. Cross-platform: met. The change uses git output that is the same on each system.
- VI. Tested: met.

## Open Questions

None.
