---
kind: "issue"
number: 528
title: "Keep three tests with a fixed time limit from failing on a slow computer"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2027-01-01T11:37:10Z"
updated_at: "2027-01-01T17:13:28Z"
closed_at: "2027-01-01T17:13:16Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/528"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,48]
---

# Issue #528: Keep three tests with a fixed time limit from failing on a slow computer

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-01T11:37:10Z, https://github.com/tmathura/copilot-plugin-cc/issues/528

## Problem

Three tests have a fixed time limit that a slow computer does not keep. #518 did this for two other tests. On 2027-01-01, each one failed once in a full test run on Windows. The code under test was the same in each run:

- `tests/prompt-mode.test.mjs`, "a run that times out with part of a line kept keeps its timeout error". The run gets 500 ms. In this time a new Node process must start and write its first event. It did not, so the test got `[]` in place of `["a.one"]`.
- `tests/prompt-mode.test.mjs`, "a run with a failed result fails at a time limit that ends while another process holds the output open". Two programs must start and end within 8000 ms. They needed 8677 ms. Two more tests come from the same loop and have the same limit.
- `tests/history.test.mjs`, "a problem that check returns never holds sensitive text of a file". It ends with `check took too long`, because one call of `check` took more than 2000 ms. The whole test took 77 s in that run, and about 1 s alone.

Each test passes alone, and all of them passed in CI. A failed full run costs 8 to 13 minutes, and each ticket needs at least one that passes.

## Expected behaviour

These tests fail only when the code is wrong, not when the computer is slow.

## Solution requirements

- Each test still checks what it checks now: the first event is kept and the timeout error stays; a limit that ends while another process holds the output open gives the right result; a long row of marks or spaces does not make `check` slow.
- No sleep, and no second try that hides a failure.
- The tests of `prompt-mode` do not depend on how fast a process starts.
- The test of `check` still fails when `check` takes a time that grows with the square of the length of the text.
- No change in the plugin or in `scripts/history.mjs`.

## Acceptance criteria

- [x] The tests of `prompt-mode` pass when their stand-in processes need 10 seconds to start.
- [x] The test of `check` passes on a computer that is ten times slower, and fails with a slow pattern put back into `check`.
- [x] `npm test` passes on Windows and Linux.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on the causes: the limit of a run counts from the start of the process, and the test of `check` measures the clock on the wall. All change tests only, let the test end the limit when the programs are ready, and measure processor time in `tests/history.test.mjs`.
- Different: Codex and Copilot CLI use the mock timers of `node:test`. Claude holds only the one timer of the run limit, as #518 did for the gate. Codex names this as the simpler way. Taken: Claude's. The stop of a process and the waits of the test use `setTimeout` too, and they must run in real time.
- Different: Codex and Copilot CLI compare the processor time of a small and a large text. Claude keeps one limit of 2000 ms and makes the text longer. Taken: Claude's. The right code needs less than the smallest step of the clock on Windows, so a ratio has no meaning there.
- Taken from Codex: the test of a hanging Copilot at the end of the file, and order of events in place of a comparison of times. A new mode of the fake Copilot is not needed.
- Found by a trial with programs that need 10 seconds to start: two more tests with a wait of 10 seconds.
- From the plan review: the default wait of the file goes from 10 to 30 seconds, one test waits for the end of the output, and the long rows get 200,000 characters.
- Refactor: none.

Plan review: 1 rounds, Codex needs-attention, Copilot CLI needs-attention; exit: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2027-01-01T15:39:55Z, https://github.com/tmathura/copilot-plugin-cc/issues/528#issuecomment-8284560997

Plan review round 1 (2027-01-01): Codex needs-attention, 5 findings; Copilot CLI needs-attention, 2 findings

fixed: Codex: the SIGTERM test waits 10 seconds for the start of two programs, and Windows skips it, so the trial did not show it

rejected: Codex: the limit tests still fail when the child writes its result more than 9 seconds after Copilot has exited: rare case: the child runs already at that moment and writes after 100 ms, so this does not depend on the start of a program

fixed: Codex: the partial-line test still passes with only the guard in handleChunk taken out

fixed: Codex: the test reads the report of the companion at its exit, and the output can come later

fixed: Codex: with 100,000 spaces, a computer that is six times faster can miss a slow pattern

rejected: Codex: one limit of processor time does not prove how the time grows (part of the finding above): by design: the right code needs less than the smallest step of the clock on Windows, so a ratio of two sizes says nothing, and 200,000 spaces make each pattern with quadratic time slow

fixed: Copilot CLI: the wait for the child of the hanging Copilot can use the 10 second default

fixed: Copilot CLI: the partial-line test still passes with only the guard in handleChunk taken out

loop ended: no finding changed a requirement or a contract
