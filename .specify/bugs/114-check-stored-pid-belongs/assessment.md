# Bug Assessment: a stop can end another program that got the pid of an ended job

- **Slug**: 114-check-stored-pid-belongs
- **Created**: 2026-12-24
- **Source**: pasted text (issue #114 with its comments, and measurements made on 2026-12-24)
- **Verdict**: valid
- **Severity**: high

## Report (verbatim or summarized)

Issue #114, "a running job keeps its `pid` and `copilotPid` in the state file". When the companion is
killed outright, nothing clears them. Later, `/copilot:cancel` or the SessionEnd hook stops those pids
with no check that they still belong to the job. A comment asks for the same check on the owners of the
state lock. Another comment has the proof: under load on Windows, the SessionEnd hook ended a new
process on the pid of a dead companion in 7 of 153 logged runs.

## Symptom

A stop ends an unrelated program and all that it started, because the system gave it the pid of an
ended companion or Copilot. Expected: a stop goes only to a process that is still the job's own.

In the same way, a state lock whose dead owner's pid is in use again looks held, so each job command
fails until that other program ends.

## Reproduction

1. Start a program that is not part of the plugin, for example `node -e "setInterval(() => {}, 1000)"`.
2. In the state file, put a job with the status `running`, the pid of that program, and an `updatedAt`
   from before the program started. This is what a killed companion and a reused pid leave behind.
3. Run `/copilot:cancel <job>`. The program ends.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/process.mjs`, `terminateProcessTree`: stops any pid that it gets.
- `plugins/copilot/scripts/copilot-companion.mjs`, `cancelJob`: passes the stored pids.
- `plugins/copilot/scripts/session-lifecycle-hook.mjs`, `cleanupSessionJobs`: the same.
- `plugins/copilot/scripts/copilot-companion.mjs`, `enqueueBackgroundTask` and `handleTaskWorker`, and
  `plugins/copilot/scripts/lib/tracked-jobs.mjs`, `runTrackedJob` and `guardCopilotStart`: save a pid
  and nothing else about the process.
- `plugins/copilot/scripts/lib/state.mjs`, `isPidAlive` with `reclaimDeadLock`, `nextReclaimLevel` and
  `describeLockBlocker`: a lock owner counts as alive when any process has its pid.

Not affected: `prompt-mode.mjs` and the Stop hook's own companion. They stop a child that they started
and still hold, so the system cannot give its pid away.

## Root Cause Hypothesis

A pid names a process only while that process lives. The records keep the pid for longer and hold
nothing else that identifies the process. Confidence: high, seen in logged runs.

## Measurements

The issue proposes the start time of the process. On Windows, only PowerShell gives it: `tasklist` has
no start time, and `wmic` is no longer part of new Windows versions. Times on Windows 11 with 32 cores:

| Way | Idle | All cores busy | Twice as many busy processes as cores |
| --- | --- | --- | --- |
| PowerShell `Get-Process`, one call | 137 to 151 ms | 758 to 1111 ms | 226 to 4932 ms |
| Six PowerShell calls at once | 161 to 184 ms | 916 to 1747 ms | 216 to 230 ms |
| `tasklist` (no start time) | 556 to 664 ms | not measured | not measured |
| Look for a named pipe that the companion holds | under 1 ms | under 1 ms | under 1 ms |

SessionEnd has 2 seconds for all its stops. So a check that always needs PowerShell can leave a live
Copilot running on a busy computer. Windows removes a named pipe when the process that holds it ends,
also when it is killed. The pipe can be looked up with a synchronous call, also in the lock code.

## Proposed Remediation

**Preferred**: save a *mark* next to each pid, and check it before a stop.

Fields: `pidMark` and `copilotPidMark` in the job record, `mark` in the lock owner. Each is written in
the same update as its pid. A mark is an object with one or more of these:

- `pipe` (Windows): the name of a named pipe with a random UUID. The companion holds one pipe for
  itself, opened when its first mark is made, and one for its Copilot, opened right after the start and
  closed in Copilot's `exit` event. So the second pipe is gone when either of them has ended. A pipe
  does not keep the process running, and it closes each connection at once. After opening it, the
  code looks it up; when it is not there, the mark has no `pipe` and gets a `savedAt`.
- `start` (Linux and macOS): the start time as the system gives it. On Linux it is the boot id and the
  ticks from `/proc/<pid>/stat`, on macOS the line of `ps -o lstart=` in UTC with the C locale.
- `savedAt`: the time in ms at which the living process was given this mark. It is in each mark except
  the companion's own mark with a `pipe`.

The code is in `process.mjs`:

- `markSelf()` gives the mark of the current process, and `markProcess(pid)` that of a child that was
  just started. `holdChild(child)` opens and closes the pipe of a Copilot; `copilot.mjs` calls it.
- `terminateProcessTree(pid, { mark })` first decides whether the pid is still the marked process:
  1. No process has the pid. On Windows, nothing is stopped and no `taskkill` starts. On macOS and
     Linux it goes on as now, because the group of an ended leader can still hold its children.
  2. `pipe` is there: yes.
  3. `pipe` is gone and there is no `savedAt`: no. The marked process was the holder.
  4. `start` is there: yes only when it is the same as the present one.
  5. Otherwise the start time of the process decides: yes when it is not later than `savedAt`. It comes
     from PowerShell on Windows and from `ps -o lstart=` elsewhere. PowerShell is started from the
     system folder and `ps` as `/bin/ps`, so no program of the reviewed repo can take their place. This
     is only for a Copilot whose
     companion has ended, a job that no worker has claimed yet, and records of older versions.
- For "no", it stops nothing and returns `{ attempted: false, delivered: false, method: null, reused: true }`.
- When the start time cannot be read (no PowerShell or `ps`, or no time left before the deadline), it
  stops nothing and throws, so the caller keeps the pid for a new cancel. The error names the pid. A
  process whose start time Windows refuses to show counts as "no": it runs with other rights, and
  `taskkill` could not stop it either.
- The lookup counts toward the caller's deadline. Without a deadline it has 5 seconds, and `taskkill`
  keeps its own 5 seconds.

Callers:

- `cancelJob` and `cleanupSessionJobs` pass the mark with each pid. On Windows they stop the Copilot of
  a job only after the stop of its companion has ended. That `taskkill /T` normally ends Copilot too, so
  its pid is free and the second `taskkill` would be a race with a new process. With this order, a pid
  that is still in use is checked again first. The wait for the companion's stop is 1 second at most, so
  a stop that hangs cannot use up the time for Copilot. On macOS and Linux both stops still run at once.
- `cancelJob` clears a pid that is "no" as if the process had exited, and adds to the job's
  `errorMessage`: `PID <n> now belongs to another program, so it was not stopped.` The cancel succeeds.
- SessionEnd treats it the same as an exited pid. When nothing else is left of the job, the job is
  removed, as now for each stopped job, and no note is kept: a session that ended has no reader for it,
  and keeping the record would block nothing and help no one. A job that stays gets the note.
- A record of an older version has no mark. Its `updatedAt` from before the stop serves as `savedAt`,
  because the plugin last saved the job while its process lived. Cancel and SessionEnd save it as the
  mark in the update that marks the job cancelled, because that update changes `updatedAt`. A record that
  an older version already marked cancelled uses `startedAt`, else `createdAt`: its `updatedAt` can be from
  after the reuse. Its Copilot started later than that, so it is not stopped, and the note names its pid.

Lock owners: `state.mjs` writes `mark: markSelf()` in each owner. An owner counts as dead when its pid
is free, or when the mark has a `pipe` or a `start` and it is not the same. Any lookup that fails counts
as alive, so a live owner never loses its lock. PowerShell is never used here. On macOS there is one `ps`
call for each owner that a wait meets. It gets 1 second at most, and never more than the time that the
lock wait has left; with no time left, the owner counts as alive. An owner whose pipe could not be opened
counts by its pid. An owner with no mark, from an older
version, counts by its pid, as now.

**The two blind plans** both check the start time in every case. This plan uses the start time only
where nothing faster exists, because of the measurements above.

**Alternatives**:
- PowerShell for every check on Windows: less code, but too slow for SessionEnd on a busy computer.
- The program name in a `taskkill` filter: fast, but the new owner of the pid was `node.exe` in the
  logged runs, the same as the companion.
- Stop the pids of older records with no check, as now: rejected, because a stale job from before the
  update is the case that the issue describes.

**Files likely to change**:
- `plugins/copilot/scripts/lib/process.mjs`, `state.mjs`, `tracked-jobs.mjs`, `copilot.mjs`
- `plugins/copilot/scripts/copilot-companion.mjs`, `session-lifecycle-hook.mjs`
- `tests/process.test.mjs`, `state.test.mjs`, `runtime-jobs.test.mjs`, `runtime-hooks.test.mjs`,
  `helpers.mjs`
- `README.md` ("Differences from the Codex plugin"), `CHANGELOG.md`, and the version files (1.0.29)

**Tests to add or update**:
- A job that names the pid of a process that the test started for another purpose, saved before that
  process started: cancel and SessionEnd do not stop it. Cancel clears the pid and writes the note.
- The same with a mark whose pipe is gone, and on Linux with another `start`.
- A Copilot that has ended while its companion lives: its pipe is gone.
- On Windows, a companion's stop that also ends Copilot: no second `taskkill` starts.
- A job of an older version whose first stop had no time for the lookup: the mark that it saved still
  has the old time, so a later cancel does not stop a process that started in between.
- A job that an older version marked cancelled after its pid was reused: nothing is stopped.
- On Windows, a companion's stop that hangs: Copilot's stop still starts in time.
- A `ps` program in a folder of the PATH is not used.
- A SessionEnd job that stays has the note.
- A real companion and its Copilot are stopped by cancel and by SessionEnd. The existing tests do this.
  One new check: with a live companion, no start time is looked up.
- A companion killed outright: its Copilot is still stopped, with the start time as proof.
- The start time cannot be read: nothing is stopped, the pid stays, and the error names it.
- The lookup gets only the time that is left before the deadline.
- A lock whose owner's pid belongs to another process is freed; so is a reclaim level. A live owner
  keeps its lock, also when the lookup fails.
- The `ps` way runs on Linux too, so that CI covers it.
- The two gate tests that use an ended process as a dead pid use `deadPid()` from `state.test.mjs`,
  moved to `helpers.mjs`: a number that no system gives to a process.

**Checks**: `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .`; the SessionEnd test of #103 in loops under load, with each
`taskkill` logged: no stop of a process that is not the test's own; a real background task with the
Copilot CLI, cancelled while it runs. After the merge, the release run.

## Why a pipe is proof

- Windows gives no pid away while a handle to its process is open. Node holds the handle of a child
  until its event loop handles the exit, and it closes the handle just before the `exit` event. So a
  busy companion cannot leave a pipe open for a pid that is already free. For the same reason, the pid of
  a child is still its own when the mark is made in the same step as the start.
- A pipe with a client that is still connected is gone from the list as soon as its server is killed
  (tried on Windows 11 on 2026-12-24).

## Risks & Considerations

- Between a check and its stop, and between SIGTERM and SIGKILL, the pid could still change hands. That
  time is now short (at most the start of one `taskkill`, or one 50 ms step), not hours. Closing it fully
  needs a handle on the process, which Node does not give.
- On macOS and Linux, a stop with no leader left still signals its group. The group could belong to
  another program only when the pid was used again, that program led a group, and it ended before its
  children. Not signalling would leave the real children of a killed companion running.
- A lock left by an older version whose pid is in use again still blocks, as now. The error message
  names the file to delete.
- A stop of a Copilot whose companion was killed outright costs a PowerShell start. On a very busy
  computer SessionEnd can run out of time for it. The job then keeps the pid, and a cancel can stop it.
- Start times from `ps` have whole seconds. A pid that is used again within the same second is not
  noticed. Linux and macOS hand out pids in order, so that needs a full round of all pids in one second.
- A clock that is set back between the save and the reuse can make a new process look old. Only the
  comparison with `savedAt` has this risk.
- Any local user can see a pipe's name and connect. The connection is closed at once and carries no
  data.
- macOS is not tested in CI (paused, #244) or by hand.

## Open Questions

- None.

## Constitution Check

- **I. Upstream parity**: met. No name changes. The check is a correctness difference, listed in the
  README section "Differences from the Codex plugin".
- **II. Only reviewed code**: met. Written here, with Node built-ins only.
- **III. Copilot CLI through documented interfaces only**: met. The Copilot call does not change.
- **IV. Safe by default**: met. Fewer processes can be stopped than before. PowerShell and `ps` start
  with an argument array and no shell, from the system folder on Windows, and the only value in the
  arguments is a checked integer. The records get no private data.
- **V. Cross-platform**: met. Each system has its own check. The rule against PowerShell is for repo
  scripts and the workflow; the plugin starts it as a program only where Windows offers nothing else.
- **VI. Tested, including failure paths**: met with the tests above. Patch release 1.0.29, then the
  release run after the merge.
