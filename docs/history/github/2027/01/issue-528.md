---
kind: "issue"
number: 528
title: "Keep three tests with a fixed time limit from failing on a slow computer"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2027-01-01T11:37:10Z"
updated_at: "2027-01-01T11:37:11Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/528"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,36]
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

- [ ] The tests of `prompt-mode` pass when their stand-in processes need 10 seconds to start.
- [ ] The test of `check` passes on a computer that is ten times slower, and fails with a slow pattern put back into `check`.
- [ ] `npm test` passes on Windows and Linux.
