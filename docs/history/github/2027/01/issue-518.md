---
kind: "issue"
number: 518
title: "Stop two tests with a fixed time from failing on a slow computer"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2027-01-01T05:36:38Z"
updated_at: "2027-01-01T06:17:07Z"
closed_at: "2027-01-01T06:16:49Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/518"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,51]
---

# Issue #518: Stop two tests with a fixed time from failing on a slow computer

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-01T05:36:38Z, https://github.com/tmathura/copilot-plugin-cc/issues/518

## Problem

Two tests failed in one full `npm test` on Windows on 2027-01-01, on the commit of v1.0.68. The change under test was only the history export, so no code had changed. The computer was low on memory. The run took 429 s and had 1231 passes.

1. `tests/runtime-jobs.test.mjs:133`, "a worker runs a queued job of a resumed session, which closed before the job was made", failed with `Claude session resumed-session has ended. Start a new Copilot job from the current session.`

   The test closes the session with a time of 60 seconds ago, and then makes the job in the test process. `assertSessionOpen` in `plugins/copilot/scripts/lib/state.mjs` refuses a close that is later than the start of the process. When the test file already ran for more than 60 seconds, the close is later than that start. This was proven: with `process.uptime()` 61 seconds higher, the test fails each time. Without that, it passes.

2. `tests/runtime-gate-stop.test.mjs:65`, "a gate run past its limit blocks, stops the companion, Copilot and its child, and removes the patch folder", failed with `Condition not met within 8000 ms`.

   The run of the gate has a limit of 8 seconds, and the test waits the same 8 seconds for Copilot and its child to start. On a slow computer they can need longer. That is the likely cause. It was not proven. The test at line 104 waits in the same way, and the test at line 35 has the same limit.

Each of these failures stops a ticket or a history export that has nothing to do with it.

## Expected behaviour

The tests pass on a slow computer. They still fail when the plugin refuses a resumed session, or when a gate run past its limit leaves a process or a patch folder.

## Solution requirements

- Tests only. No change under `plugins/copilot/`.
- The time of the close is before the start of the test process, also when the test file runs for a long time.
- Look at each test in these two files with a fixed time that a slow computer can pass. Change only those that have the problem.
- No sleep and no retry in a test.

## Acceptance criteria

- [x] With `process.uptime()` 61 seconds higher, the test of the resumed session passes.
- [x] The gate tests do not fail when Copilot needs more than 8 seconds to start.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on both causes. The close of the resumed session is a fixed 60 seconds ago, but the plugin compares it with the start of the process. The gate tests use the same 8 seconds as the limit of the run and as the time that Copilot gets to start. All change tests only, and take the time of the close from the start of the process.
- Difference in the gate tests: Copilot CLI raises the limit from 8 to 30 seconds. Codex lets the test fire the limit itself, after the job names Copilot and its child runs. Taken: Codex's way. Copilot then gets 30 seconds to start, as in the other tests of the file, the tests get faster and not slower, and the real limit of 14 minutes is the one that is used.
- Taken from Codex: the whole-hook test also waits until Copilot and its child run. Before, it could check an empty list of processes. And the test "a companion's stop that hangs does not keep Copilot's stop from starting" gets a clock of its own, because it fails when the computer stands still for 400 ms.
- Refactor: three tests of `tests/runtime-gate-stop.test.mjs` wait for Copilot with the same lines. They and the whole-hook test use one helper for that.
- Taken from the plan review (Codex): the second SIGTERM is sent from the stop itself, while it runs, and not after a fixed time; the limit always fires at the end of a test, so a failed test leaves no run behind; the clock of the hanging stop has an upper bound.
- Rejected in the plan review (Codex): a start with no time limit (the 30 seconds only end a run that hangs); a check that the limit is 14 minutes (not part of this issue); new times in the PID reuse test (they are made right after the spawn).
- Constitution Check: I, II, III and IV are not relevant, because no file of the plugin changes. V is met: the tests run on Windows and Linux in CI, and the signal goes to the handlers of the same process, as before. VI is met: no test is dropped, and each changed test is shown to fail when the plugin is wrong.

Plan review: 1 round, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2027-01-01T05:42:45Z, https://github.com/tmathura/copilot-plugin-cc/issues/518#issuecomment-8274175831

Plan review round 1 (2027-01-01): Codex needs-attention, 7 findings; Copilot CLI approve

fixed: Codex: a second signal 300 ms after the limit can come after the cleanup, and the check of 15 seconds can fail after a pause

fixed: Codex: a failure before the limit fires leaves the run and its companion behind

fixed: Codex: the clock of the hanging stop needs an upper bound and a turn for the promises, and the proof with the changed wait must run on Windows

fixed: Codex: the Constitution Check does not name each principle

rejected: Codex: the wait of 30 seconds for Copilot is still a fixed time: by design: it only ends a run that hangs, the other tests of the file use the same value, and the issue asks for a start of more than 8 seconds

rejected: Codex: the test does not check that the limit is 14 minutes: out of scope: the tests on main do not check it either, and the issue does not ask for it

rejected: Codex: the PID reuse test can take its old times after the start of the stand-in: wrong: the list of records is made once, right after the spawn and with no wait between, so a pause would have to last 60 seconds there

loop ended: no finding changed a requirement or a contract
