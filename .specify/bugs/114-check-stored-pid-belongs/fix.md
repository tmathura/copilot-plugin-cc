# Bug Fix: a stop can end another program that got the pid of an ended job

- **Slug**: 114-check-stored-pid-belongs
- **Fixed**: 2026-12-24
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

Each saved pid now has a mark that names its process. Cancel, SessionEnd and the state lock check the
mark, so a pid that now belongs to another program is not stopped, and does not hold a lock.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/process.mjs` | modified | `markSelf`, `markProcess`, `holdChild`, `isKnownReuse` (for the lock); the `mark` option of `terminateProcessTree`; a time limit in `runCommand` |
| `plugins/copilot/scripts/lib/state.mjs` | modified | Lock owners have a mark, and one check serves a whole lock wait |
| `plugins/copilot/scripts/lib/tracked-jobs.mjs` | modified | Saves the marks; `stopMarks` (older records), `stopJobProcesses` (the shared order) and `reusedPidNote` |
| `plugins/copilot/scripts/lib/copilot.mjs` | modified | Holds a pipe for Copilot right after its start |
| `plugins/copilot/scripts/copilot-companion.mjs` | modified | The launcher and the worker save marks; `cancelJob` passes them and adds the note |
| `plugins/copilot/scripts/session-lifecycle-hook.mjs` | modified | The same for SessionEnd; the note is only in a job that stays |
| `plugins/copilot/scripts/lib/render.mjs` | modified | The cancel report shows the note |
| `tests/helpers.mjs` | modified | `deadPid()` moved here from `tests/state.test.mjs` |
| `tests/process.test.mjs`, `state.test.mjs`, `runtime-jobs.test.mjs`, `runtime-hooks.test.mjs`, `render.test.mjs` | added tests | See below; two gate tests now use `deadPid()` |
| `README.md`, `docs/architecture.md`, `docs/operations.md` | modified | The difference from the Codex plugin, the stop order, and cancel |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.29 |

## Tests Added or Updated

- `tests/process.test.mjs`: the choice for each kind of mark on Windows and macOS, with a replaced
  lookup, and on Linux with replaced `/proc` files; a free pid; a group stop that never reaches the pid
  of its ended leader; an unsure time; a start close after the save; a start time that cannot be read;
  the time limit; the real PowerShell, `/proc` or `ps`, with a false `ps` in the PATH; the real start
  time of pid 4 on Windows; a Linux start time after a program name with brackets; the pipe of a held
  child; a process's own mark.
- `tests/state.test.mjs`: a lock and a reclaim level whose pid belongs to another process are passed; a
  live owner keeps its lock, also when the lookup fails.
- `tests/runtime-jobs.test.mjs`: cancel leaves another program alone (a record of an older version, one
  with a mark, and one that an older version cancelled or marked failed) and writes the note; a pid that
  an older version's cancel makes unsure stays, and the error names it; a cancel with no time for the
  lookup keeps the pid and the old time; a live companion needs no lookup; the Copilot of a killed
  companion is stopped; no second `taskkill`; a companion's stop that hangs, also with less than 1 second
  left.
- `tests/runtime-hooks.test.mjs`: SessionEnd leaves another program alone, removes that job, and puts
  the note in a job that stays.
- `tests/render.test.mjs`: the cancel report shows the note.

Before review round 1, with the mark checks in `process.mjs` switched off, these failed: 7 of the new process tests, both lock
tests, the SessionEnd test, and 4 of the 5 new cancel tests. The fifth, the stop that hangs, tests only
the order. The render test was not run on the old code.

## Local Verification

- `npm run build` → pass. `npm run test:short` → pass (Windows 11). `npm run check-version` → 1.0.29.
- By hand on Windows 11: about 18,000 pipe listings, while three processes opened and closed pipes all
  the time, never missed a living pipe. In 60 kills, the pipe was never seen gone before the pid.
- By hand on Windows 11, in review round 1: the PowerShell script text of that round, also with
  `ConstrainedLanguage` set first, gives the start time of a live process, exit 1 for a pid that no
  process has, and `refused` for pid 4. In that mode `[System.Diagnostics.Process]::GetProcessById` fails.
- By hand on Windows 11, in review round 2: the new script text, with the second way to read the start
  time, also works in the Constrained Language Mode. The two ways differ by less than 1 ms.
- The Linux-only test, the real `/proc` and the real `ps` did not run here. CI runs them on Linux.

## Deviations from Assessment

- `render.mjs` and `tests/render.test.mjs` are not in the assessment's file list. The cancel report
  needs one line there to show the note.
- "With a live companion, no start time is looked up" is checked for the companion's own pid and for a
  held child. A Copilot that is still ending after its companion's stop may get a lookup, as planned.
- A failed record of an older version uses `completedAt`, not `updatedAt`. A cancel by the older version
  can have changed `updatedAt` after the pid was reused.
- 2026-12-24, review round 1: a start up to 1 second after `savedAt` still counted as the marked process
  (changed in round 2).
  On Windows, 2 of 200 child marks had a `savedAt` 1 ms or more before the child's own start time.
- 2026-12-24, review round 1: PowerShell gets `PSModulePath` set to the system's own module folder, so
  that `Get-Process` comes from there. The first version of this fix used `GetProcessById`, which fails
  in the Constrained Language Mode.
- 2026-12-24, review round 1: a start time that Windows refuses to show does not count as another
  program. It proves nothing, so the stop fails with a reason and the pid stays. Since round 2, this
  applies only when the second way to read the time fails too.
- 2026-12-24, review round 1: a record that an older version already cancelled uses `updatedAt`, marked
  `unsure`, not `startedAt`. Copilot always starts after `startedAt`, so a real Copilot looked like
  another program, and its pid was cleared. Now a later start still means another program. An earlier
  one proves nothing, so the pid stays and the error names it.
- 2026-12-24, review round 1: a cancel that finds no time at all in a record saves an empty mark
  (`null`). Without it, the next cancel would take the time of the first one. Real records always have a
  time.
- 2026-12-24, review round 1: Linux never starts `ps`. A mark with no `start` is compared with the start
  time from `/proc`. `ps` is only for macOS, and CI on Linux still runs it in a test.
- 2026-12-24, review round 1: on macOS and Linux, when no process has the pid, only its group gets a
  signal. The assessment says "it goes on as now", but that way could signal the pid itself after a new
  process got it.
- 2026-12-24, review round 1: the wait for the companion's stop is also at most half of the time that is
  left. With less than 1 second left, Copilot's stop had no time.
- 2026-12-24, review round 1: the lookup for a lock owner's own mark (`ps` on macOS) counts toward the
  lock's time limit. No test checks this, because only a Mac starts `ps` there.
- 2026-12-24, review round 2: when Windows refuses the start time from `Get-Process`, the script reads
  it with `Get-CimInstance Win32_Process`. Windows refuses the first way to a normal user for about a
  third of all processes, mostly services. A pid that such a process got could never be cleared. The
  second way takes about 1 second, so it runs only after the first one fails.
- 2026-12-24, review round 2: the allowed difference is now 50 ms on Windows, and 0 on macOS and Linux.
  The measured difference on Windows is about 1 ms. With 1 second, a program that got the pid within
  that second would be stopped. macOS and Linux need none, because their start times are rounded down.
  For a record of an older version, a new process that starts less than 1 second after the save can
  still look old there. The assessment accepts this for `ps`.
  Round 3 changed what a start just after this limit means.
- 2026-12-24, review round 3: a start after the allowed difference, but at most 1 second after `savedAt`,
  no longer means another program. The system can move the clock between the save and the lookup, so a
  live Copilot could seem to start some 100 ms after its own save. Cancel then cleared its pid, and
  Copilot kept running. Now such a start proves nothing: nothing is stopped, the pid stays, and the
  error says "it started at about the time of the save". When another program got the pid in that second,
  its pid stays until that program ends. A clock that moves forward by more than 1 second can still make
  a live process look like another one, but only for a mark with no start time.
- 2026-12-24, PR review round 1: cancel clears the pids after all stops have ended, in one update, not
  each after its own stop. The update waits for the state lock, 5 seconds at most, and nothing else runs
  during that wait. So on Windows, Copilot's stop could start later than the 1 second of the plan. A
  cancel that is killed in between keeps both pids; a new cancel is safe, because it checks the marks.

## Follow-ups

- None. `test.md` has the load check and the cancel of a real Copilot task.
