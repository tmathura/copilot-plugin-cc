---
kind: "issue"
number: 509
title: "Stop the Codex server of a worktree when its ticket is cleaned up"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-31T21:50:02Z"
updated_at: "2026-12-31T22:00:09Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/509"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,34]
---

# Issue #509: Stop the Codex server of a worktree when its ticket is cleaned up

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T21:50:02Z, https://github.com/tmathura/copilot-plugin-cc/issues/509

## Problem

Codex keeps a server process (`app-server-broker.mjs serve --cwd <folder>`) for each folder in which it ran. Its own `SessionEnd` hook stops only the server of the folder in which the session ends. "Cleanup" in `.claude/skills/workflow-branch/SKILL.md` removes the worktree of a merged ticket and has no step for that server.

Such a server uses about 200 MB with its child processes. On Windows it also locks its folder, so `git worktree remove` can end with "Permission denied" and leave an empty folder. The skill says that VS Code locks the folder. On 2026-12-31 about 50 of these servers ran on the owner's PC, most of them for worktrees of merged tickets. One was for the main checkout of this repo, and none was for a ticket worktree of this repo.

## Expected behaviour

After the cleanup of a ticket, no Codex server of its worktree runs, and the worktree folder is gone.

## Solution requirements

- Put the step in "Cleanup" of `workflow-branch`, before `git worktree remove`. What is special to Codex goes in `.claude/skills/workflow-common/reviewers/codex.md`.
- Ask the server to end, through Codex's own functions. Do not stop it by a stored process number, because that can be another program now.
- Stop only the server of this ticket's worktree, never one of another folder, session or repo. Take care in an empty folder that stayed behind: a lookup there must not find the server of the main checkout.
- A cleanup without Codex, or with no server, goes on with no error. A stop that fails is named in the report and does not stop the cleanup.
- Correct the text on the folder that VS Code locks.
- No file under `plugins/copilot/` changes, so this is not a release.

## Acceptance criteria

- [ ] After a cleanup, no Codex server of that worktree runs, and those of other folders still run. The PR says how this was tried.
- [ ] `git worktree remove` ends with exit 0 on Windows after a Codex review in the worktree.
- [ ] The cleanup works when Codex is not installed or has no server.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
