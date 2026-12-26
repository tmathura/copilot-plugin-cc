# Bug Assessment: The review gate leaves a Copilot that its ended job still names

- **Slug**: 098-stop-kept-gate-copilot
- **Created**: 2026-12-25
- **Source**: pasted text (issue #98 and its comment by the owner)
- **Verdict**: valid
- **Severity**: medium. A Copilot runs on after the gate, until someone cancels it by hand.

## Report (summarized)

When the companion of the review gate ends by itself, the gate cancels its job only when the job is `running`. A job can also be `failed`
or `cancelled` and still name a Copilot that could not be stopped. The gate skips such a job.

## Reproduction

By reading: `cancelCompanionJob` (`plugins/copilot/scripts/stop-review-gate-hook.mjs:177`) looks for `running`, and for `failed` only after
a time limit or a signal. The new test shows it before the fix.

## Root Cause Hypothesis

As above. Confidence: high.

## Proposed Remediation

**Preferred**: the owner's comment on the issue gives it.

1. The search in `cancelCompanionJob` also takes a job for which `hasPendingStop` is true. `cancelJob` already stops the processes of
   such a job and keeps its status.
2. A job that is over with no pid is not taken, so there is no "nothing to cancel" error.
3. For such a job, the reason is "The stop-time review's job ended, but its Copilot still ran." The reason for a running job stays.

The branch for a time limit or a signal keeps its result: `overrideFailed` stays as it is.

**Files likely to change**: `plugins/copilot/scripts/stop-review-gate-hook.mjs`, `tests/runtime-gate-stop.test.mjs`,
`docs/operations.md`, `plugins/copilot/CHANGELOG.md` and the version files (1.0.47, patch).

**Tests to add** in `tests/runtime-gate-stop.test.mjs`:

- The companion ends by itself, its job is `failed` and names a live Copilot: after the gate, that process is gone, and the job is still
  `failed` with its first error and no Copilot pid.
- The same with a `cancelled` job.
- A `failed` job with no pid, and a companion that ends with an error and no JSON message, so that the gate shows its stderr: the job
  does not change, and neither the block reason nor stderr has "nothing to cancel".
- The stop fails again: the gate still blocks, and the job keeps its status, its first error and its pid, so a cancel can try again.

## Risks & Considerations

- After a time limit, a `cancelled` job with a pid left is now taken too. That is the same stop, and the job stays `cancelled`.

## Constitution Check

- I. Upstream parity: met. The gate's own job is part of this port.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. The gate tries once more to stop the Copilot. When that fails too, the job keeps the pid for a cancel.
- V. Cross-platform: met. `cancelJob` is used on each system already.
- VI. Tested: met. macOS is not tested: its CI job is paused by an earlier decision.

## Open Questions

None.
