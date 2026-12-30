---
kind: "issue"
number: 117
title: "Free a reclaim lock whose owner is dead"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:13:07Z"
updated_at: "2026-10-27T04:36:55Z"
closed_at: "2026-10-27T04:36:55Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/117"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,56]
---

# Issue #117: Free a reclaim lock whose owner is dead

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:07Z, https://github.com/tmathura/copilot-plugin-cc/issues/117

## Problem

`reclaimDeadLock` (`plugins/copilot/scripts/lib/state.mjs:245-282`) frees a dead main lock through a second lock, `state.json.lock.reclaim`. When that reclaim file belongs to a dead process, the code throws "The state lock ... .reclaim belongs to process N, which is no longer running. Delete ... and retry" (lines 263-270). Nothing in the code ever frees it. The test "a reclaim lock whose owner is dead gives a clear error that names it" (`tests/state.test.mjs:659`) shows this is intended.

The reclaim file is held only between `tryLinkLock` (line 259) and `releaseLock` (line 280), but a cancel's `taskkill /F` or Claude's hook kill can land there. From then on, every time the main lock's owner is dead, every `updateState` throws: SessionEnd exits 1 and stops nothing, cancel fails, the worker's final write fails, until the user deletes the file by hand. The reclaim file holds the same `{pid, token}` as the main lock, so the dead-pid test already used for the main lock would clear it. Found by code review on 2026-10-21, from the code.

## Expected behaviour

A reclaim lock whose owner is dead is freed the same way as a dead main lock. No state update fails because of a lock that no live process holds.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- In `reclaimDeadLock`, when `tryLinkLock` fails and the reclaim file's owner is dead, remove the reclaim file and try once more, instead of throwing. Keep the error for a reclaim file that cannot be read.
- Change the test at `tests/state.test.mjs:659` to expect the recovery, and keep the unreadable-file test.
- `docs/operations.md` names the lock files and what to do when one is stuck; update it if it tells the user to delete the file.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A dead main lock beside a dead reclaim lock is freed, and `updateState` succeeds.
- [ ] An unreadable reclaim file still gives the error that names it.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

- Codex, Copilot and Claude first agreed on the issue's way: when the reclaim link fails and its
  owner is dead, remove the reclaim file after a token check and retry the link once.
- The plan review (Codex, round 1) showed that this breaks the lock's mutual exclusion: two
  reclaimers can both pass the check, the second removes the first one's live reclaim file, and both
  reclaim the main lock, so one can remove a main lock that a live process took since.
- The plan now goes past a dead reclaim lock instead of removing it: the next level is
  `state.json.lock.reclaim.<dead owner's token>`, every reclaimer walks the same chain, and only one
  can link its first free level. Round 2 (Codex, Copilot) showed that removing the passed dead
  levels lets a stalled reclaimer win an old level, so dead levels are never removed. Round 4
  (Copilot) showed a stale read (a live owner released its level and exited before the liveness
  check), so the winner reads every passed level again and backs off if one changed.
- Copilot suggested editing `specs/005-copilot-plugin-port/`; rejected, a merged spec folder is
  history.
- Plan review: 5 rounds with Codex and Copilot; both approve in round 5.

2026-10-27: scope: the dead reclaim file is not removed; the reclaim goes past it along a chain of
levels named by the dead owners' tokens. This meets the expected behaviour (no update fails because
of a lock no live process holds), while the literal "remove and retry" breaks the lock's mutual
exclusion (plan review). `docs/operations.md` names the files a killed process leaves.

Bug notes: .specify/bugs/117-free-dead-reclaim-lock/
