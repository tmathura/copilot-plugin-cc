# Bug Assessment: A cancel stops nothing when the job file cannot be written

- **Slug**: 283-stop-job-on-file-error
- **Created**: 2026-12-25
- **Source**: pasted text (issue #283)
- **Verdict**: valid
- **Severity**: medium. It is rare, but a Copilot with write access then goes on, and each new cancel fails too.

## Report (summarized)

`cancelJob` first marks the job through `updateJobRecord`. That function writes the job file before it changes the state
entry. When the job file cannot be written, for example on a full disk, its error ends the cancel before any stop is
sent. `failWorkerJob` uses the same function, so a background worker that stops early leaves its job `running`.

## Symptom

`/copilot:cancel` ends with the error of the file write, and the processes of the job go on. Expected: the processes are
stopped, the state entry says `cancelled`, and a worker that stops early leaves its job `failed`.

## Reproduction

1. Make a running job with a `copilotPid`, and let the rename to its `.json` file fail with `ENOSPC`.
2. Call `cancelJob` with a stop function that counts its calls.
3. The cancel fails with the error of the rename. No stop is sent, and the state entry says `running`.

Reproduced on 2026-12-25.

## Suspected Code Paths

- `plugins/copilot/scripts/copilot-companion.mjs:1211` (`updateJobRecord`): `writeJobFile` runs in the callback of
  `updateState`, before `state.jobs[index]` is set. Its error leaves the callback, so nothing is saved.
- `cancelJob` in the same file calls it twice: for the mark, before the stops, and to clear the pids after them.
- `failWorkerJob` in the same file calls it once, and ignores its error.

## Root Cause Hypothesis

The job file is treated as a condition for the state entry. But `status`, `cancel` and SessionEnd act on the state entry.
#219 fixed the same defect for the final status of a run. Confidence: high, it was reproduced.

## Proposed Remediation

**Preferred**: catch the error of `writeJobFile` in `updateJobRecord`, only around that call. The state entry is then
saved in the same locked step. All three callers need this:

1. The mark: the pids are still read under the lock, and the stops are sent after it.
2. The cleared pids: they are removed from the state entry, so a later cancel does not act on them.
3. The failed worker: the state entry says `failed`.

An error of `state.json` itself still comes out before any stop is sent, as now.

**Alternatives**:

- A catch in each caller. It repeats the same lines, and the state entry would need a second update.
- Send the stops also when the state cannot be saved. The issue leaves that case as it is: with no mark, a worker could
  still claim the job and start Copilot.

**Files likely to change**:

- `plugins/copilot/scripts/copilot-companion.mjs`
- `tests/runtime-jobs.test.mjs`
- `README.md` ("Differences from the Codex plugin": the entry on the job state)
- `plugins/copilot/CHANGELOG.md` and the version files (patch release 1.0.36)
- `fix.md`, `test.md` and the generated `review.html` in this folder

**Tests to add** (all new, in `tests/runtime-jobs.test.mjs`; the present tests stay as they are):

- A cancel of a running job with both pids, whose job file cannot be written: both pids get a stop with their marks. When
  the first stop starts, the state entry says `cancelled` and has the pids. After it, the pids are gone, and `cancelJob`
  returns the cancelled job.
- A cancel while `state.json` cannot be written: it fails, sends no stop, and the job stays `running`.
- A cancel in which one stop works and the other fails, while the job file cannot be written: the state entry loses only
  the pid of the stopped process, and keeps the other pid with its mark. A second cancel then stops only that one.
- A worker that has claimed its job, whose job file then cannot be written: the first record of the run fails, the worker
  ends with that error, and the state entry says `failed` with that error and has no pid. A job that is still `queued`
  does not cover this, because `failWorkerJob` compares the pid only for a `running` job.

**Checks**: the reproduction again, then `npm ci --include=dev`, all test files, `npm run build`, `npm run check-version` and
`claude plugin validate .`. `test.md` records them.

## Risks & Considerations

- The old job file stays, and says `running` or `queued`. A worker reads its request and log path from that file, but it
  claims the job only from the state entry, so a cancelled or failed job does not start. `/copilot:status` and the choice
  of the job in `/copilot:result` use the state entry. `/copilot:result` then shows an output that the job file holds. The
  file of a job that did not finish has none, so the state entry gives the status and the error.
- The user does not see that the job file was not written. A cancelled job has no result that could be lost.
- A stop that fails keeps its pid in the state entry, so a new cancel can run again, as now.

## Open Questions

None.

## Constitution Check

- **I. Upstream parity**: met. The file already differs from upstream here, with one locked update for both records. The
  README section "Differences from the Codex plugin" gets the change.
- **II. Only reviewed code**: met. The code is written in this repo, with no new dependency.
- **III. Copilot CLI through documented interfaces only**: met. No call of the Copilot CLI changes.
- **IV. Safe by default**: met. A cancel now also stops a Copilot with write access in this case. The check of each pid's
  mark before a stop does not change.
- **V. Cross-platform**: met. No platform-specific code. CI runs the tests on Windows and Linux.
- **VI. Tested, including failure paths**: met. Each new test is a failure path.
