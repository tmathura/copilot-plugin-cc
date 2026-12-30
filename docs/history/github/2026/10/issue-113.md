---
kind: "issue"
number: 113
title: "List untracked files from the repo root when choosing the review scope"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:12:55Z"
updated_at: "2026-12-30T22:38:44Z"
closed_at: "2026-12-26T07:16:03Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/113"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,47]
---

# Issue #113: List untracked files from the repo root when choosing the review scope

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:12:55Z, https://github.com/tmathura/copilot-plugin-cc/issues/113

## Problem

`resolveReviewTarget` (`plugins/copilot/scripts/lib/git.mjs:168`) calls `getWorkingTreeState(cwd)` with the command's working directory. Inside it, `git ls-files -z --others --exclude-standard` (line 154) lists only the files under that directory, while `git diff --cached --name-only` and `git diff --numstat` list the whole repo. `collectReviewContext` (line 371) then uses the repo root.

Reproduced on 2026-10-21: a repo with only an untracked `lib/new.js`. From the root, scope `auto` picks `working-tree`. From `pkg/`, it picks `branch diff against main`, which on `main` is an empty range, so there is nothing to review. The two steps disagree about what the working tree holds.

This hits anyone who opens Claude Code in a monorepo subfolder. The stop-time review gate uses the hook's cwd, so it is affected in the same way.

## Expected behaviour

Scope `auto` sees the same untracked files whatever folder the command runs from. The working tree state is read from the repo root.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- In `resolveReviewTarget`, call `getWorkingTreeState(getRepoRoot(cwd))`. Check the other callers of `getWorkingTreeState` (`writeReviewPatches`, `collectWorkingTreeContext`) and make them use the root too where they do not yet.
- Add a test that runs the review from a subfolder with an untracked file elsewhere, for the companion and for the gate.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [x] From a subfolder, scope `auto` picks `working-tree` when the repo has an untracked file outside that subfolder.
- [x] The review context and the patch files list that file.
- [x] A test covers the companion and the stop gate.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: `resolveReviewTarget` must read the working tree from the repo root. The other callers do so already.
- They agree that the stop gate is not affected: it asks for the working tree itself. It still gets a test from a subfolder.
- Taken from the plan review: the root comes from `ensureGitRepository`, which has it already, so there is no second git call (Codex); the tests start from a repo with no tracked change, because such a change hides the bug (Codex); the README names the difference from the Codex plugin (Codex, Copilot).
- Not taken: a test with a root that git finds but cannot list (Codex): no code path here changes for it; another version number (Codex): lower versions are for tickets that come first.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/113-list-untracked-from-root/
