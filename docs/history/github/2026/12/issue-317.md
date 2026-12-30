---
kind: "issue"
number: 317
title: "Collect the right changes with a relative GIT_WORK_TREE"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-26T07:09:13Z"
updated_at: "2026-12-27T12:44:39Z"
closed_at: "2026-12-27T12:44:39Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/317"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,53]
---

# Issue #317: Collect the right changes with a relative GIT_WORK_TREE

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T07:09:13Z, https://github.com/tmathura/copilot-plugin-cc/issues/317

## Problem

`collectReviewContext` and `writeReviewPatches` in `plugins/copilot/scripts/lib/git.mjs` run git in the root of the repo. When `GIT_WORK_TREE` is a relative path, such as `..`, git reads it from the folder that it runs in. So in the root it means the parent of the repo, and the review gets the wrong changes.

Tried on `main` (v1.0.41) with an absolute `GIT_DIR`, `GIT_WORK_TREE=..` and a review from a subfolder:

- one new file, scope `auto` or `working-tree`: the review shows each committed file as deleted;
- the same in a linked worktree: the review does not hold the text of the new file either;
- when the parent of the repo is a large folder, git reads all of it, which can take minutes.

Found by Codex in the code review of #113. Nobody has reported it from daily use.

## Expected behaviour

With a relative `GIT_WORK_TREE`, a review holds the same changes as without the variable, from the root and from a subfolder.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Git gets a work tree that means the same folder in each call, for example the absolute path of the root that git reported in the folder of the command.
- The change covers the prompt, the patch folder, the branch review and the review gate, or says for each one why it needs no change.
- Without `GIT_WORK_TREE`, or with an absolute one, nothing changes.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A test proves that, with a relative `GIT_WORK_TREE`, a working tree review from a subfolder shows no false deletion and holds the text of a new file.
- [ ] A test proves the same in a linked worktree.
- [ ] A test proves the same for a review above the inline limit, which uses the patch folder.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree on the cause: the review collects its changes in the root, where a relative `GIT_WORK_TREE` means another folder. They agree that the fix belongs in the git calls of the review.
- Dropped: making the variable absolute once at the start of the companion (Claude's first idea). It would also change which folder holds the jobs and the review gate setting.
- Different: Codex and Copilot carry the root through each call. The plan sets it in the two shared git functions, because the calls that collect changes run in the root already.
- Taken from the plan review: `getRepoRoot` keeps the relative value and its error text (Codex, Copilot); the list of unstaged files gets the root too (Codex, Copilot); a branch review with a submodule can read the work tree (Codex); more tests (Codex, Copilot).
- Not taken: naming the root in each call (Codex, Copilot): it changes many more lines, and a call that reads only refs is not affected; a rule for another letter case of the variable on Windows (Copilot): Node keeps one spelling, the upper-case one; a test that a relative `GIT_DIR` fails (Copilot): that code does not change.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/317-use-absolute-work-tree/
