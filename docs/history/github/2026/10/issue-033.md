---
kind: "issue"
number: 33
title: "Create the state lock with its owner already written"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-11T22:01:57Z"
updated_at: "2026-10-13T19:51:04Z"
closed_at: "2026-10-12T17:51:19Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/33"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,37]
---

# Issue #33: Create the state lock with its owner already written

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-11T22:01:57Z, https://github.com/tmathura/copilot-plugin-cc/issues/33

## Problem

`tryCreateLock` in `plugins/copilot/scripts/lib/state.mjs` opens the lock file with `wx`, then writes the owner `{ pid, token }` in a second call. If the process is killed between the two calls, an empty lock stays behind. The code never reclaims a lock with no readable owner, because such a lock may still be in creation. So every later command that needs the state lock fails after 5 s with "The lock has no readable owner; if no Copilot companion is running, delete it and retry." The user must delete the file by hand. The same applies to the `.reclaim` lock, which uses the same function.

The SessionEnd hook can cause this: it sends SIGKILL to job companions after a shared wait (`session-lifecycle-hook.mjs`). A companion that is killed while it takes the lock leaves an empty lock.

Evidence: PR #32 CI, macOS, run 38178068886. The test "SessionEnd stops three running jobs within 5 s, also a Copilot whose companion is dead, and removes only those jobs" (`tests/runtime.test.mjs`) failed at its last `cancel`: "Timed out after 5000 ms waiting for the state lock …/state.json.lock. The state was not changed. The lock has no readable owner". A rerun of the same commit passed. It is the first failure of that test in the last 10 CI runs.

## Expected behaviour

A lock file never exists without a readable owner. A process killed at any point while it takes the lock leaves either no lock, or a lock that names its dead pid and is reclaimed as usual.

## Solution requirements

- In `tryCreateLock`, write the owner to a unique temporary file in the same folder, then `fs.linkSync` it to the lock name (fails with `EEXIST` if the lock exists, as `wx` does now), then remove the temporary file. Keep the Windows `EPERM` handling.
- A temporary file left by a killed process must not block anything. Remove stale ones or ignore them.
- Keep the "no readable owner" message and test for a lock that was damaged in another way.
- Add a test that a lock is never seen without an owner, and that a temporary file left behind does not block the next lock.
- Code under `plugins/copilot/`, so this is a patch release (1.0.2) with a `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] `tryCreateLock` creates the lock with its owner already in it.
- [ ] A leftover temporary file does not block or break a later lock.
- [ ] New tests cover both cases; `npm test` passes on Windows, macOS and Linux in CI.
- [ ] Version 1.0.2 with its `CHANGELOG.md` entry.

Bug notes: .specify/bugs/033-state-lock-owner-written/
