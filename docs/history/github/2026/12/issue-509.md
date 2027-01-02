---
kind: "issue"
number: 509
title: "Stop the Codex server of a worktree when its ticket is cleaned up"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-31T21:50:02Z"
updated_at: "2027-01-02T09:21:25Z"
closed_at: "2027-01-02T09:21:04Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/509"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,53]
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

- [x] After a cleanup, no Codex server of that worktree runs, and those of other folders still run. The PR says how this was tried.
- [x] `git worktree remove` ends with exit 0 on Windows after a Codex review in the worktree.
- [x] The cleanup works when Codex is not installed or has no server.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

Codex and the Copilot CLI each made a plan from the text of this issue alone. Claude made a third one.

**All plans agree:** the step goes in "Cleanup" of `workflow-branch`, before `git worktree remove`; what is special to Codex goes in `reviewers/codex.md`; a short `node` command uses Codex's own functions (`loadBrokerSession`, `sendBrokerShutdown`) and no process number; the command waits until the server is gone; a failure is reported and does not stop the cleanup; the text on VS Code becomes wider; no release.

**Differences:**

- **An empty folder that stayed behind.** There, Codex's lookup finds the main checkout. Codex limits how far git looks up, so that the lookup stays in the folder. The Copilot CLI compares the top folder of git with the worktree path. Claude checks that the folder has a `.git` file, which each worktree has and an empty folder and a main checkout do not. Taken: the `.git` file. It is the shortest check. A server of a folder that is empty already is then not stopped, but the step runs before the remove, so the folder is not empty yet.
- **`teardownBrokerSession`.** The Copilot CLI calls it to end the server. Not taken: in the installed version it only deletes files and can stop a process by its number. `sendBrokerShutdown` asks the server to end.
- **The wait.** Codex asks for a limit on the whole wait, because the request can hang. Taken: 10 seconds.
- **A history entry by hand** (Copilot CLI). Not taken: the history export makes it.

No refactor is needed.

**Changed by the plan review:** the command looks in each folder where Codex can keep the record, because one worktree can have a server in two of them. A folder that is no worktree is a skip with exit 0.

Plan review: 2 rounds, Codex needs-attention, Copilot CLI needs-attention; exit: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2027-01-02T07:16:02Z, https://github.com/tmathura/copilot-plugin-cc/issues/509#issuecomment-8301583468

Plan review round 1 (2027-01-02): Codex needs-attention, 5 findings; Copilot CLI needs-attention, 6 findings

rejected: Codex: with GIT_DIR and GIT_WORK_TREE set, the lookup can find another checkout, and the owner of the record is not checked: rare case: the workflow never sets these variables, and Codex itself writes the record for the folder

fixed: Codex: the lookup misses a server when CLAUDE_PLUGIN_DATA has another value than in the review

rejected: Codex: a server can count as ended although it still runs: wrong: the server ends its child process before it closes its endpoint, and a failed connection of the same user means that nothing listens there

fixed: Codex: the limit of 10 seconds starts after the lookup, so it does not cover the whole command

fixed: Codex: the skip in an empty folder ends with exit 1, so it would be reported as a failure

fixed: Copilot CLI: the command looks in the wrong folder for the record, and that looks like a success

fixed: Copilot CLI: the skip in an empty folder ends with exit 1, so it would be reported as a failure

rejected: Copilot CLI: the child process of the server can stay and keep the folder locked: wrong: the server ends the child first; after 11 servers were ended in this way, 17 locked folders could be deleted

fixed: Copilot CLI: an old record of a dead server gives the text that a server ended

rejected: Copilot CLI: the plan must say that the check for the .git file is the only guard: wording only: the plan says what the check is for

rejected: Copilot CLI: the guard for worktrees can refuse the command: other: the tries by hand run the command itself

***

**Comment** by `tmathura`, 2027-01-02T07:18:33Z, https://github.com/tmathura/copilot-plugin-cc/issues/509#issuecomment-8301624132

Plan review round 2 (2027-01-02): Codex needs-attention, 4 findings; Copilot CLI needs-attention, 7 findings

rejected: Codex: a worktree path that is a link to another worktree passes the check for the .git file: rare case: the workflow makes the folder itself, with git worktree add

rejected: Codex: a damaged record looks like no record: rare case: Codex writes the record in one step, and the cleanup then goes on as before this change

rejected: Codex: when the first server does not end, the second one is not asked: rare case: it needs two servers and one that hangs, and the report then names the failure

rejected: Codex: the timer cannot stop a git call that hangs in the lookup: rare case: each other command of the cleanup calls git too

rejected: Copilot CLI: four facts about the functions of Codex 1.0.6 are not checked: wrong: they were checked in the installed files, and the variable is read at each call

fixed: Copilot CLI: a busy server that does not answer in 300 ms loses its record, so a later cleanup cannot find it

rejected: Copilot CLI: the request to end can throw when the server ends just before it: wrong: the function resolves on an error of the connection

rejected: Copilot CLI: with CLAUDE_CONFIG_DIR set, Codex's data folder is another one: rare case: the command also reads CLAUDE_PLUGIN_DATA, which Codex's hook sets to the right folder

rejected: Copilot CLI: the timer starts after the import: rare case: the import reads local files only

rejected: Copilot CLI: the plan does not say that the session leaves the worktree first: wording only: the section says it in its first line

rejected: Copilot CLI: the line on a locked folder must say what to do with it: wording only: the line says it already

loop ended: no finding changed a requirement or a contract
