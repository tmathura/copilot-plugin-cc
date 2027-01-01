# Bug Assessment: The review gate stays alive when its review process cannot be stopped

- **Slug**: 527-end-gate-without-stopped-review
- **Created**: 2027-01-01
- **Source**: text of issue #527
- **Verdict**: valid
- **Severity**: low. It needs a stop and a cancel that both fail. Then Claude waits for the hook after the answer is there, up to 900 seconds. No data is lost. The fault was there from the start of the gate's own stop.

## Report (summarized)

The stop-time review gate starts a companion process for its review. On the time limit, or when the hook is stopped by a signal, the hook stops the
companion and cancels its job. When both fail, the hook gives its answer, but it stays alive until the companion ends or until Claude Code ends the hook.

## Symptom

The hook has printed its answer and does not end. It must end soon after the answer, also when the companion still runs.

## Reproduction

Done on commit f41a7e47, with the fake Copilot CLI of the tests, on Windows (Node 24) and on Linux (Node 22):

1. Run the whole hook as a process of its own, with the gate on and a Copilot that hangs.
2. Once Copilot runs, make each stop in the hook's process fail, as `breakStops` of the tests does. Then let the time limit end, or send SIGTERM to the
   handler of the hook.
3. The answer comes after about 10 ms, with the error of the stop and the one of the cancel. The hook was still alive 20 seconds later, when the trial ended
   it. This was so for the time limit and for the signal, on both systems.

## Suspected Code Paths

- `plugins/copilot/scripts/stop-review-gate-hook.mjs:runCompanionTask()`: the branch for the time limit and the signal collects the errors of the stop and
  of the cancel, and returns. The child and its three pipes stay open.
- `plugins/copilot/scripts/lib/prompt-mode.mjs:releaseChild()`: closes the pipes of a child and lets go of it. Three places there use it for a Copilot that
  cannot be stopped. It is not exported, and no module but the adapter `lib/copilot.mjs` may import this one (constitution, Principle III).

## Root Cause Hypothesis

Node does not end while a child process and its pipes are open. The hook never closes them after a failed stop. Confidence: high. With a call of
`releaseChild` at the end of that branch, the hook ended 3 to 7 ms after its answer in the same trial, on both systems.

## Proposed Remediation

**Preferred**: move `releaseChild` from `lib/prompt-mode.mjs` to `lib/process.mjs`, unchanged, and export it there. Call it in `runCompanionTask` after the
stop and the cancel, in the branch for the time limit and the signal. It is called each time, also when the stop worked: nobody reads the output of the companion after that, and on a child that has
ended the call does nothing. The answer and its errors do not change.

What happens to the companion then:

- On Linux and macOS it goes on without the hook, as its error text says ("could not be stopped"). When the hook could mark its job cancelled, the job keeps the
  process id, and the answer names `/copilot:cancel <job id>`, which can stop it later. When it could not (no saved job yet, or a job state that cannot be read or
  written), the answer names no command. When it writes its answer to the closed pipe, it ends with an error that nobody sees.
- On Windows it ends together with the hook, because Node ends its children that are not detached. This is so today too, when Claude Code ends the hook.

**Refactor that the fix needs**: the move. Principle III does not let the hook import `lib/prompt-mode.mjs`, and a copy is not allowed. The present callers
are the three places in `lib/prompt-mode.mjs`. They import it from `lib/process.mjs`, where that file gets `terminateProcessTree` already, and their
behaviour stays. The new caller is `runCompanionTask`, which also imports from `lib/process.mjs` already.

**A companion that has not read its prompt yet**: on Windows, Node waits for a child that has not read its input, also after `releaseChild`. The companion
reads the prompt right at its start. In a trial with the signal 0, 50 and 150 ms after the start, the hook ended 6 to 94 ms after its answer. So this
needs no more code.

**Alternatives**:

- Export the function from `lib/prompt-mode.mjs` and import it in the hook. Not taken: Principle III does not allow it.
- `process.exit()` after the answer. Not taken: it can cut off text that is not written yet, and it skips the removal of the patch folder when it comes too
  early.
- Close the pipes only when a stop failed. Not taken: it needs one more condition and gains nothing.
- A second copy of the code in the hook. Not taken: the issue asks for the code that is there.

**Files likely to change**:

- `plugins/copilot/scripts/lib/process.mjs`, `plugins/copilot/scripts/lib/prompt-mode.mjs`, `plugins/copilot/scripts/stop-review-gate-hook.mjs`
- `tests/runtime-gate-stop.test.mjs`
- `docs/operations.md` ("Review gate"), and the row of `README.md` in "Differences from the Codex plugin" that says how the gate stops its review
- the version (1.0.74) and `plugins/copilot/CHANGELOG.md`

**Tests to add or update**:

- One new test for the time limit and one for the signal. Each runs the whole hook as a process of its own, makes its stops fail once Copilot runs, and
  checks: the answer with both errors (for the signal: both errors on stderr, and the exit code 143), and that the hook ends by itself. The hook's
  process itself looks, in its `exit` event, if the companion is alive, and the test checks this on each system. On Linux and macOS the test also checks that
  the companion is alive after the end of the hook. On Windows it ends with the hook. Without the fix the hook does not end, and the test fails when it stops the hook after 20 seconds. That limit only ends a hook that
  hangs, so a slow computer does not fail the test.
- The test ends each process that it started, also when it fails.

The signal goes to the handler inside the hook's process (`process.emit`), because Windows has no SIGTERM that a process can handle.

The present tests of the gate do not change. Then `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` must pass.

## Risks & Considerations

- After a stop that worked, the last output of the companion is thrown away. The hook did not use it before either.
- The patch folder is removed after this step, as before. A companion that still runs can then miss a patch file. This is so today too.

## Open Questions

None.

## Constitution Check

- I. Upstream parity: met. The Codex gate runs its task with `spawnSync`, so it has no such open pipes, and this fix is for the plugin's own stop of the gate.
  The row of `README.md` on that stop gets the new behaviour.
- II. Only reviewed code: met. The code is in this repo already, and the normal review loops run.
- III. Copilot CLI through documented interfaces only: met. No Copilot call changes, and the hook does not import the transport helper: the function moves to
  `lib/process.mjs`.
- IV. Safe by default: met. No permission and no stored data changes.
- V. Cross-platform: met. The trial ran on Windows and on Linux. The hook ends soon on each system. What happens to the companion after that differs, and
  "Proposed Remediation" says how. macOS is not checked: its CI job is paused. It takes the same code path as Linux.
- VI. Tested: met by the plan. The proof is still to come: the tests above at the merge, and the release run on Windows before the release.

Mode: bug triage
