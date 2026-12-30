---
kind: "issue"
number: 305
title: "End a run when a child of Copilot keeps its output open"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-26T01:10:07Z"
updated_at: "2026-12-30T22:43:01Z"
closed_at: "2026-12-26T21:37:44Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/305"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,49]
---

# Issue #305: End a run when a child of Copilot keeps its output open

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T01:10:07Z, https://github.com/tmathura/copilot-plugin-cc/issues/305

## Problem

Copilot can send its result and exit while a process that it started still runs and holds its output pipe. Node then reports the exit of Copilot, but not `close`, which comes only when the pipe is closed. The run waits for `close` (`plugins/copilot/scripts/lib/prompt-mode.mjs`, `spawn`).

The grace time after the result (5 seconds) and the time limit of a run should end such a run. Both call `CopilotPromptModeClient.close()`. On Windows, `taskkill` finds no process with the pid of Copilot, so the stop counts as done (`delivered: false`). `close()` then waits for `exitPromise`, which only `close` of the child settles. So the review or task stays `running` until the other process ends.

Tried on version 1.0.39 on Windows, with a stand-in for Copilot that sends a result, exits at once, and leaves a child with the pipe for 20 seconds. The grace time was 1 second and the time limit 6 seconds. The run ended after 20.1 seconds.

Found by `code-review` in the early review of #220. #220 makes a Windows in another language take the same path, so this ticket comes before it.

## Expected behaviour

When Copilot has exited, the run ends at the latest after the grace time or the time limit, also when another process still holds its output pipe. The result and the output that came before stay.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Fix it in `CopilotPromptModeClient.close()`, for every caller: a stop that found no process must not wait for `close` with no limit.
- A run whose result says that it worked keeps its result and its exit status.
- A Copilot that still runs and cannot be stopped keeps its present error.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [x] A test proves that a run with a result ends soon after the grace time when Copilot has exited and a child of it holds the output pipe.
- [x] A test proves the same for the time limit of a run that gave no result, with the error of the time limit.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree on the cause: Node reports the exit of Copilot, but the run waits for `close`, which does not come while another process holds the pipe.
- They differ on the place. All three first changed `close()`: a limited wait, or an end when the exit was seen. The plan now has one timer that starts at the exit of Copilot (from Copilot's use of the `exit` event). It limits the wait of `close()` for every caller, and it also ends a run with no result, which has no time limit (Codex, plan review).
- Taken from the plan review: the time limit does nothing when a good result is there and Copilot is gone (Codex); the timer ends one second after the grace time, so the clean-up on macOS and Linux stays as it is (Codex); the child in the tests has a process group of its own, so that the tests show the bug on each system (Copilot); a test with the companion in a process of its own (Codex).
- Not taken: one limit for the stop and the wait together (Codex; each has its own); a last line with no line end (Codex, Copilot; it can be half an event); a stop that fails, or that began before the exit (Codex, Copilot; as on `main`); a result that is read more than a second after the exit, and a signal while a stop is at work (Codex; a stated limit, and as on `main`).
- Plan review: 7 rounds, the last one Codex `needs-attention`, Copilot `approve`. Rounds 1 to 4 made the plan larger, and rounds 5 to 7 made it small again.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/305-end-run-with-open-output/
