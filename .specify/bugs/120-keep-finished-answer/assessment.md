# Bug Assessment: The answer of a finished run is dropped when its Copilot cannot be stopped

- **Slug**: 120-keep-finished-answer
- **Created**: 2026-12-25
- **Source**: pasted text (issue #120)
- **Verdict**: valid
- **Severity**: medium. The whole answer is lost, but only when the system cannot stop Copilot.

## Report (summarized)

Copilot sent its result, and still runs 5 seconds later. The plugin tries to stop it, and that fails. `withPromptMode` then throws from
its `finally` block, and the answer is gone. The job is `failed` and has no result.

## Reproduction

The present test "a run whose Copilot cannot be stopped keeps the Copilot pid, so a cancel can still stop it"
(`tests/runtime-jobs.test.mjs:318`) shows it: `runPromptModeTurn` rejects, although the fake Copilot sent its result.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/copilot.mjs:485` (`withPromptMode`): the throw in `finally`.
- `plugins/copilot/scripts/lib/tracked-jobs.mjs` (`runTrackedJob`): only its error path keeps `copilotPid`.

## Root Cause Hypothesis

As above. Confidence: high.

## Proposed Remediation

**Decision on the status: `failed`, with `result` and `rendered` kept.** `/copilot:result` already shows the `rendered` text of a failed
job. `/copilot:cancel` already accepts a failed job that has a Copilot pid (`hasPendingStop`). A `completed` job with a pid would need new
code in both, in the resume check and in the clean-up of old jobs.

**Preferred**:

1. `withPromptMode`: when the turn has a result and no error of its own, and the stop fails, it returns the turn with `status: 1`, `error`
   set to the present stop error, and `copilotStillRunning: true`. In every other case it throws as today: no result, or a result and an
   error (a tool that a read-only run does not allow, a line that is not JSON). Such a run did not finish well.
2. The three runs in `copilot-companion.mjs` (task, review, adversarial review) already show the answer and the error of a turn with
   status 1. They only pass `copilotStillRunning` on in what they return. A run with status 1 gets no second try, so no second Copilot
   starts next to the first. When the stop fails in the second try, its answer comes back.
3. `runTrackedJob`, when the finished run has `copilotStillRunning`: it copies `copilotPid` and its mark from the locked state entry into
   both records, as its error path does. The stop error is the `errorMessage` and also the `summary`, which `/copilot:status` shows, so
   it does not depend on the log. When the job file cannot be written too, the message holds both errors.

A foreground command still ends with exit code 1, as today, and now prints the answer. A background worker ends with 0, as for each
other run that ended as `failed`. Nothing reads its exit code.

This ticket follows #268, so a patch folder that cannot be removed does not replace the answer either.

**Alternatives**: put the answer on the thrown error. A foreground command would then still show only the error.

**Files likely to change**: `plugins/copilot/scripts/lib/copilot.mjs`, `plugins/copilot/scripts/lib/tracked-jobs.mjs`,
`plugins/copilot/scripts/copilot-companion.mjs`, `tests/runtime-jobs.test.mjs`, `docs/operations.md` (the outcomes of a job),
`plugins/copilot/CHANGELOG.md` and the version files (1.0.46, patch).

**Tests**:

- The present test above changes, as the issue asks: the run comes back with the answer, the job is `failed` and keeps its Copilot pid,
  and the cancel at its end stays as it is. It uses the real mapping of the companion, so the stored `result` and `rendered` are checked
  before and after the cancel.
- The present test of a stop that fails in the second try (`tests/runtime-review-safety.test.mjs`) changes in the same way: two starts,
  the answer of the second one, and the pid is kept.
- New: a result, then an error of the run, then a stop that fails: it throws, as today.
- New: the job file cannot be written, and the log cannot be written: the status still names the process.
- New: the whole way through a task: `/copilot:result` shows the answer and the stop error, `/copilot:status` names the process, a cancel
  stops it, and the answer is still there after it.
- New: the same for a review and an adversarial review: the answer is in the output, and Copilot starts only once.
- New: a run with no result whose Copilot cannot be stopped still throws, and keeps its pid.

## Risks & Considerations

- An adversarial review with this outcome shows Copilot's JSON as raw text below the error, as each failed run does.

## Constitution Check

- I. Upstream parity: met. The Codex plugin has a shared server process, so it has no such case.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: met. The Copilot call does not change.
- IV. Safe by default: met. The pid stays, so the process can still be stopped.
- V. Cross-platform: met. The code is the same on each system.
- VI. Tested: met.

## Open Questions

None.
