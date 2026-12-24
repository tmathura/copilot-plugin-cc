---
kind: "issue"
number: 114
title: "Check that a stored pid still belongs to the job before stopping it"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:12:58Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/114"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,38]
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
- [ ] Cancel and SessionEnd still stop a live companion and its Copilot within their deadlines.
- [ ] Tests cover the mismatch and the match.
- [ ] No test uses the pid of an ended process as a dead pid.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and CI passes on ubuntu, macOS and Windows.

Scope change, 2026-12-24: added the two tests that use the pid of an ended process as a dead pid. The first one failed the Windows job of the CI run on `main` for #263 (run 51561999282, attempt 1: "outside Git, the gate runs with a note that there is no diff, and still removes stale folders"). The second one is in the test that #103 names as failed once. It is the same cause, pid reuse, so it belongs here.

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
