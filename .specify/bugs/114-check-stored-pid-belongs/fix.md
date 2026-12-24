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
  lookup; a free pid; a start time that cannot be read; the time limit; the real PowerShell or `ps`,
  with a false `ps` in the PATH; a Linux start time after a program name with brackets; the pipe of a
  held child; a process's own mark.
- `tests/state.test.mjs`: a lock and a reclaim level whose pid belongs to another process are passed; a
  live owner keeps its lock, also when the lookup fails.
- `tests/runtime-jobs.test.mjs`: cancel leaves another program alone (a record of an older version, one
  with a mark, and one that an older version cancelled or marked failed) and writes the note; a cancel with no time for the
  lookup keeps the pid and the old time; a live companion needs no lookup; the Copilot of a killed
  companion is stopped; no second `taskkill`; a companion's stop that hangs.
- `tests/runtime-hooks.test.mjs`: SessionEnd leaves another program alone, removes that job, and puts
  the note in a job that stays.
- `tests/render.test.mjs`: the cancel report shows the note.

With the mark checks in `process.mjs` switched off, these fail: 7 of the new process tests, both lock
tests, the SessionEnd test, and 4 of the 5 new cancel tests. The fifth, the stop that hangs, tests only
the order. The render test was not run on the old code.

## Local Verification

- `npm run build` → pass. `npm run test:short` → pass (Windows 11). `npm run check-version` → 1.0.29.
- By hand on Windows 11: about 18,000 pipe listings, while three processes opened and closed pipes all
  the time, never missed a living pipe. In 60 kills, the pipe was never seen gone before the pid.
- The Linux-only test and the real `ps` way did not run here. CI runs them on Linux.

## Deviations from Assessment

- PowerShell reads the start time with `[System.Diagnostics.Process]::GetProcessById`, not
  `Get-Process`. It is the same value, and PowerShell then loads no module through `PSModulePath`.
- `render.mjs` and `tests/render.test.mjs` are not in the assessment's file list. The cancel report
  needs one line there to show the note.
- "With a live companion, no start time is looked up" is checked for the companion's own pid and for a
  held child. A Copilot that is still ending after its companion's stop may get a lookup, as planned.
- A failed record of an older version uses `completedAt`, not `updatedAt`. A cancel by the older version
  can have changed `updatedAt` after the pid was reused.

## Follow-ups

- Not done here: the SessionEnd test of #103 in loops under load, and a real Copilot task that is
  cancelled while it runs. The assessment lists both as checks.
