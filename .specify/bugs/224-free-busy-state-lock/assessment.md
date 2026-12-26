# Bug Assessment: A state lock that another program holds for a moment stays behind

- **Slug**: 224-free-busy-state-lock
- **Created**: 2026-12-25
- **Source**: pasted text (issue #224)
- **Verdict**: valid
- **Severity**: high. One failed delete can make every later update of the job state fail until the process ends.

## Report (summarized)

On Windows, another program, such as a virus scanner, can hold the lock file of the job state for a moment. `releaseLock` reads
and deletes the file once. When that fails, the lock stays, with the id of a process that still runs. Every later update then
waits for it and fails. `reclaimDeadLock` has the same problem with the lock of an ended process. The same code was fixed in
tmathura/antigravity-plugin-cc (PR #14).

## Symptom

- A saved update gives an error, because its lock could not be deleted.
- Each later update in the same workspace fails with `Timed out after 5000 ms waiting for the state lock`.

Expected: a lock file that is busy for a moment is still freed, and a failed release does not turn a saved update into an error.

## Reproduction

A script replaces `fs.rmSync` or `fs.readFileSync` for the lock file, so that it fails with `EBUSY`, and then runs `updateState`.

| Case | Result |
| --- | --- |
| Release, the delete is busy once | the update is saved but throws `EBUSY`; the lock stays; the next update times out |
| Release, the read is busy once | no error; the lock stays; the next update times out |
| Release, the delete is busy for long | as in the first case |
| Lock of an ended process, the delete is busy once | the update throws `EBUSY` and changes nothing |

Reproduced on 2026-12-25 on Windows, on the code of version 1.0.38.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/state.mjs:307` (`releaseLock`): one read and one delete. `readLockOwner` (line 256) gives `null` for
  a file that is busy, as for a file that is gone.
- `plugins/copilot/scripts/lib/state.mjs:540` (`updateState`): the release is in a `finally`, so its error replaces the result.
- `plugins/copilot/scripts/lib/state.mjs:361` (`reclaimDeadLock`): the delete of the dead lock throws out of the wait loop.

## Root Cause Hypothesis

The state and job files get a retry on Windows (`retryOnWindows`), but the lock files do not. Confidence: high.

## Proposed Remediation

**Preferred**: change only the lock code in `lib/state.mjs`.

1. `releaseLock` never throws. It tries to read the token and delete the file for up to 250 ms (`retryOnWindows` with an earlier
   deadline). Each try reads the token again, so a lock with another token is never deleted. The outcomes of a read:
   - the file is gone, holds another token, or holds text that names no owner: there is nothing to release;
   - any error of the read or the delete other than "gone": the release failed. On Windows, a busy file is tried again first.
2. A caller's deadline cuts the 250 ms: the deadline of the update (`options.deadline`, which the SessionEnd hook gives) for the
   state lock, and the earlier one of that and the deadline of the lock wait for a reclaim lock.
3. When a release failed, the lock file and its token stay in a map in memory (`unreleasedLocks`).
4. `acquireStateLock` makes one try, with no wait, for each entry of that map in each turn of its wait loop, before it tries to take
   the lock. So the next update of the same process frees the lock as soon as the other program lets go, inside the normal lock
   time limit.
5. The reclaim locks go through the same `releaseLock`, so they get the same retry and the same map.
6. `reclaimDeadLock`: when only the delete of the dead state lock is busy on Windows, it frees its reclaim lock and returns. The wait
   loop then tries again until its deadline. Another error, and any error on macOS and Linux, comes out as today.

When the process ends with a lock in its map, the lock names an ended process, and the next process takes it over, as today.

**Alternatives**:

- Only a retry of 2 seconds, as for the state file: a lock that is held for longer still blocks every later update.
- A timer that frees the lock later: it could run between two updates, but the workers block on synchronous code, and it would keep
  a command alive. The issue asks for the next update.

**Files likely to change**: `plugins/copilot/scripts/lib/state.mjs`, `tests/state.test.mjs`, `README.md` ("Differences from the Codex
plugin"), `CHANGELOG.md` and the version files (1.0.39, patch).

**Tests to add** in `tests/state.test.mjs` (those with a busy file only on Windows, because only there a busy file is tried again):

- The read of the lock is busy once at the release, and in another case the delete: the update is saved, there is no error, and the
  lock is gone.
- The delete, and in another case the read, is busy for longer than 250 ms: the update returns its state with no error. The lock
  stays. The next update of the same process, with a file that is busy for a few more tries, succeeds and leaves no lock.
- The delete of the lock of an ended process is busy once: the update succeeds, and no lock or reclaim lock is left. The same when
  the delete of the reclaim lock is busy for longer than 250 ms: the next update frees it.
- The delete of the lock of an ended process stays busy: the update ends with the normal timeout error at its time limit. The state
  and the dead lock are as before, and the reclaim lock is gone.
- Locks in the map stay busy, and the update has a short time limit: it ends at that limit, not 250 ms later for each lock.
- On every system: the delete of a dead lock fails for another reason: that error comes out, and the reclaim lock is gone.
- On every system: a release that fails for another reason does not hide the error of a failed update, and does not turn a saved
  update into an error.
- On every system: a lock in the map that now holds another token is not deleted.

The present tests stay as they are.

## Risks & Considerations

- An update can end up to 250 ms later when another program holds the lock file. A second lock in the map adds one read for each
  turn of the wait.
- Another process still waits when the lock stays and the first process makes no further update. It then gets the timeout message with
  the id of that process, as today.
- On macOS and Linux a failed delete, for example in a folder that became read-only, no longer gives an error for a saved update. The
  next update fails with its own error.

## Constitution Check

- I. Upstream parity: met. The README names the difference; upstream has no state lock.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. A lock is deleted only when it holds the token of this process.
- V. Cross-platform: met. The retry runs on Windows only, as for the state file.
- VI. Tested: met.

## Open Questions

None.
