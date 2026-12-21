---
kind: "issue"
number: 190
title: "Make workflow-pr look only for an open PR on the branch"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-18T23:41:04Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/190"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,28]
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
