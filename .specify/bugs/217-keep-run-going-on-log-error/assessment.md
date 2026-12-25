# Bug Assessment: A healthy run fails when its job log cannot be written

- **Slug**: 217-keep-run-going-on-log-error
- **Created**: 2026-12-25
- **Source**: pasted text (issue #217)
- **Verdict**: valid
- **Severity**: medium. It is rare, but it ends a healthy run and its result is lost.

## Report (summarized)

`createProgressReporter` calls `appendLogLine` and `appendLogBlock` with no error handling. When the log cannot be
written (a full disk, or a program that holds the file on Windows), the error goes up into the run, and a healthy run
fails. The same code was fixed in tmathura/antigravity-plugin-cc (PR #14).

## Symptom

One failed write to the job log ends the run with that error. Expected: the run goes on and gives its result, and the
user can see that the log is incomplete.

## Reproduction

1. Make a reporter with `createProgressReporter({ stderr: true, logFile: <a folder>, onEvent })`.
2. Send it three events, each in its own `try`. The second one has only a log block.
3. Each call throws the error of the file write (`EISDIR` or `EPERM`, it depends on the system), and `onEvent` gets no event.

Reproduced on 2026-12-25 on commit `3196c5b`.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/tracked-jobs.mjs:232` (`createProgressReporter`): the two log writes have no `catch`, and
  they come before `onEvent`. So the error also stops the update of the phase and the session id.
- `plugins/copilot/scripts/lib/copilot.mjs:129` (`emitProgress`) and `:140` (`emitLogEvent`): they call the reporter with
  no `catch`, so its error goes into the turn.
- `plugins/copilot/scripts/copilot-companion.mjs:724` (`createTrackedProgress`): the only place that makes a reporter.

## Root Cause Hypothesis

The reporter treats the log as a condition for the run, but the log only describes the run. Confidence: high, it was
reproduced.

## Proposed Remediation

**Preferred**: change only `createProgressReporter`.

1. Each of the two log writes gets its own `catch`, so a failed line does not skip the block of the same event.
2. `onEvent` stays outside the `catch` and always runs.
3. With `stderr`, the first log error of the reporter is shown there, once:
   `[copilot] Could not write the job log, so it is incomplete: <reason>`.
4. Each later event tries the log again, because a program can release the file and a disk can get space.

**Alternatives**:

- Catch the error inside `appendLogLine` and `appendLogBlock`. All their callers would change, and the message that is
  shown once needs a place that knows about the run.
- One `catch` around both writes. It is one line shorter, but a failed line then also loses the block.

**Files likely to change**:

- `plugins/copilot/scripts/lib/tracked-jobs.mjs`
- `tests/tracked-jobs.test.mjs`
- `README.md` ("Differences from the Codex plugin": the entry on the job state)
- `plugins/copilot/CHANGELOG.md` and the version files (patch release 1.0.35)
- `fix.md`, `test.md` and the generated `review.html` in this folder

**Tests to add** (all new, in `tests/tracked-jobs.test.mjs`; the present tests stay as they are):

- `runTrackedJob` with a runner that reports progress through the real progress updater, and a log that cannot be written.
  Inside the runner, right after the event, the state entry has its phase and session id (the final update would hide
  a lost one). Then the job is `completed`, and the caller gets the result.
- A reporter with `stderr` and several events with two different log errors: only the first error is on stderr, once. The
  normal progress lines are all there, and `onEvent` gets each event.
- An event with a line and a block, where only the write of the line fails: the block is in the log, and the error is shown
  once.
- An event with only a log block: its error is caught and shown too.
- The log works again after the first error: the next line is in the log.
- A reporter without `stderr`: nothing is printed and nothing is thrown.

**Checks**: the reproduction again, then `npm test`, `npm run build`, `npm run check-version` and
`claude plugin validate .`. `test.md` records them.

## Risks & Considerations

- A background run has no stderr that a person sees, so its log can miss lines with no message. The issue asks for the
  message only for a run that prints its progress on stderr.
- `createJobLogFile` still fails when the log cannot be made at the start. The run has not started then, and nothing is
  lost. Not part of this issue.
- The other direct callers of `appendLogLine` in the companion run before a run or in a cancel. Not part of this issue.
- #219 changes the same file, but not this function. Its code is merged before this fix is written.

## Open Questions

None.

## Constitution Check

- **I. Upstream parity**: met. It is a difference for correctness, and the README section "Differences from the Codex
  plugin" gets it.
- **II. Only reviewed code**: met. The code is written in this repo, with no new dependency.
- **III. Copilot CLI through documented interfaces only**: met. No call of the Copilot CLI changes.
- **IV. Safe by default**: met. The message holds only the error of the file write, which can name the path of the log.
  `/copilot:status` shows that path already.
- **V. Cross-platform**: met. No platform-specific code. CI runs the tests on Windows and Linux.
- **VI. Tested, including failure paths**: met. Each new test is a failure path.
