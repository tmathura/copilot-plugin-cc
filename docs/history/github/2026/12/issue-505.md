---
kind: "issue"
number: 505
title: "Look twice before a missing pipe means an ended process"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-31T21:49:51Z"
updated_at: "2026-12-31T22:00:09Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/505"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,38]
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

- [ ] A test shows that one list that misses the pipe does not make a living process count as ended. The test fails before the fix.
- [ ] A test shows that a pipe that is missing in both lists counts as gone.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
