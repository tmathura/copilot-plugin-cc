---
kind: "issue"
number: 505
title: "Look twice before a missing pipe means an ended process"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-31T21:49:51Z"
updated_at: "2027-01-01T04:07:18Z"
closed_at: "2027-01-01T04:00:05Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/505"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,51]
---

# Issue #505: Look twice before a missing pipe means an ended process

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T21:49:51Z, https://github.com/tmathura/copilot-plugin-cc/issues/505

## Problem

On Windows the plugin marks a process with a named pipe. `pipeExists` in `plugins/copilot/scripts/lib/process.mjs:237` reads the list of all pipes once, and a missing name counts as an ended process. While other programs start and stop, Windows can give a list that misses a pipe that exists.

Measured on 2026-12-26 on a Windows 11 PC, for 45 seconds, while about 24 programs started and stopped all the time:

| Look | Looks | Pipe missing | Still missing in a second look at once |
| --- | --- | --- | --- |
| At a pipe that was just made | 1155 | 13 | 0 |
| At 20 pipes that stayed open | 23100 | 1 | 0 |

So a cancel or a session end can take a running companion for ended and leave it running. The check of the owner of the state lock uses the same function. `openPipe` can also drop a good pipe and use the slower way.

## Expected behaviour

A pipe that exists is found, also while many programs start and stop. A process counts as ended only when its pipe is really gone.

## Solution requirements

- Fix it once in `pipeExists`, so that each caller gets it: when the name is missing, read the list once more at once.
- Do not connect to the pipe. A connect uses it up while its holder is busy.
- Add no wait, because the state lock and the `SessionEnd` cleanup have time limits.
- This changes the plugin, so it is a patch release.

## Acceptance criteria

- [x] A test shows that one list that misses the pipe does not make a living process count as ended. The test fails before the fix.
- [x] A test shows that a pipe that is missing in both lists counts as gone.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

Codex and Copilot CLI each wrote a plan from this issue alone.

- **Same in all three plans:** one list counts as proof that a pipe is gone. The fix is a second read at once in `pipeExists`, with no wait, no connect and no change in a caller. Tests with a stand-in for the list: missed once, missed twice, and there at once. Patch release 1.0.67.
- **Only in Claude's plan:** tests for `isKnownReuse` (the owner of the state lock) and for the pipe of a new child. The reason: each is a caller with its own damage, and the second one is the likely reason of a failed test run on 2027-01-01.
- **Taken from the others:** the check that a name in the first list costs no second read (both).
- **Refactor:** none.

Plan review: 1 round, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

Bug notes: .specify/bugs/505-look-twice-missing-pipe/

***

**Comment** by `tmathura`, 2027-01-01T03:33:23Z, https://github.com/tmathura/copilot-plugin-cc/issues/505#issuecomment-8272177374

Plan review round 1 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI approve

fixed: Codex: the failed test run does not prove a miss of the list, and the notes do not say that only a mark with no time of its save is refused at once

fixed: Codex: the notes do not say which tests fail before the fix

fixed: Codex: one measurement of the list is no proof that the time limits always hold

fixed: Codex: no test for a second read that fails, and the release run is not named

loop ended: no finding changed a requirement or a contract
