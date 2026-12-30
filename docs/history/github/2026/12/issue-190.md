---
kind: "issue"
number: 190
title: "Make workflow-pr look only for an open PR on the branch"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-18T23:41:04Z"
updated_at: "2026-12-27T15:28:13Z"
closed_at: "2026-12-27T15:28:13Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/190"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,37]
---

# Issue #190: Make workflow-pr look only for an open PR on the branch

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:04Z, https://github.com/tmathura/copilot-plugin-cc/issues/190

## Problem

`workflow-pr` looks for the PR with `gh pr view --json number,state,url,isDraft` (`.claude/skills/workflow-pr/SKILL.md:34`), then rewrites it with `gh pr edit` (`:47`). `gh pr view` also returns a closed or merged PR of the branch. A branch whose PR was closed without a merge gets that closed PR's body rewritten, and no new PR is opened.

Another repo with a similar workflow lists only open PRs (`gh pr list --head <branch> --state open`, at most one) and reports a closed one.

## Expected behaviour

`workflow-pr` edits only an open PR. A closed PR on the branch is reported, and the user decides: reopen it, or create a new one. Under `workflow-auto` this is Not done.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- `.claude/skills/workflow-pr/SKILL.md` "Create or update".

## Acceptance criteria

- [ ] A branch with only a closed PR does not get that PR edited.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: look for an open PR into `main` first, edit only that one, and let the owner choose when only a closed one exists.
- Taken from the plan review: the lookup asks for the state and for more than 30 PRs (Codex); a failed lookup never creates a PR (Codex); the state is read again before each edit, also in the PR review loop (Codex); a PR into another base does not count (Copilot); a merged PR also stops the automatic run (Copilot).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
