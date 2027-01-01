---
kind: "issue"
number: 506
title: "Give a slow taskkill more time on Windows"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-31T21:49:54Z"
updated_at: "2027-01-01T11:37:20Z"
closed_at: "2027-01-01T11:34:03Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/506"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,56]
---

# Issue #506: Give a slow taskkill more time on Windows

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T21:49:54Z, https://github.com/tmathura/copilot-plugin-cc/issues/506

## Problem

On Windows the plugin stops a process with `taskkill` and gives it 5000 ms (`TASKKILL_TIMEOUT_MS` in `plugins/copilot/scripts/lib/process.mjs:26`). On a busy computer a `taskkill` that works can need longer. The plugin then reports a failed stop, for example in `/copilot:cancel`.

Measured on 2026-12-25 and 2026-12-26 on a Windows 11 PC with 32 processors, with one idle program for each call:

| Calls at the same time | Slowest call |
| --- | --- |
| 1 | 0.9 s |
| 8 | 1.3 s |
| 16 | 2.4 s |
| 32 | 4.1 s |
| 64 | 9.9 s |

## Expected behaviour

A `taskkill` that works but is slow stops the process and is not reported as a failure. A `taskkill` that really hangs still ends at a limit, with a clear error.

## Solution requirements

- Raise the limit once in the shared code. 10 seconds is too near to the slowest call above, so about 12 seconds fits.
- A caller with its own deadline, such as the session cleanup, keeps that deadline.
- Add up all waits of the review gate, `/copilot:cancel` and `/copilot:setup`. The longer limit must not make the gate pass the 900 seconds of its hook.
- Name the new limit where the docs name the old one.
- This changes the plugin, so it is a patch release.

## Acceptance criteria

- [x] A test shows that a `taskkill` that needs more than 5 seconds and then works counts as a stop. The test does not wait that long.
- [x] A test shows that a `taskkill` that hangs still ends with the clear error.
- [x] The bug notes hold the sum of the waits of the review gate.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

Blind plans: Codex and Copilot CLI, both on 2027-01-01.

- **They agree** with Claude's plan on the cause, on one change of the shared limit to 12 seconds, on callers that keep their own deadline, on tests with a stand-in that does not wait, on the docs and on the patch release.
- **They differ** on the sum of the waits of the review gate. Copilot CLI gets the same as Claude: 50 of the 60 seconds that the gate has left after its review. Codex also counts the short tries when another program holds a file, and wants the review of the gate to end 10 seconds earlier, after 830 seconds.
- **Taken from Codex:** the bug notes now count these tries too.
- **Taken after the plan review:** the review of the gate ends 20 seconds earlier, after 820 seconds. The gate then has 80 seconds for its stops, and with each wait at its full time it needs 68.5.
- **Refactor:** none.

Plan review: 2 rounds, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

Bug notes: .specify/bugs/506-slow-taskkill-more-time/

***

**Comment** by `tmathura`, 2027-01-01T09:54:21Z, https://github.com/tmathura/copilot-plugin-cc/issues/506#issuecomment-8278379507

Plan review round 1 (2027-01-01): Codex needs-attention, 2 findings; Copilot CLI needs-attention, 3 findings

fixed: Codex: with each wait at its full time, the review gate can pass the 900 seconds of its hook

fixed: Copilot CLI: the assessment accepts a cleanup of 68.5 seconds after a review of 840 seconds, which breaks the limit of the issue

fixed: Codex: the sums of cancel and setup leave out the file tries, and do not say which waits have no limit

fixed: Copilot CLI: the sum leaves out the node and npm checks of setup, which have no limit

rejected: Codex: the sum of 68.5 seconds leaves out the 8 seconds of the job file tries (part of the finding above): wrong: 50 + 8 + 10 + 0.5 is 68.5

rejected: Copilot CLI: setup adds the version check and the login check, although the login check does not run after a version check that was stopped: wrong: a version check that ends just before its limit and works is followed by the login check; the text now says so

***

**Comment** by `tmathura`, 2027-01-01T09:59:41Z, https://github.com/tmathura/copilot-plugin-cc/issues/506#issuecomment-8278463868

Plan review round 2 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI approve

fixed: Codex: the sum of setup leaves out the wait of up to 7 seconds for the last output after a stop

fixed: Codex: the Constitution Check does not say that the review of the gate ends earlier on macOS and Linux too

rejected: Codex: a preparation of the gate that takes longer than its whole review limit uses up the time for the stops: rare case: it needs over 13 minutes of git work before the review starts, and main has the same order

rejected: Codex: the message still says 14 minutes, although the review ends after 13 minutes and 40 seconds: wording only: the number is rounded, and the docs get the exact time

loop ended: no finding changed a requirement or a contract
