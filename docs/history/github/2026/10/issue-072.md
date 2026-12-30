---
kind: "issue"
number: 72
title: "Make two timing tests pass reliably on Windows"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-14T11:26:25Z"
updated_at: "2026-12-30T22:37:48Z"
closed_at: "2026-10-14T16:33:34Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/72"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,52]
---

# Issue #72: Make two timing tests pass reliably on Windows

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-14T11:26:25Z, https://github.com/tmathura/copilot-plugin-cc/issues/72

## Problem

Two tests fail now and then on the owner's Windows 11 machine, with no code change. Both were seen many
times during #69 (PR #71), which changed no code or test file. CI passes on Windows, macOS and Linux.

- `tests/runtime.test.mjs:2059`, "SessionEnd stops three running jobs within 5 s, also a Copilot whose
  companion is dead, and removes only those jobs". It asserts `Date.now() - started < 5000`. Failing
  runs took 5039 ms to 5144 ms, and a few took over 6000 ms. It failed in about one run of three, also
  with no other load on the machine.
- `tests/state.test.mjs:669`, "an unreadable reclaim lock beside a dead lock gives an error that names
  it". `deadPid()` (`tests/state.test.mjs:36`) runs `spawnSync(process.execPath, ["-e", ""]).pid` and
  takes that pid as dead. Windows can give the same pid to a new process at once, so the lock owner
  looks alive. The error is then "Timed out after 200 ms waiting for the state lock ... Process 8180
  holds the lock", not the expected reclaim message. It failed once and passed on rerun.

A flaky test hides real failures and makes the owner rerun the suite.

## Expected behaviour

Both tests pass on every run on Windows, macOS and Linux, and still test the behaviour they name.

## Solution requirements

- Find the cause of each failure before changing the test. If the code under test is slow or wrong,
  fix the code, not the test.
- Do not hide a timing problem with a sleep, a retry, or a much larger limit without a reason
  (`docs/conventions.md`).
- The `deadPid()` helper must give a pid that is not alive when the test uses it.
- Change only these tests and the code they show is wrong.

## Acceptance criteria

- [x] The cause of each failure is written in the PR.
- [x] `node --test tests/runtime.test.mjs` passes 20 runs in a row on Windows.
- [x] `node --test tests/state.test.mjs` passes 20 runs in a row on Windows.
- [x] `npm test` passes, and CI passes on Windows, macOS and Linux.

Scope, 2026-10-14: also the test "SessionEnd still closes the session and stops a job whose job file
cannot be written" (`tests/runtime.test.mjs:2216`). It fails about 1 run in 7 on Windows, also on
`main`, because its 1500 ms limit counts one real `taskkill` (750 to 1400 ms). The test now leaves
the stop's time out of the limit. The owner approved this.

Bug notes: .specify/bugs/072-timing-tests-pass-windows/

***

**Comment** by `tmathura`, 2026-10-14T19:19:46Z, https://github.com/tmathura/copilot-plugin-cc/issues/72#issuecomment-6176410402

Reported upstream: openai/codex-plugin-cc#815 (the one-after-another stops are part of that report)
