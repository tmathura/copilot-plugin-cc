---
kind: "issue"
number: 224
title: "Free a state lock that another program holds for a moment on Windows"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T15:29:50Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/224"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,34]
---

# Issue #224: Free a state lock that another program holds for a moment on Windows

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-22T15:29:50Z, https://github.com/tmathura/copilot-plugin-cc/issues/224

## Problem

`releaseLock` (`plugins/copilot/scripts/lib/state.mjs:272`) reads and deletes the lock file once. On Windows, another program such as a virus scanner can hold the file for a moment. The delete then fails, and the lock stays behind with the id of a process that still runs. Every later update waits for it and fails until that process ends. `reclaimDeadLock` (line 293) has the same problem with the lock of an ended process.

Found in the code on 2026-12-22, not in a run. #125 is about another lock error.

Found while the same code was ported in tmathura/antigravity-plugin-cc (PR #14), where it is fixed. The code here is unchanged since `5fef77a` (version 1.0.26).

## Expected behaviour

A lock file that is busy for a moment is still freed, and a failed release does not turn a saved update into an error.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Try the release again for a short time (the port uses up to 250 ms).
- Keep a lock that could not be freed in memory, and try it again at the next update of the same process.
- In `reclaimDeadLock`, treat a busy file as "try again" until the normal lock time limit.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A test on Windows proves that a lock whose read or delete fails once is freed.
- [ ] A test proves that the lock of an ended process that is busy once is taken over.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
