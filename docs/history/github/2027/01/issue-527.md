---
kind: "issue"
number: 527
title: "End the review gate when its review process cannot be stopped"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2027-01-01T11:37:07Z"
updated_at: "2027-01-01T23:22:45Z"
closed_at: "2027-01-01T23:14:48Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/527"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,52]
---

# Issue #527: End the review gate when its review process cannot be stopped

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-01T11:37:07Z, https://github.com/tmathura/copilot-plugin-cc/issues/527

## Problem

The stop-time review gate starts a companion process for its review. When the review runs out of time, the hook stops that process, cancels its job, and gives its answer ("block", with the reason).

When both the stop and the cancel fail, the companion still runs. `runCompanionTask` in `plugins/copilot/scripts/stop-review-gate-hook.mjs` then returns the errors, but it keeps the process and its three pipes open. Node does not exit while they are open. So the hook has given its answer, but it stays alive until the companion ends, or until Claude Code ends the hook at 900 seconds.

It is seen in a small program of the same form on Windows: a child that is not stopped kept its parent alive until the child ended, 6.5 seconds later. When the parent closed the pipes and let go of the child, it ended after 1 ms. In the same try, it did not help when the child had never read its input. No run of the real hook was seen to do this. A review of #506 found it in the code.

`releaseChild` in `plugins/copilot/scripts/lib/prompt-mode.mjs` does this already for a Copilot process that cannot be stopped.

## Expected behaviour

After the gate has given its answer, the hook ends soon, also when its review process cannot be stopped.

## Solution requirements

- After the stop and the cancel, the hook closes the pipes of a companion that still runs, and lets go of it.
- Use the code that is there (`releaseChild`) and do not write it a second time.
- The answer of the gate does not change, and it still names each failed stop.
- It also holds when the review was stopped by a signal.
- Patch release.

## Acceptance criteria

- [x] When the stop and the cancel both fail, the hook prints its answer with both errors, and its process ends within a few seconds while the companion still runs.
- [x] A test runs the hook as a process of its own and shows this. It fails without the fix, and it leaves no process behind.
- [x] The present tests of the gate pass with no change.

## Plan comparison

Codex and Copilot CLI each wrote a plan from the issue text alone.

- **Same in all plans:** use `releaseChild` of `lib/prompt-mode.mjs`, and call it in `runCompanionTask` after the stop and the cancel, in the branch for the time limit and the signal. Test the whole hook as a process of its own, for both cases, with stops that fail. Patch release 1.0.74.
- **From Codex:** the call has no condition, so it also runs when the stop worked. The test ends each process that it started, also when it fails.
- **From Copilot CLI:** `docs/operations.md` says that the hook ends and that the companion can stay. The gate row of `README.md` says it too.
- **Changed by the plan review:** all plans exported the function from `lib/prompt-mode.mjs`. The constitution (Principle III) lets only the adapter import that file. So the function moves to `lib/process.mjs`.
- **Seen in a trial on Windows and Linux:** without the fix the hook was still alive 20 seconds after its answer, and with the fix it ended after 3 to 7 ms. On Windows the companion ends together with the hook, because Node ends its children that are not detached. So the hook's own process checks, in its `exit` event, that the companion is alive. After that event, the test checks it on Linux and macOS only.
- **Dropped:** `process.exit()` after the answer (it can cut off text), and a second copy of the code that closes the pipes.
- **Refactor that the fix needs:** `releaseChild` moves, unchanged, from `lib/prompt-mode.mjs` to `lib/process.mjs`. Its three callers in `lib/prompt-mode.mjs` import it from there. The new caller is `runCompanionTask` in `stop-review-gate-hook.mjs`.

Plan review: 2 rounds, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

Bug notes: .specify/bugs/527-end-gate-without-stopped-review/

***

**Comment** by `tmathura`, 2027-01-01T20:11:22Z, https://github.com/tmathura/copilot-plugin-cc/issues/527#issuecomment-8289901455

Plan review round 1 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI approve

fixed: Codex: the hook may not import the transport helper lib/prompt-mode.mjs, because Principle III lets only the adapter do that

fixed: Codex: on Windows no check shows that the companion is alive when the hook ends, and the Constitution Check does not name this difference

rejected: Codex: a companion that has not read its prompt keeps the hook alive on Windows, also after the pipes are closed: rare case: the companion reads its prompt right at its start; with a signal 0, 50 and 150 ms after the start, the hook ended 6 to 94 ms after its answer

rejected: Codex: the test lets the hook take up to 20 seconds, which is more than a few seconds: by design: without the fix the hook never ends by itself in the test, and a shorter limit would fail on a slow computer with no fault in the code

***

**Comment** by `tmathura`, 2027-01-01T20:14:53Z, https://github.com/tmathura/copilot-plugin-cc/issues/527#issuecomment-8289968848

Plan review round 2 (2027-01-01): Codex needs-attention, 2 findings; Copilot CLI approve

fixed: Codex: the plan does not change the row of README.md that lists how the gate differs from Codex

fixed: Codex: the Constitution Check does not say that macOS is not checked, because its CI job is paused

loop ended: no finding changed a requirement or a contract
