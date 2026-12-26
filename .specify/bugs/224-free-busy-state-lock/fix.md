# Bug Fix: A state lock that another program holds for a moment stays behind

- **Slug**: 224-free-busy-state-lock
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

On Windows, the release of a lock now tries a busy file again for up to 250 ms, and it never throws. A lock that
still could not be freed is kept in memory, and the next update of the same process frees it. A dead lock that is busy
is tried again until the time limit of the lock wait. At that limit, the update tries one last time to take the lock
before it gives the timeout error. Patch release 1.0.39.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/state.mjs` | modified | only the lock code: `releaseLock`, `reclaimDeadLock`, `acquireStateLock`, the new map `unreleasedLocks`; `parseLockOwner` is split from `readLockOwner`, so that the release sees the error of the read |
| `tests/state.test.mjs` | tests added | twelve tests, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.39 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.39 |

## Tests Added or Updated

All are in `tests/state.test.mjs`. No existing test changed.

Only on Windows:

- "a lock whose read is busy once at the release is freed", and the same for the delete.
- "a lock whose read stays busy at the release is freed by the next update", and the same for the delete.
- "a dead lock whose delete is busy once is still taken over".
- "a reclaim lock whose delete stays busy is freed by the next update".
- "a dead lock whose delete stays busy gives the timeout error and changes nothing".
- "locks that stay busy do not make an update pass its time limit": it uses a clock that only the waits move. It also
  checks that a release does not wait past the caller's deadline.
- "a dead lock is taken over when the release of the reclaim lock uses up the lock time": it uses the same clock.

On every system:

- "a dead lock that cannot be deleted for another reason gives that error, and no reclaim lock stays".
- "a release that fails for another reason hides neither a saved update nor the error of a failed one".
- "a lock that could not be released is not deleted when it holds another token since".

The tests were written first. Eleven came with the first fix, and ten of them failed on the old code. The one on a dead
lock that cannot be deleted for another reason passes before and after the fix, because that behaviour does not change.
The twelfth, on the lock time that is used up, came with review round 1. It failed on the code of the first fix.

## Local Verification

After review round 1 (2026-12-26):

- `node --test tests/state.test.mjs` → 57 pass, 0 fail, 3 skipped (not for Windows)
- `npm run build` → exit 0

After the first fix (2026-12-25):

- `node --test tests/runtime-hooks.test.mjs` → 29 pass, 0 fail
- `npm run check-version` → exit 0, "All version metadata matches 1.0.39."
- The script of the assessment: every update is saved with no error. Only the lock whose delete stays busy is left, and
  the next update frees it.

All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in these steps.

## Deviations from Assessment

- 2026-12-26, review round 1: the assessment does not have the last try at the time limit. An update could delete a dead
  lock and then use up its lock time on the busy reclaim lock. It then gave the timeout error, although the state lock
  was free. `acquireStateLock` now tries to take the lock one last time before it gives that error.

## Follow-ups

None.
