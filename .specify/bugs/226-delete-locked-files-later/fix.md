# Bug Fix: A locked file of a removed job stays for good

- **Slug**: 226-delete-locked-files-later
- **Fixed**: 2026-12-26
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

`state.json` now has a list `leftFiles` with the ids of removed jobs that may still have a file. Each update
with no deadline tries to delete those files again after its save. The update after that takes an id out of the list when
its files are gone. Patch release 1.0.59.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/state.mjs` | modified | `updateState` drops the ids whose files are gone, saves once, and then deletes the files of the ids that are left; with a deadline it keeps the older ids and does not touch or look at their files; `loadState` reads it; `removeFileIfExists` also removes a link whose target is gone |
| `tests/state.test.mjs` | tests added | thirteen tests, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `docs/operations.md` | modified | what `state.json` holds, and what happens to a patch folder that cannot be deleted |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.59 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.59 |

## Tests Added or Updated

All are in `tests/state.test.mjs`. No existing test changed.

- "a job file that is in use when its job is removed goes with a later update", and the same for a log and for a patch
  folder. Each also checks that an update still saves while the file stays in use.
- "the files of more than 50 removed jobs that were in use all go with a later update".
- "the files of a listed job and of a job in no list stay when left files are deleted".
- "a link in the place of a left file is removed, and its target stays". It also covers a link whose target is gone.
- "an entry of the left files that is not a plain id deletes nothing and is dropped".
- "an update that removes a job saves once, and the next one empties the list".
- "a save that fails deletes no file and keeps the old state, and the next updates delete the files and empty the list".
- "no file of an old id is deleted before the state is saved".
- "an update with no deadline looks for the files of old ids before mutate runs".
- "an update with a deadline saves once and leaves the files of an old id to the next update".
- "the files of a removed job go with a later update when the process stops right after the save".

The tests were written first, and each was seen to fail. The test with a deadline came with
the early review, and the last tests of the save came with review rounds 1 to 3.

## Local Verification

- `node --test tests/state.test.mjs` → 94 pass, 0 fail, 4 skipped
- `node --test tests/runtime-hooks.test.mjs` → 42 pass, 0 fail
- `node --test tests/job-control.test.mjs` → 10 pass, 0 fail
- `node --test tests/tracked-jobs.test.mjs` → 32 pass, 0 fail
- `node --test tests/state-modes.test.mjs` → 18 skipped (not for Windows)
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.59."
- `git diff --check` → exit 0
- The reproduction of the assessment, as a script: on the old code the job file is still there after a later update. On
  the new code it is gone.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- `removeJobFile` did the same as `removeFileIfExists`, so it was removed and its one call uses the
  other function.
- 2026-12-26, an early review: an update with a deadline does not try the ids that were in `leftFiles` before it, and
  makes no second save. The SessionEnd hook has only a few seconds, and it needs them to stop Copilot. The update still
  tries the files of the jobs that it removes itself. Their ids stay in the list until an update with no deadline.
- 2026-12-26, an early review: the second save gets one try. On Windows it tried a busy `state.json` again for up to 2
  seconds while it held the state lock, so a SessionEnd hook or a cancel had to wait. When the one try fails, a later
  update makes the list shorter.
- 2026-12-27, review round 1: there is no second save. When it failed on Windows because another program had its new temporary
  file open, that copy of the job list stayed for good. Now an update deletes the files of the old ids before its one save. That
  is safe, because no list names these jobs. The files of a job that the update removes itself still go after the save, and its
  id leaves the list with the next update. This replaces point 3 of the assessment, its test of a second save, and its note
  that an update saves twice.
- 2026-12-27, review round 2: no file is deleted before the save. Copilot can start in the same update, and its process number is
  only in that save. Slow deletes in between made the time longer in which a kill leaves a Copilot that no job names. Now the update
  only looks which ids still have a file, saves once, and deletes after it. The next update drops the ids whose files are gone.
  This replaces the order that round 1 chose.
- 2026-12-27, review round 3: an update with a deadline keeps the old ids without a look at the disk, because the SessionEnd hook needs
  its time to stop Copilot. In every other update, the look comes before the change of the state, which can start Copilot.

## Follow-ups

None.
