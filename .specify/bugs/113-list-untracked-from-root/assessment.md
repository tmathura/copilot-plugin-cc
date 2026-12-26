# Bug Assessment: A review from a subfolder misses new files elsewhere in the repo

- **Slug**: 113-list-untracked-from-root
- **Created**: 2026-12-25
- **Source**: pasted text (issue #113)
- **Verdict**: valid
- **Severity**: medium. A review that is started in a subfolder can look at nothing.

## Report (summarized)

Scope `auto` looks for changes from the folder of the command. `git ls-files --others` lists only new files under that folder, while the
two diff commands list the whole repo. With only a new file elsewhere, `auto` picks the branch, and on `main` that is an empty review.

## Reproduction

A repo on `main` with a folder `pkg` and one new file `lib/new.js`. From the root, `auto` picks "working tree diff". From `pkg`, it
picks "branch diff against main". Expected: the working tree in both. Reproduced on 2026-12-25 on Windows, on the code of version
1.0.38.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/git.mjs:277` (`resolveReviewTarget`): it calls `getWorkingTreeState(cwd)`.
- The two other callers (`writeReviewPatches`, line 576, and `collectReviewContext`, line 595) already pass the repo root.

## Root Cause Hypothesis

As above. Confidence: high. The stop gate asks for the working tree itself, so it does not make this choice, and it collects from the
root. The issue says that the gate is affected; it is not. A new test holds that.

## Proposed Remediation

**Preferred**: `resolveReviewTarget` keeps the root that `ensureGitRepository(cwd)` gives already, and calls `getWorkingTreeState` with it. No
new git call.

**Alternatives**: `getWorkingTreeState(getRepoRoot(cwd))`, as the issue says. It asks git for the root a second time. Or let `getWorkingTreeState` find the root itself. The two other callers would then ask git for the root twice.

**Files likely to change**: `plugins/copilot/scripts/lib/git.mjs`, `tests/git.test.mjs`, `tests/runtime-review.test.mjs`,
`tests/runtime-hooks.test.mjs` or the file that holds the gate tests, `README.md` ("Differences from the
Codex plugin"), `CHANGELOG.md` and the version files (1.0.42, patch).

**Tests to add**:

- `resolveReviewTarget` from `pkg` with only `lib/new.js` new: the working tree.
- The companion's `review` from `pkg`, in a repo with no tracked change: the prompt holds `lib/new.js` and its text. With enough new
  files to pass the limit of the prompt, the prompt names `untracked.md`, and that file holds `lib/new.js`.
- The stop gate with `pkg` as its folder and only `lib/new.js` new: its prompt holds the file and its text. This one passes before the fix too.

The present tests stay as they are.

## Risks & Considerations

- The review collects from the root already, so the text of a review does not change.

## Constitution Check

- I. Upstream parity: met. Upstream has the same defect. The README names the difference.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. The review stays read-only.
- V. Cross-platform: met. The change uses git output that is the same on each system.
- VI. Tested: met.

## Open Questions

None.
