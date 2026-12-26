# Bug Fix: A volume without hard links gives a wrong lock error

- **Slug**: 125-name-volume-without-links
- **Fixed**: 2026-12-26
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

On Windows, when the lock link fails with `EPERM`, `EISDIR` or `ENOTSUP` two times in a row and no lock file is there, the
update now makes one test link to a name that nobody else uses. When that link works, the wait goes on as before. When it
fails, the update ends at once, and the error names the folder, the error of the system and what to do. Patch release
1.0.56.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/state.mjs` | modified | `tryLinkLock` tells its caller about an `EPERM`, `EISDIR` or `ENOTSUP`; `acquireStateLock` makes the test link; the notice at the top |
| `tests/state.test.mjs` | tests added | nine tests, see below |
| `docs/operations.md` | modified | the lock needs hard links, and what to move |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.56 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.56 |

## Tests Added or Updated

All are in `tests/state.test.mjs` and run on Windows only. No existing test changed.

- "a volume that refuses every hard link ends the update after one pause, and the error names the cause".
- The same test "with EISDIR" and "with ENOTSUP" in its name.
- "a volume that fails the test link with another error ends the update after one pause, and the error names the cause".
- "a lock name that Windows still deletes is waited for after one test link whose removal works", and the same test with
  a removal that fails.
- "a held lock that is gone a moment later starts no test link".
- "a dead lock whose name first gives EPERM is taken over with no test link".
- "EPERM while a live process holds the lock keeps the wait and its error".

The tests were written first, but the `EISDIR` and `ENOTSUP` tests came with the early review. Those two failed on the
first fix. The other two volume tests and the two tests of a name that Windows still deletes failed on the old code. The
last three pass before and after the fix: they hold what must not change.

## Local Verification

- `node --test tests/state.test.mjs` → 78 pass, 0 fail, 4 skipped (not for Windows)
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.56."
- `git diff --check` → exit 0
- A script with the reproduction of the assessment: the old code ends after 5071 ms and says to delete the lock. The new
  code ends after 101 ms and says that no hard link could be made in the state folder.
- All checks ran on Windows, with a replaced `fs.linkSync`. No real exFAT volume was used. The full `npm test` was not
  run in this step.

## Deviations from Assessment

- 2026-12-26, early review: the assessment names only `EPERM`. On a volume without hard links, such as exFAT or FAT32,
  Windows gives `ERROR_INVALID_FUNCTION`, and Node reports that as `EISDIR`. It reports `ERROR_NOT_SUPPORTED` as
  `ENOTSUP`. So the first fix did not show the clear error on a real exFAT volume. `tryLinkLock` now handles both codes in
  the same way as `EPERM`.
- 2026-12-26, early review: the assessment says to set `COPILOT_COMPANION_PLUGIN_DATA` for the commands. Inside Claude
  Code that does not work: the session start hook sets that variable to its own folder. `docs/operations.md` now says to
  move the plugin data folder of Claude Code, or the home folder when Claude Code gives none. That corrects the hooks and
  the commands.

## Follow-ups

None.
