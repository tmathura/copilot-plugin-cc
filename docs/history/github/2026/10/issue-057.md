---
kind: "issue"
number: 57
title: "Move the cpcc-workflow skills into the repo"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-13T14:20:58Z"
updated_at: "2026-10-13T17:06:14Z"
closed_at: "2026-10-13T17:06:14Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/57"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,34]
---

# Issue #57: Move the cpcc-workflow skills into the repo

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-13T14:20:58Z, https://github.com/tmathura/copilot-plugin-cc/issues/57

## Problem
The ticket workflow runs from personal skills in `~/.claude/skills/cpcc-workflow-*`. Only the owner has them, and they are not versioned with the repo. They also hold personal or hard-coded parts: a fixed `gh` login, a commit trailer that names one model, home-folder paths, and a poll script that doesn't check its inputs.

## Expected behaviour
The workflow skills live in `.claude/skills/` in the repo, with nothing personal in them, and the docs describe them.

## Solution requirements
- Move `cpcc-workflow-{start,branch,commit,pr,ticket}/SKILL.md`, `cpcc-workflow-common/REFERENCE.md` and `cpcc-workflow-common/poll-reviews.mjs` into `.claude/skills/`, with the same names.
- Paths become repo-relative, run from the repo root.
- The `gh` login is checked with `gh auth status` and must be able to push.
- The commit trailer comes from the session; with none, it is left out.
- A missing reviewer plugin gets an install hint.
- `poll-reviews.mjs` checks the SHA (40 hex, lowercased), the PR (a positive number), `tries` and the interval, with a portable `node --test` test.
- "Merge anyway" never skips failing tests or CI.
- On resume, a worktree without the skills merges `origin/main` first.
- `docs/development.md` and `CLAUDE.md` describe the repo skills.
- After the merge, the owner's personal copies are deleted.

Known older behaviour, left for follow-up tickets: no pagination in the PR review reads; the CodeRabbit "done" test can accept an older success status; `$MAIN` comes from the parent of `--git-common-dir`; dropping a pushed but unmerged ticket uses `git branch -D`.

## Acceptance criteria
- [ ] A search of the moved files finds nothing personal: no `~/.claude/skills`, `Opus`, `logged in as` or fixed trailer
- [ ] `poll-reviews.mjs` exits 2 for bad input, including when run inside a worktree
- [ ] Each `SKILL.md` `name:` matches its folder
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass
