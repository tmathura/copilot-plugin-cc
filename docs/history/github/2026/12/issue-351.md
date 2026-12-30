---
kind: "issue"
number: 351
title: "Do not ask by process number whether a stopped program has ended"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-26T23:43:28Z"
updated_at: "2026-12-30T22:43:19Z"
closed_at: "2026-12-27T00:36:42Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/351"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,45]
---

# Issue #351: Do not ask by process number whether a stopped program has ended

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T23:43:28Z, https://github.com/tmathura/copilot-plugin-cc/issues/351

## Problem

The Windows CI job of PR #350 failed once in `tests/prompt-mode.test.mjs`, "a hanging Copilot that is stopped at its time limit ends the run while its child holds the output open". That PR changes only history files. The rerun of the same job passed ([run 52024273654](https://github.com/tmathura/copilot-plugin-cc/actions/runs/52024273654)).

The test asks `isAlive(client.proc.pid)` more than one second after the program has ended, and expects `false`. It got `true`. The run had seen the `exit` event of that program, because the test helper fails without it. Windows can give the number of an ended program to a new one, and the CI job starts many programs at that time. So the number most likely belonged to another program. The log does not prove this.

The plugin code did what it should: the run ended with its error, and the stop ran once.

## Expected behaviour

The three tests pass when the program has ended, also when another program has its number by then. They fail when the program still runs.

## Solution requirements

- Read the end of the program from the `exit` event that Node reports (`exitCode` or `signalCode` of the process object), and not from its number.
- Two more tests in the same file ask by number just after the end, "close kills a running process tree" and "a run that passes its time limit is stopped with an error". They get the same check.
- Leave the checks on the child of the program as they are: the tests have no process object for it.
- Change no plugin code.

## Acceptance criteria

- [x] The three tests no longer use the number of a program that has ended.
- [x] Each of the three tests still fails when the program is not stopped.
- [x] Only the test file changes.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: Windows can reuse a process number, so the three tests ask Node (`exitCode` or `signalCode`) and not the number. Only `tests/prompt-mode.test.mjs` changes, and the checks on children stay.
- Different: Codex prefers three checks written in place. Copilot and Claude add one small helper, `hasEnded`, that `stopIfRunning` uses too, so the check exists once.
- Taken from Copilot: the helper, and the look at whether the end of a run can come before the exit of the program.
- Not taken: a wait before the check (Copilot, only if needed). It is not needed: a run ends at `close` or after `exit`, and Node sets the values before both. A run that ends because the stop failed has no value set, and the test must fail then.
- Plan review: 1 round, Codex `needs-attention`, Copilot `approve`. Applied, both on the checks by hand: a stop that does nothing makes the tests hang, as on `main`, so the check looks at the new line itself, with a program that still runs, and it has a time limit; and the check says which line failed.
- Rejected: a limited wait in the three tests (Codex): a stop that does nothing hangs them on `main` too, and the issue asks only for another way to see the end.

loop ended: no finding changed a requirement or a contract
