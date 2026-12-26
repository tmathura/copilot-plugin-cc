# Bug Assessment: A run hangs when a child of Copilot keeps its output open

- **Slug**: 305-end-run-with-open-output
- **Created**: 2026-12-26
- **Source**: pasted text (issue #305)
- **Verdict**: valid
- **Severity**: medium. The review or task stays `running` until the other process ends, and the time limit does not help.

## Report (summarized)

Copilot sends its result and exits, but a process that it started still runs and holds its output pipe. Node reports `exit`, not `close`.
The run waits for `close`, with no limit.

## Reproduction

A script with a stand-in for Copilot that sends a result, exits at once, and leaves a child with the pipe for 20 seconds. Grace time
1 second, time limit 6 seconds. On version 1.0.39 on Windows, the run ended after 20.1 seconds.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/prompt-mode.mjs`, `spawn()`: only `error` and `close` of the child end the run. `close` comes only when no
  process holds the pipe.
- the same file, `CopilotPromptModeClient.close()`: after the stop, it waits for that end with no limit.
- `plugins/copilot/scripts/lib/process.mjs`, `terminateProcessTree`: a process that is not found counts as stopped (`delivered: false`).

## Root Cause Hypothesis

The code takes the exit of Copilot as a promise that `close` will come. That is not so when another process holds the pipe. It happens
with and without a result, and also after a stop that did end Copilot, when a process outside its tree holds the pipe. Confidence: high.

## Proposed Remediation

**Preferred**: in `spawn()`, listen to the `exit` event of the child. It says that Copilot itself is gone. It starts a timer with the present
grace time (`resultGraceMs`, 5 seconds by default) plus 1 second. When `close` comes first, as in every normal run, `finish()` clears the
timer, and nothing changes. When the timer ends first, it calls `finish()` with the exit code and the signal of the event and no error, then
`releaseChild()`.

The extra second lets the grace timer of the result go first, also when the result is read just after the exit. That timer calls `close()`,
which on macOS and Linux still ends the other processes of the group, as on `main`.

The time limit of the run stays. When it fires after the exit of Copilot and there is a result with exit code 0, it does nothing. Without
this, a run that worked is reported as failed when its time limit falls into the wait. In every other case it does what it does now.

`close()` itself does not change, but its wait for the end of the run now has a limit in each case where Copilot is gone. So this fixes it for
every caller: the grace timer of the result, the time limit, a line that is not JSON, SIGTERM and SIGINT, and the end of each run. What
also stays:

- The result, the output that comes before the timer ends, and the error of the time limit or of a line that is not JSON.
- A Copilot that exits with no result, and with no time limit before the timer ends, gives the present error,
  `Copilot stopped before it sent a result (exit <n>)`.
- A stop that fails gives its present error.

**Alternatives**: a second limited wait in `close()` after each stop. It needs an own option, an own rule for the time limit, and an answer
for a stop with no exit, and it does not help a run with no result, because a review or task has no time limit. End the run at `exit` at
once: output that is still in the pipe would be lost. No stop in `close()` after the exit: on macOS and Linux, a stop still ends the other
processes of the group, and that would be lost.

**Files likely to change**: `plugins/copilot/scripts/lib/prompt-mode.mjs`, `tests/prompt-mode.test.mjs`, `tests/fake-copilot-fixture.mjs`,
one of the `tests/runtime-*.test.mjs` files, `docs/operations.md` (a point after the one on a session that ends: when another
process still holds the output of a Copilot that is gone, the plugin waits about 6 seconds for that output, and as long as a stop that
is already at work needs, and then ends the job), `plugins/copilot/CHANGELOG.md` and the version files (1.0.52, patch).

**Tests to add**, with a new behaviour of the fake Copilot. It starts a child with its output pipe, in a process group of its own, so that no
group stop reaches it, and exits. The child can write one more line a moment after that exit. Each test checks that the run ended within the times that
it sets, plus some room, and ends the child, also when the test fails.

In `tests/prompt-mode.test.mjs`, with a short grace time:

- With a result that the child writes just after the exit, and a stop that finds nothing (`terminateImpl` with `delivered: false`): the grace timer calls `close()`, which waits. The
  run and that `close()` end with that result, no error and exit code 0, after one stop.
- With no result: the run ends with the exit code of Copilot, and no stop was called.
- With no result and a time limit that ends during the wait: the run ends with the error of the time limit.
- With a result and a time limit that ends during the wait: the run has no error. A failed result keeps the error of the time limit, as on `main`.
- With a line that is not JSON: the run ends with the error of that line.
- A Copilot that hangs with no result, a time limit, and a stop that ends only Copilot while its child holds the pipe: the run ends with the
  error of the time limit.

With the companion, in a process of its own and with the usual times: `task` with a result and such a child prints the answer and ends
with 0 while the child still runs.

## Risks & Considerations

- The other process can still run after the run ended. Which processes the plugin stops does not change.
- Output that comes more than 6 seconds after the exit is not read, also a last line with no line end. A Copilot that is gone writes
  nothing more, and it ends each event with a line end.
- When Copilot exits some time after its result, the run ends up to 6 seconds after that exit, not after the result.
- When a result is read more than a second after the exit, macOS and Linux do not stop the other processes of the group. The text is in the
  pipe already at the exit, so it is read at once.
- A stop that gives no error while Copilot goes on running still waits for its exit, and a stop that fails after the exit still gives its
  error, both as on `main`.

## Constitution Check

- I. Upstream parity: met. `UPSTREAM.md` maps the upstream `app-server.mjs` to this file, but upstream keeps one long-running server and
  has no process for each run. So there is no upstream code to follow for this end of a run.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: met. The Copilot call does not change.
- IV. Safe by default: met. Which processes are stopped, and when, does not change.
- V. Cross-platform: met. The code is the same on each system.
- VI. Tested: met. macOS is not tested: its CI job is paused by an earlier decision.

## Open Questions

None.
