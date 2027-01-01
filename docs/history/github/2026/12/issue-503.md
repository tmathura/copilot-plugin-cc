---
kind: "issue"
number: 503
title: "Clean up a session's jobs outside the time limit of the SessionEnd hook"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-31T21:49:45Z"
updated_at: "2027-01-01T01:00:31Z"
closed_at: "2027-01-01T00:52:19Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/503"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,59]
---

# Issue #503: Clean up a session's jobs outside the time limit of the SessionEnd hook

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T21:49:45Z, https://github.com/tmathura/copilot-plugin-cc/issues/503

## Problem

Claude Code gives all `SessionEnd` hooks together 1.5 seconds. A `timeout` in the hooks of a plugin does not raise that (https://code.claude.com/docs/en/hooks, read on 2026-12-31). Our hook expects more:

- `plugins/copilot/hooks/hooks.json` sets `timeout: 5` for `SessionEnd`.
- `plugins/copilot/scripts/session-lifecycle-hook.mjs` plans 3500 ms (`SESSION_END_BUDGET_MS`), with up to 1000 ms for git and up to 2000 ms for the stops. Its comment says that the hook's timeout is 5 s.

On Windows one `taskkill` takes about 0.7 to 1.5 seconds, and longer on a busy computer (#72, #493). So Claude Code can end the hook before the stops are done. The job is then marked cancelled, but its Copilot can still run, and the last update of the state is missing.

This comes from the documented limit and from the code. A cut-off hook was not seen in a trial yet.

## Expected behaviour

The hook returns within 1.5 seconds. The session is closed, its jobs are stopped, and the state is updated, also when a stop takes some seconds.

## Solution requirements

- First show the fault in a real session end with a slow stop, or say in the bug notes why that was not possible.
- Do the cleanup in a detached process of its own that the hook starts and does not wait for. Its working folder is not the user's folder, because Windows cannot delete a folder that a process works in.
- Nothing outside limits that process, so choose its time for a busy computer again. It must still have an end.
- A job whose processes could not be stopped keeps its record, so that `/copilot:cancel` can try again.
- A session that is resumed at once must not lose a new job to the cleanup of the old one.
- Keep the rule that a stop never hits a process that got the pid of an ended one.
- Correct the text on the 5 s limit in the code and the docs.
- This changes the plugin, so it is a patch release.
- The close of the session counts from the time when the hook ran, not from the later start of the cleanup process.

## Acceptance criteria

- [x] A test shows that a job which a resumed session starts after the hook ran, but before the cleanup starts, is not stopped.
- [x] A test shows that the hook returns within 1.5 seconds while a stop takes longer.
- [x] A test shows that the jobs of the session are then stopped and removed, and that a job of another session stays.
- [x] A test shows that a job with a failed stop keeps its record and its pids.
- [x] The full test suite passes 5 runs in a row on Windows.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

Codex and Copilot CLI each made a plan from the issue text alone.

- **They agree** with this plan on the cause (the hook waits for the stops), on a detached cleanup process in the same script with a working folder that is not the user's, on a close that counts from the hook's time, on a cleanup that leaves newer jobs alone, and on the release 1.0.65.
- **They differ on the split.** Copilot CLI closes the session and marks the jobs in the hook, and only the stops run in the new process. This plan and Codex move all of it. The hook would otherwise wait for git and for the state lock inside the 1.5 seconds, and when it is cut off, nothing is closed.
- **They differ on what makes a job old.** Copilot CLI compares the time of the job. This plan and Codex save when the companion started, because a companion from before the end can make its job after the hook ran.
- **Taken from them:** the job field for the start of the companion with the job's time as the fallback (Codex), and no `timeout` for `SessionEnd` in `hooks.json` (Codex).
- **Trials:** in two of two real session ends on Windows a job kept running. Claude Code also stops the children of a hook that it cancels, but a detached process goes on when the hook has exited before that. So the hook must exit at once.
- **Refactor:** none.

Plan review: 2 rounds, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

Bug notes: .specify/bugs/503-clean-up-session-jobs-detached/

***

**Comment** by `tmathura`, 2026-12-31T23:01:00Z, https://github.com/tmathura/copilot-plugin-cc/issues/503#issuecomment-8267534489

Plan review round 1 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI needs-attention, 2 findings

fixed: Codex: the plan does not say that the hook lets go of the started process with unref

fixed: Codex: the limit between old and new jobs must be the same rule as in assertSessionOpen, and the cancelled jobs need the real time of the cancel

rejected: Codex: the claim of a worker compares with createdAt: wrong: the cleanup cancels the old jobs in the same locked update that saves the close, so a worker finds them cancelled (part of the finding above)

fixed: Codex: the tests must hold the real cleanup process until the hook has exited, compare the saved close with the time of the hook, and cover a failed stop through the program

rejected: Codex: no test covers a last save that fails after the stops: out of scope: this ticket does not change that save; it leaves a cancelled record with its pids and marks, the same as a failed stop, which is tested (part of the finding above)

fixed: Codex: the Constitution Check says too much on reused pids, and the plan names no test with spaces and shell characters

fixed: Copilot CLI: a cleanup that starts and then fails is not named under Principle VI, and the plan names no test for it

fixed: Copilot CLI: a test must compare the saved close with the time that the hook noted

***

**Comment** by `tmathura`, 2026-12-31T23:04:56Z, https://github.com/tmathura/copilot-plugin-cc/issues/503#issuecomment-8267603821

Plan review round 2 (2027-01-01): Codex needs-attention, 3 findings; Copilot CLI approve

rejected: Codex: a job of the ended session whose own stop failed just before the cleanup gets no new stop: by design: main leaves such a job alone too and keeps its record and pids for a cancel, as the issue asks; its companion already tried to stop Copilot for 5 seconds

rejected: Codex: the longer wait on Linux and macOS makes it more likely that the final SIGKILL hits a reused pid: wrong: the wait looks at the pid every 50 ms and ends when it is gone, so only a reuse between two looks matters, and that gap does not grow with the limit

fixed: Codex: no test proves that a real companion saves its start time

loop ended: no finding changed a requirement or a contract
