---
kind: "issue"
number: 114
title: "Check that a stored pid still belongs to the job before stopping it"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:12:58Z"
updated_at: "2026-12-30T22:38:48Z"
closed_at: "2026-12-24T13:01:12Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/114"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,56]
---

# Issue #114: Check that a stored pid still belongs to the job before stopping it

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:12:58Z, https://github.com/tmathura/copilot-plugin-cc/issues/114

## Problem

A `running` job keeps its `pid` and `copilotPid` in the state file. When the worker dies hard (an out-of-memory kill, Task Manager "End task", a laptop sleep that kills the tree), `failWorkerJob` never runs, so the job stays `running` with its old pids. Hours or days later, `/copilot:cancel` (`plugins/copilot/scripts/copilot-companion.mjs:1168`, `cancelJob`) or the SessionEnd hook (`plugins/copilot/scripts/session-lifecycle-hook.mjs:129-130`) stops those pids with no identity check: `taskkill /PID n /T /F` on Windows (`plugins/copilot/scripts/lib/process.mjs:294`), `kill(-n, SIGTERM)` then SIGKILL elsewhere (`process.mjs:372`). By then the pid can belong to another program. On Windows that kills the program and its whole tree; on Linux and macOS it kills a whole unrelated process group.

The normal paths clear pids quickly, so the window is small. For a job whose worker could not write its exit, the window has no end. #103 asks for a start-time check in a test only; the plugin has the same gap in production. Found by code review on 2026-10-21, from the code; not seen in a run.

## Expected behaviour

A stop signal goes only to a process that is still the job's companion or Copilot. A pid that now belongs to another program is cleared from the job, with a note, and nothing is killed.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Record an identity with each pid when the job starts: the process start time, or the command line. Check it before each stop (`tasklist` or `Get-Process StartTime` on Windows, `ps -o lstart=` or `/proc/<pid>/stat` elsewhere). The check lives in `process.mjs`, so cancel and the hooks share it.
- A pid whose identity does not match is cleared from the job as if it had exited, and the job's `errorMessage` says so.
- Keep every stop inside its current deadline (the SessionEnd 5-second budget, the 5-second `taskkill` limit).
- Tests: a job record that names a pid of a process the test started for another purpose is not killed; a real companion still is.
- Two tests use the pid of a process that has just ended as "a dead pid": `tests/runtime-hooks.test.mjs:169` and `:264`. Windows can give that pid to a new process, and then the stale folder is kept and the test fails. Give them a dead pid that no new process can get.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A job whose stored pid now belongs to another process is cleared without killing that process, on Windows, macOS and Linux.
- [x] Cancel and SessionEnd still stop a live companion and its Copilot within their deadlines.
- [x] Tests cover the mismatch and the match.
- [x] No test uses the pid of an ended process as a dead pid.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and CI passes on Ubuntu and Windows.

Scope change, 2026-12-24: added the two tests that use the pid of an ended process as a dead pid. The first one failed the Windows job of the CI run on `main` for #263 (run 51561999282, attempt 1: "outside Git, the gate runs with a note that there is no diff, and still removes stale folders"). The second one is in the test that #103 names as failed once. It is the same cause, pid reuse, so it belongs here.

Scope change, 2026-12-24: the check also covers the owners of the state lock, as the comment on #117 asks. macOS is out of the CI criterion, because that job is paused (#244).

## Plan comparison

Codex and Copilot each wrote a plan from the issue alone.

- **All three agree:** the cause is a pid that is stored with nothing else about its process. Save an identity with each pid, check it in `process.mjs` before a stop, clear a pid that belongs to another program and write a note, cover the lock owners too, and use the existing dead pid of `state.test.mjs` in the two gate tests.
- **They differ on Windows:** both plans read the start time for every check. That needs PowerShell, which took about 150 ms on an idle computer and 1 to 5 seconds on a busy one. SessionEnd has 2 seconds. So on Windows this plan first looks for a named pipe that the companion holds, which takes under 1 ms, and reads the start time only when the companion has ended.
- **They differ on records of older versions:** Codex clears them and stops nothing. Copilot does not say it for jobs. This plan compares the start time with the last save of the job, so a stale pid is not stopped and a job that still runs can be cancelled.
- **Taken from the plans:** a start time from `/proc` on Linux and from `ps` on macOS, no stop when the identity cannot be read, and the lookup time counts toward the deadline.
- **Not taken:** Codex turns the macOS CI job on again. That is the decision of #244.

- **Plan review (Codex, Copilot):** 2 rounds, last result needs-attention from both. Applied: an own pipe for Copilot, the companion stopped before Copilot on Windows, exact start times on macOS, safer rules for records of older versions, a fixed path for `ps`, and time limits. Rejected: the check and the stop are not one step (Node gives no process handle), a group with no leader is still signalled (or real children keep running), locks of older versions still count by pid (as now), and a removed SessionEnd job keeps no note (nobody reads it). The reasons are in `assessment.md`.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/114-check-stored-pid-belongs/

***

**Comment** by `tmathura`, 2026-10-27T03:39:55Z, https://github.com/tmathura/copilot-plugin-cc/issues/114#issuecomment-6433155689

Related, found in the #117 review (PR to come): the state lock and its reclaim levels name their owner by pid alone (`isPidAlive` in `plugins/copilot/scripts/lib/state.mjs`). #117 keeps a dead reclaim level on disk as a signpost, so a reclaim level whose pid Windows gives to a new long-lived process looks live and blocks freeing a dead state lock until that process ends. The identity check this issue adds (a pid together with its start time) should also cover the lock owners, so that case cannot happen.

***

**Comment** by `tmathura`, 2026-12-24T09:50:48Z, https://github.com/tmathura/copilot-plugin-cc/issues/114#issuecomment-8028762294

**This now happened in real runs, not only in a code read.** Found while fixing #103 on 2026-12-24, on Windows 11.

The test "SessionEnd stops three running jobs ..." kills the first job's companion before the hook starts, so that pid is free. With each `taskkill` logged and 5 loops of the test at once, the SessionEnd hook ended a new process on that dead companion's pid in 7 of 153 runs. One example, where 70516 is the dead companion:

```text
SUCCESS: The process with PID 26824 (child process of PID 70516) has been terminated.
SUCCESS: The process with PID 70516 (child process of PID 57464) has been terminated.
```

- In the same hook run, another `taskkill` of the hook ended with exit code 1 and no output. Its job was kept as not stopped, although its processes were gone.
- In some other failed runs, a process of a new job ended with exit code 1 and no message. That fits the same cause, but it is not proven for each one.
- The load makes Windows use pids again fast, so this is much rarer in normal use.

Until this is fixed, the same test can still fail on rare occasions under heavy load. #103 fixes the check that failed in CI, not this.

***

**Comment** by `tmathura`, 2026-12-24T13:38:01Z, https://github.com/tmathura/copilot-plugin-cc/issues/114#issuecomment-8034718202

Reported upstream: openai/codex-plugin-cc#881

***

**Comment** by `tmathura`, 2026-12-30T22:38:48Z, https://github.com/tmathura/copilot-plugin-cc/issues/114#issuecomment-8236868025

Acceptance criteria that are not met

- A job whose stored pid now belongs to another process is cleared without killing that process, on Windows, macOS and Linux.
  Reason: Tests with real processes ran on Windows and Linux, but the macOS check was tested only with simulated ps output, and the PR lists macOS as not checked, so it is not known that it works on a real macOS system.
