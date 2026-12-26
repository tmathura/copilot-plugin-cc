# Bug Fix: The review gate leaves a Copilot that its ended job still names

- **Slug**: 098-stop-kept-gate-copilot
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

When the companion of the review gate has ended, the gate now also takes its job when that job is `failed` or
`cancelled` and still names a process. It stops the process and keeps the status and the error of the job.
When the review run failed, the block reason then says that the process of the review no longer runs: "The gate checked
again: the review's process N no longer runs."

This stop can fail too. When the review run failed, the block reason then has the error of the stop after the other text.
It names the job and the `/copilot:cancel` command. This is also so when the companion gives a `failureMessage` in its JSON.
The job keeps the pid. Patch release 1.0.47.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/stop-review-gate-hook.mjs` | modified | `cancelCompanionJob` also takes a job with `hasPendingStop`, with its own reason; it returns a sentence when the process of such a job is gone; `runCompanionTask` gives that sentence, or the error of a failed stop, back in `stopNote`, and `runStopReview` adds it to the block reason of a failed run; the notice at the top |
| `tests/runtime-gate-stop.test.mjs` | tests added | seven tests, see below |
| `docs/operations.md` | modified | what the gate does with such a job, and what the block reason says |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.47 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.47 |

## Tests Added or Updated

All are in `tests/runtime-gate-stop.test.mjs`. No existing test changed.

- "a gate whose companion ended stops the Copilot that its failed job still names".
- "a gate whose companion ended stops the Copilot that its cancelled job still names".
- "a gate that stops the Copilot that its companion could not stop says so after the companion's message".
- "a gate that cannot stop the Copilot of its failed job blocks, and a cancel can still stop it".
- "a gate that cannot stop the Copilot of its failed job also gives the failure message of the companion".
- "a gate leaves a program alone that now has the pid of its failed job's Copilot".
- "a gate whose job failed and names no process does not try to cancel it".

The tests were written before the code that they check. On the old code the first, second and fourth failed. The fifth came
with the early review. It failed on the first version of this fix. The third came with review round 1. It failed before the
change of that round, and so did the new check of the block reason in the first two. The sixth came with review round 3. It
failed before the change of that round, and so did the new text of the sentence in the first three. The last one passes
before and after the fix, because it guards behaviour that stays.

On Windows, Copilot ends together with its companion. So in the first, second, fourth, fifth and sixth test, the test writes
the ended job itself, with another live process in the place of Copilot. The fifth then kills the first Copilot, so the
companion prints its JSON with a `failureMessage` and ends with 1. The other four kill the companion. In the third test,
the stops of the companion itself fail, so its own message says that Copilot could not be stopped. In the sixth test, the
saved mark is older than the live process, so the gate sees that the number now belongs to another program.

## Local Verification

- `node --test tests/runtime-gate-stop.test.mjs` → 12 pass, 0 fail, 1 skipped (not for Windows)
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.47."
- `git diff --check` → exit 0
- The case of the assessment, as a script, with a `failed` and a `cancelled` job: on the old code the process still runs
  after the gate. On the new code it is gone, and the job keeps its status and its first error.
- All these checks, also the version check and the script, ran again after review rounds 1, 2 and 3 and
  after PR review round 1, and passed.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- 2026-12-26, early review: one case was wrong in the first version of this fix. The companion printed a `failureMessage` in
  its JSON and ended with 1, and the gate could not stop Copilot either. The gate added the error of the stop to stderr, but
  it shows the JSON message in place of stderr. So the user did not see the job ID and the `/copilot:cancel` command. Now
  the block reason has both texts.
- 2026-12-26, review round 1: the companion can end with the message "Copilot (process N) could not be stopped". The gate
  then stopped that process, but the block reason still had only the old message. So the user looked for a process that was
  gone, or got an error from `/copilot:cancel`. Now `cancelCompanionJob` returns a sentence for this case, and the block
  reason has it after the message.
- 2026-12-26, review round 2: the sentence of round 1 said that no Copilot of this review still runs. That can be wrong. On
  Windows, the companion can end Copilot but not a child of it. The job then names a process that is gone, so the cancel
  succeeds while the child still runs. Now the sentence names only the process of the job and says that it no longer runs.
- 2026-12-26, review round 3: the sentence of round 2, "process N no longer runs", can be false. The number N can now belong
  to another program. The gate then leaves that program alone and clears the number, but a process N still runs. Now the
  sentence says that the review's process N no longer runs.
- 2026-12-26, PR review round 1: the assessment gave the job log the text "The stop-time review's job ended, but its Copilot
  still ran." That is false when the process was already gone, or when its number now belongs to another program. Now the
  text is "The stop-time review's job ended, but it still named a process." That is true in each case.

## Follow-ups

None.
