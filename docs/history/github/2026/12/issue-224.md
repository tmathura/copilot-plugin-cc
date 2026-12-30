---
kind: "issue"
number: 224
title: "Free a state lock that another program holds for a moment on Windows"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T15:29:50Z"
updated_at: "2026-12-30T22:42:09Z"
closed_at: "2026-12-26T00:38:44Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/224"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,47]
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

- [x] A test on Windows proves that a lock whose read or delete fails once is freed.
- [x] A test proves that the lock of an ended process that is busy once is taken over.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: the release tries again for up to 250 ms and reads the token before each try; a failed release does not hide a saved update; the lock file and its token stay in memory and are tried at the next update; a busy delete of a dead lock goes back to the wait loop until its time limit.
- Taken from Codex: the reclaim locks are kept in memory too. One map holds both kinds.
- Taken from the plan review: a read error is not the same as a lock with no owner (Codex); the retries stop at the time limit of the caller, and the locks in memory get one try in each turn, not 250 ms each (Codex, Copilot); tests for a dead lock that stays busy and for another error (Codex).
- Not taken: only the present retry of 2 seconds (a lock that is held for longer would still block); a timer that frees the lock later.
- Plan review: 1 round, Codex and Copilot `needs-attention`. All findings are applied but one: Codex asks for a more exact text on the history of the code; the assessment does not hold that sentence.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/224-free-busy-state-lock/
