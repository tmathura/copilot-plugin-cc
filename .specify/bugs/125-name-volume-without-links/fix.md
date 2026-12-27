# Bug Fix: A volume without hard links gives a wrong lock error

- **Slug**: 125-name-volume-without-links
- **Fixed**: 2026-12-26
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

On Windows, when the lock link fails with `EPERM` two times in a row and no lock file is there, the update now makes one
test link to a name that nobody else uses. When that link works, the wait goes on as before. When it fails, the update ends
at once, and the error names the folder, the error of the system and what to do. A lock link that fails with `EISDIR` or
`ENOTSUP` gives the same error at once, with no wait and no test link. Patch release 1.0.56.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/state.mjs` | modified | `tryLinkLock` tells its caller about an `EPERM`, and ends the update on `EISDIR` and `ENOTSUP`; `acquireStateLock` makes the test link; `noHardLinkError` holds the one error text; the notice at the top |
| `tests/state.test.mjs` | tests added | twelve tests, see below |
| `docs/operations.md` | modified | the lock needs hard links, and what to move |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.56 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.56 |

## Tests Added or Updated

All are in `tests/state.test.mjs` and run on Windows only. No existing test changed.

- "a volume that refuses every hard link ends the update after one pause, and the error names the cause".
- "a volume that refuses every hard link with EISDIR ends the update at once, and the error names the cause", the same test
  with `ENOTSUP`, and with `EISDIR` "when the time limit is already over".
- "a dead lock on a volume that refuses every link with EISDIR ends the update at once and stays", and the same test for
  "the link of the reclaim file".
- "a volume that fails the test link with another error ends the update after one pause, and the error names the cause".
- "a lock name that Windows still deletes is waited for after one test link whose removal works", and the same test with
  a removal that fails.
- "a held lock that is gone a moment later starts no test link".
- "a dead lock whose name first gives EPERM is taken over with no test link".
- "EPERM while a live process holds the lock keeps the wait and its error".

The tests were written first. The `EISDIR` and `ENOTSUP` tests came with the reviews, and each of them failed on the code
that the review read. The last three tests of the list pass before and after the fix: they hold what must not change.

## Local Verification

- `node --test tests/state.test.mjs` → 81 pass, 0 fail, 4 skipped (not for Windows)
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

- 2026-12-27, review round 1: the early review handled `EISDIR` and `ENOTSUP` like `EPERM`. That was wrong in three cases.
  With the lock file of an ended process on such a volume, for example in a copied state folder, each update waited 5
  seconds and said to try again. At the last try after the time limit, the old advice came back. When only the lock name
  gave the code, the update waited too. A file that is still being deleted gives only `EPERM`, so `tryLinkLock` now ends the
  update at once on the other two codes, also for the reclaim file.

## Follow-ups

None.
