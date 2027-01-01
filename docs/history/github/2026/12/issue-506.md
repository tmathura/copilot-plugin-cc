---
kind: "issue"
number: 506
title: "Give a slow taskkill more time on Windows"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-31T21:49:54Z"
updated_at: "2026-12-31T22:00:09Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/506"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,41]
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

- [ ] A test shows that a `taskkill` that needs more than 5 seconds and then works counts as a stop. The test does not wait that long.
- [ ] A test shows that a `taskkill` that hangs still ends with the clear error.
- [ ] The bug notes hold the sum of the waits of the review gate.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
