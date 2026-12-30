---
kind: "issue"
number: 192
title: "Find a ticket's remote branch on resume and catch up with it first"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:41:11Z"
updated_at: "2026-12-30T22:41:10Z"
closed_at: "2026-12-27T23:57:43Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/192"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,49]
---

# Issue #192: Find a ticket's remote branch on resume and catch up with it first

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:11Z, https://github.com/tmathura/copilot-plugin-cc/issues/192

## Problem

Resume finds the branch with `git -C "$MAIN" branch --list "feature/<n>-*" "bugfix/<n>-*"` (`.claude/skills/workflow-manual/SKILL.md:74`). That lists local branches only. A branch pushed from another machine is missed, so the run treats the ticket as new, plans it again and starts a second branch from `main`. `workflow-branch` step 4 (`workflow-branch/SKILL.md:27-35`) checks the remote only for the exact name it is given.

When the worktree exists, nothing compares it with `origin/<branch>`. A commit added on GitHub, or from another machine, is missed until `git push` is rejected (`workflow-pr`, "Push").

Another repo with a similar workflow looks for any branch of the ticket, local or remote, reuses it, and catches up with the remote branch before any work on resume.

## Expected behaviour

- Resume finds the ticket's branch locally or on `origin`, by number, whatever the slug.
- Before work on resume, it runs `git fetch origin` and `git rev-list --left-right --count <branch>...origin/<branch>`. Then:
  - only remote commits: `git merge --ff-only origin/<branch>`;
  - only local commits: keep them;
  - both: stop and ask. Under `workflow-auto` this is Not done.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- `workflow-manual` "Resume" item 1: also `git -C "$MAIN" ls-remote --heads origin 'refs/heads/feature/<n>-*' 'refs/heads/bugfix/<n>-*'`. More than one match: stop and ask.
- `workflow-branch`: a "catch up with the remote" step for a resumed worktree or a reused branch. Skip it for a branch just made from `main`.
- `workflow-auto` table: a row for the "both" case.
- Run after #191 (same "Resume" section).

## Acceptance criteria

- [x] A branch that exists only on `origin` is found and reused on resume.
- [x] A worktree behind `origin/<branch>` is fast-forwarded before any step runs.
- [x] A branch that has diverged stops and asks.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: look for the branch by its number, local and remote; the same name counts once; fast-forward when only the remote has commits; keep local commits; stop when both have some.
- They differ on tests. Copilot adds tests for words in the rule texts. The plan has none, as in the earlier workflow tickets.
- Taken from the plan review: a resumed worktree does the same step (both); every command runs in the ticket's worktree (both); the step comes before planning files are moved (both); a name that was found is taken as it is (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied. Rejected: the limit of 3 files (Codex): `workflow-auto` has no such limit, and the owner is asked in a run by hand.

loop ended: no finding changed a requirement or a contract
