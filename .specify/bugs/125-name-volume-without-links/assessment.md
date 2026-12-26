# Bug Assessment: A volume without hard links gives a wrong lock error

- **Slug**: 125-name-volume-without-links
- **Created**: 2026-12-25
- **Source**: pasted text (issue #125)
- **Verdict**: valid
- **Severity**: low. It shows only when the state folder is on a volume such as exFAT or a shared folder of a virtual machine. There, no
  command works, and the error names the wrong cause.

## Report (summarized)

The state lock is a hard link. On Windows, a volume with no hard links answers `EPERM`. The plugin reads that as "another process still
deletes the lock", tries for 5 seconds, and then asks the user to delete a lock file that does not exist.

## Reproduction

A test makes `fs.linkSync` throw `EPERM` each time, with no lock file. The update ends after 5 seconds with the wrong text.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/state.mjs` (`tryLinkLock`): `EPERM` on Windows always means "try again".

## Root Cause Hypothesis

As above. Confidence: high from the code. No real exFAT volume was used.

## Proposed Remediation

**Preferred**: ask the volume itself. When `linkSync` fails with `EPERM` on Windows and no lock file is there, `acquireStateLock` waits
one normal pause (25 ms) and tries again. When that try fails in the same way, it links its own owner file to a second name that nobody
else uses, and removes that link again.

- The second link works: the volume has hard links, so another process still deletes the old lock. The wait goes on as today, with no
  other test in this update.
- It fails, with any error: the update ends at once. The error says that no hard link could be made in the state folder, names the folder
  and the error of the system, and says to move the state to a folder on a volume that allows hard links (`docs/configuration.md`).

`EEXIST` never starts this test: it is a lock that somebody holds. A wait for a dead owner's lock keeps its rules too.

`docs/operations.md` says what to move: `COPILOT_COMPANION_PLUGIN_DATA` for the commands, and the plugin data folder of Claude Code, or
the home folder, for the hooks, which do not read that variable.

**Alternatives**:

- Count the tries with no lock file, and end after a few. A lock file that Windows still deletes also looks absent, and that can last as
  long as another program holds it. So a count can end a wait that works today.
- A lock that needs no hard link. That is a second lock method to keep right. The issue allows the plain error.

**Files likely to change**: `plugins/copilot/scripts/lib/state.mjs`, `tests/state.test.mjs`, `docs/operations.md`, `README.md`
("Differences from the Codex plugin"), `CHANGELOG.md` and the version files (a patch release).

**Tests to add** in `tests/state.test.mjs` (Windows only, like the present `EPERM` tests, with the clock and the pause replaced where a
count matters):

- `linkSync` always fails with `EPERM`, and there is no lock file: one pause, one test link, then the error with the folder, the cause and
  the step. The state is not changed and no extra file stays.
- The test link fails with another error (`EIO`): the error names it.
- `linkSync` fails with `EPERM` for the lock name only, three times, with no lock file: one test link, which is removed, and the update is
  saved. The same when the removal of the test link fails; a later update works too.
- `EEXIST`, and the lock file is gone a moment later: no test link.
- `EPERM` first, while the lock file of a dead owner is there: the lock is taken over, with no test link.
- `EPERM` while a live process holds the lock file: the wait and the error text are as today.

## Risks & Considerations

- On macOS and Linux nothing changes: there, `EPERM` already comes out at once with the text of the system.
- An error of the removal of the second link is dropped. The leftover file has a unique name and blocks nothing.

## Constitution Check

- I. Upstream parity: met. Upstream has no state lock; the README names it.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. No lock is removed.
- V. Cross-platform: met. The change is for Windows only, where the wrong reading is.
- VI. Tested: met. macOS is not tested: its CI job is paused by an earlier decision.

## Open Questions

None.
