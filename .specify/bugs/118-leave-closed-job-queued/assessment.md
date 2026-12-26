# Bug Assessment: A worker claims a queued job whose session has closed

- **Slug**: 118-leave-closed-job-queued
- **Created**: 2026-12-25
- **Source**: pasted text (issue #118)
- **Verdict**: valid
- **Severity**: low. The SessionEnd hook saves the close and cancels the queued jobs of the session in one update. So a queued job with a
  saved close is rare, for example when the cancel of that job was lost. When the hook did not run at all, no close is saved, and nothing
  here can see it.

## Report (summarized)

`runClaimedTask` turns a `queued` job into `running` and does not look at its session. `runTrackedJob` checks the session later and
refuses, so the job ends as `failed`. `docs/architecture.md` says that such a job is never claimed.

## Reproduction

By reading. The new test makes such a state and shows it before the fix. There is one more gap: `runTrackedJob` compares the close with the start time of the
worker. A session that closes after the job was queued, but before its worker has started, counts as open there, and Copilot starts.

## Suspected Code Paths

- `plugins/copilot/scripts/copilot-companion.mjs:1040` (`runClaimedTask`): the claim.
- `plugins/copilot/scripts/copilot-companion.mjs:1027` (`handleTaskWorker`): after the claim, `failWorkerJob` marks a job that is still
  `queued` as `failed`. So a check in the claim alone is not enough.

## Root Cause Hypothesis

As above. Confidence: high.

## Proposed Remediation

**Preferred**:

1. In the locked claim, before the status changes, call `assertSessionOpen(state, job.sessionId, Date.parse(job.createdAt))`. The time of
   the job, not of the worker, closes the gap above.
2. When it refuses, the claim leaves the job as it is. The job log gets one line with the reason; an error of that write is dropped.
   `runClaimedTask` returns `true` after a claim and `false` without one, also for a job that was cancelled or removed.
3. `handleTaskWorker` ends there with exit code 0 when nothing was claimed. It does not call `failWorkerJob`.

The job stays `queued` until the SessionEnd hook or a cancel removes it, as the issue asks. The check in `runTrackedJob` stays.

**Alternatives**: mark the job `cancelled`. The issue and the docs say that it stays unclaimed.

**Files likely to change**: `plugins/copilot/scripts/copilot-companion.mjs`, `tests/runtime-jobs.test.mjs`, `README.md` ("Differences
from the Codex plugin"), `plugins/copilot/CHANGELOG.md` and the version files (1.0.48, patch). `docs/architecture.md` is right as it is.

**Tests to add** in `tests/runtime-jobs.test.mjs`:

- A queued job whose session closed after the job was made, and before the worker starts: the worker ends with exit code 0, the job is
  still `queued` and not changed, also when it holds the pid of its worker, the log says why, Copilot was not started, and a cancel then
  works.
- The same with a log that cannot be written: exit code 0, and the job is still `queued`.
- A queued job of a session that closed before the job was made (a resumed session): the worker runs it.

## Risks & Considerations

- A closed session's job whose request is missing still ends as `failed`, as today: it can never run.
- A job that stays `queued` shows in the status until it is cancelled. That is what the docs say.

## Constitution Check

- I. Upstream parity: met. Upstream does not keep closed sessions. The README names the difference.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. Less can start than before.
- V. Cross-platform: met. The code is the same on each system.
- VI. Tested: met.

## Open Questions

None.
