# Bug Assessment: A finished job stays running when its job file cannot be written

- **Slug**: 219-save-final-job-status
- **Created**: 2026-12-25
- **Source**: pasted text (issue #219)
- **Verdict**: valid
- **Severity**: medium. It is rare. The job never leaves the list of running jobs, and its result looks lost. A later
  cancel can reach another program that got the old process id, but only when the saved mark of the process (#114) is
  missing or cannot be checked.

## Report (summarized)

`updateRunningJob` writes the job file inside the state update, before it changes `state.json`. When the job file
cannot be written, neither record changes. A finished job then stays `running` with its old process id, which the
system can give to another program. Second case: when a run fails and its job file is damaged, the new job file is
built from `runningRecord`, which has no `copilotPid`. A Copilot process that could not be stopped is then missing
from the job file. The same code was fixed in tmathura/antigravity-plugin-cc (PR #14).

## Symptom

A run ends, but `state.json` still says `running` with the id of the ended process. Expected: `state.json` gets the
final status without the ids of ended processes, and the id of a Copilot that still runs is in both records.

## Reproduction

1. Start a run with `runTrackedJob`, and let the rename to the job's `.json` file fail with `ENOSPC` before the run
   returns exit status 0.
2. Read the job: `state.json` says `running` and has the pid. The log says "Could not save the final job status" and
   holds the final output.
3. For the second case, put `copilotPid` in the state entry, empty the job file, and let the run throw an error with
   `copilotStillRunning`. The state entry keeps `copilotPid`. The new job file does not have it.

Both cases were reproduced on 2026-12-25 on commit `7069be2`.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/tracked-jobs.mjs:106` (`updateRunningJob`): `writeJobFile` runs before the state entry
  is changed. Its error leaves the callback, so `updateState` saves nothing.
- `plugins/copilot/scripts/lib/tracked-jobs.mjs:306`: `storedJob ?? runningRecord` rebuilds a damaged file from the
  record of the start, from before Copilot had a pid.
- `plugins/copilot/scripts/lib/tracked-jobs.mjs:368`: the final output goes to the log after the update, so the update
  cannot know whether the log has the result.
- `plugins/copilot/scripts/lib/render.mjs:454` (`renderStoredJobResult`): shows `job.errorMessage` when the job file has
  no output, so `/copilot:result` shows a message that the state entry holds.

## Root Cause Hypothesis

The job file is treated as a condition for the state entry. But the state entry is the record that `status`, `cancel`
and SessionEnd act on, and the job file only adds the result. Confidence: high, both cases were reproduced.

## Proposed Remediation

**Preferred**: in the code, change only `tracked-jobs.mjs`.

1. `updateRunningJob` gets one more argument, `onFileError`. With it, an error of the job file is caught inside the
   locked update. `onFileError(error)` returns extra fields for the state entry, and the entry is saved. Without it
   (progress events), the error is thrown as today, so the next event tries again. The lock and the check that the job
   is still `running` stay, so a cancel is not overwritten.
2. `buildRecord` also gets the state entry. The record of a failed run starts from `runningRecord`, then the job file. When
   `copilotStillRunning` is set, `copilotPid` and `copilotPidMark` always come from the state entry, so a job file that
   cannot be parsed, or that parses but lost these fields, does not lose the process.
3. A finished run writes its final output to the log before the final update. When the job file cannot be written, the
   state entry gets an `errorMessage`: the result could not be saved in the job file, with the reason, and, when the log
   has it, that it is only in the job log, with the path of the log.
4. A failed run keeps the runner's own error as its `errorMessage`. The error of the job file goes to the log
   with `logQuietly`, so a log that cannot be written does not stop the state entry.

The caller still gets the run's result or the runner's own error.

**Alternatives**:

- Write the state entry first and the job file after the lock is released. A cancel or a progress event could come
  between the two, and the job file could then hold an older status than the state entry.
- Let the state lock need only the state folder, not the `jobs` folder (`ensureStateDir`). This covers a blocked `jobs`
  folder, which is not what the issue describes. Not done here.

**Files likely to change**:

- `plugins/copilot/scripts/lib/tracked-jobs.mjs`
- `tests/tracked-jobs.test.mjs`
- `README.md`, "Differences from the Codex plugin": the entry on the job state says that the final status is saved also when
  the job file cannot be written
- `plugins/copilot/CHANGELOG.md` and the version files (patch release 1.0.34)
- `fix.md` and `test.md` in this folder, written by the bug commands

**Tests to add or update** (all new, in `tests/tracked-jobs.test.mjs`; the present tests stay as they are):

- Only the rename to the job's `.json` fails after the run starts, exit status 0: the state entry says `completed`, `pid`
  and `copilotPid` are null, the caller gets the result, the log has the output, `errorMessage` names the log, and
  `renderStoredJobResult` shows that message.
- The same with exit status 1 and an output: the state entry says `failed`, has no pids, and its `errorMessage` names the log.
- The same with a log that cannot be written: `errorMessage` does not say that the log has the result.
- The same with a run that throws: the state entry says `failed` with the runner's own error and no pids, and the log has the
  error of the job file. Once more with a log that cannot be written: the state entry is the same.
- A job file that is empty, and one that holds only `{}`, with `copilotPid` and `copilotPidMark` in the state entry and an
  error with `copilotStillRunning`: both records say `failed` and keep `copilotPid` and its mark, and `pid` is null.

## Risks & Considerations

- The old job file still says `running` with old pids. No code acts on them: `cancel` and SessionEnd take the pids from
  the state entry, and `/copilot:result` and `/copilot:status` take the status from it.
- The final output is in the log a moment before the job is `completed`. Nothing reads the log to find the status.
- A job file that is damaged and also cannot be replaced: `/copilot:result` stops with the error of the damaged file, as today.
- A `jobs` folder that was replaced by something else still stops the update, as today, because the state lock makes that
  folder first. A deleted folder is made again.
- When `state.json` itself cannot be written, the job still stays `running`, as today, and the log says so.
- `failWorkerJob` and `cancelJob` in the companion have their own update function (`updateJobRecord`). They are not part
  of this issue.

## Open Questions

None.

## Constitution Check

- **I. Upstream parity**: met. The file already differs from upstream here, with one locked update for both records.
  This fix corrects that own code, for correctness, and the README section "Differences from the Codex plugin" says so.
- **II. Only reviewed code**: met. The code is written in this repo, with no new dependency.
- **III. Copilot CLI through documented interfaces only**: met. No call of the Copilot CLI changes.
- **IV. Safe by default**: met. It removes the ids of ended processes, so a cancel does not act on them. The message holds the path of
  the log, which `/copilot:status` shows already.
- **V. Cross-platform**: met. No platform-specific code. CI runs the tests on Windows and Linux.
- **VI. Tested, including failure paths**: met. Each new test is a failure path.
