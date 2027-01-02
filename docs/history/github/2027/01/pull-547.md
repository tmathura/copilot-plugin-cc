---
kind: "pull"
number: 547
title: "[#509] Stop the Codex server before a worktree is removed"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2027-01-02T09:14:50Z"
updated_at: "2027-01-02T09:21:05Z"
closed_at: "2027-01-02T09:21:03Z"
merged_at: "2027-01-02T09:21:03Z"
merge_commit: "2198f61dcc3d604b7b3b56f0f38db8369bc0b57b"
head: "feature/509-stop-codex-server-at-cleanup"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/547"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,75]
version_set: null
release_runs: []
---

# PR #547: [#509] Stop the Codex server before a worktree is removed

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-02T09:14:50Z, https://github.com/tmathura/copilot-plugin-cc/pull/547

## Problem

Codex starts a server for each folder that it works in, and the server goes on after the review. The cleanup of a ticket did not end it. On Windows the server locks the folder, so `git worktree remove` failed or left an empty folder behind. On the owner's computer, 11 servers of removed worktrees still ran on 2027-01-02, and 17 empty folders could not be deleted until they ended.

## Change

Two Markdown files of the workflow, so this is no release.

- **`reviewers/codex.md`, "Clean-up checks"** has a command that ends the Codex servers of one worktree. It asks Codex to end them, waits until they do not answer, and removes their records. It uses no process number, because the number in an old record can be another program now. It looks in each folder where Codex can keep the record. After 10 seconds it fails.
- **In a folder with no `.git` file** the command does nothing. Codex would find the server of the main checkout there.
- **`workflow-branch`, "Cleanup"** tells to run it for each worktree that is removed, also an export worktree. The line on a folder that VS Code locks now names any program that still runs in it.

## Testing

On Windows 11 with Node 24 and Codex plugin 1.0.6, by the workflow session, with the command as it stands in the file:

- Two real Codex tasks in a throwaway worktree, which gave it two servers, one in each folder of records: the command ended both. The three servers of other folders still ran. Then `git worktree remove` ended with exit 0, and the folder was gone.
- A worktree with no server, and a second run: exit 0.
- An empty folder below `.claude/worktrees`, and the main checkout: exit 0, and the server of the main checkout still ran.
- A server that does not answer the request: exit 1 after 10 seconds, and its record stays.
- In a first try, one of the two servers had no record, and the command did not find it. The most likely cause is that Codex waits only 2 seconds for a new server and then goes on without it. In 8 more starts it did not come again. The text names this limit.
- `npm ci`, `npm run build`, `npm run check-version`, `claude plugin validate .` and `npm run history -- check` passed.
- The tests of `npm test` ran with 3 test files at a time (`node --test --test-concurrency=3 tests/*.test.mjs`), because this computer is slow: 1381 tests, 1338 passed, 0 failed, 43 skipped

CI runs `npm test` on Linux and Windows for the head of this PR.

Not checked: the command on macOS and Linux, and a computer without Codex. There the text says to leave the command out.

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

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result code-review approve, Codex needs-attention, Copilot CLI approve, ended because no finding changed a requirement or a contract. Rejected findings:

- Codex: a Codex call that starts in the worktree during the clean-up can lose the record of its new server: rare case: the cleanup runs after the merge, when no reviewer call of that worktree is left

PR review: 1 round, last result Copilot (GitHub) no open issues. Rejected findings: none.

CodeRabbit: not available for ee71c07f (review limit reached).

### Copilot (GitHub) closing review (2027-01-02, head ee71c07f): no open issues (review 6589218998)

## State

A Codex server with no record is not found. Its folder then stays locked until the computer starts again or the server is ended by hand.

Closes #509

***

**Comment** by `coderabbitai[bot]`, 2027-01-02T09:15:00Z, https://github.com/tmathura/copilot-plugin-cc/pull/547#issuecomment-8303506252

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

### Review limit reached

**Next included review available in 17 minutes.**

<sub>[Rate limits](https://docs.coderabbit.ai/management/rate-limits#how-the-allowance-refills)</sub>

<!-- end of auto-generated comment: rate limited by coderabbit.ai -->

<!-- tips_start -->



<sub>[CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=547) reviews open-source projects for free.</sub>

<!-- tips_end -->

***

**Review (COMMENTED, on commit `ee71c07f277186e7918b3da17e0131f8b87735d3`)** by `copilot-pull-request-reviewer[bot]`, 2027-01-02T09:17:51Z, https://github.com/tmathura/copilot-plugin-cc/pull/547#pullrequestreview-6589218998

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues remain with the guidance updates for stopping worktree-specific Codex servers before cleanup.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Updates ticket cleanup to stop worktree-specific Codex servers before removing worktrees, addressing Windows folder locks without changing plugin runtime code.

**Changes:**
- Documents bounded server shutdown with safeguards against stopping another checkout’s server.
- Requires shutdown before worktree removal and broadens guidance on folder locks.

| File | Description |
| ---- | ----------- |
| `.claude/​skills/​workflow-common/​reviewers/​codex.md` | Adds shutdown command, safeguards, and failure guidance. |
| `.claude/​skills/​workflow-branch/​SKILL.md` | Requires shutdown before removal and updates lock guidance. |
</details>

<sub>Review effort: Balanced</sub>
