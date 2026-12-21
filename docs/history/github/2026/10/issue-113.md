---
kind: "issue"
number: 113
title: "List untracked files from the repo root when choosing the review scope"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:12:55Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/113"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,34]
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

- [ ] From a subfolder, scope `auto` picks `working-tree` when the repo has an untracked file outside that subfolder.
- [ ] The review context and the patch files list that file.
- [ ] A test covers the companion and the stop gate.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
