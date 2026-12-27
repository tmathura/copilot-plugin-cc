# Bug Assessment: A locked file of a removed job stays for good

- **Slug**: 226-delete-locked-files-later
- **Created**: 2026-12-25
- **Source**: pasted text (issue #226)
- **Verdict**: valid
- **Severity**: medium. The files can hold prompts, answers and code.

## Report (summarized)

`updateState` takes an old job out of the list and then deletes its files. A file that cannot be deleted at that moment is never tried
again, because no list names it any more.

## Reproduction

Make the delete of a job file fail once, and remove the job from the list. After a later update, the file is still there (seen on
2026-12-22, from the issue).

## Suspected Code Paths

- `plugins/copilot/scripts/lib/state.mjs` (`updateState`): the empty `catch` after the three deletes.

## Root Cause Hypothesis

As above. Confidence: high.

## Proposed Remediation

**Preferred**: remember what is left. `state.json` gets a list `leftFiles` with the ids of removed jobs that still have a file.

1. The ids of the jobs that this update removes go into the list before the save. So a stop between the save and the delete loses
   nothing.
2. After the save, the update tries the three deletes for each id of the list. The paths come from the id. A log path that a removed job
   names is deleted in the update that removes it, as today. An id that is in the job list again is dropped with no delete.
3. When the list got shorter, the update saves once more, still under the lock. This save is best effort: when it fails, the first save
   counts, the update succeeds, and a later update tries again. A missing file counts as deleted.
4. An id is used only when it is a plain name, with no path part. Anything else in the list is dropped.

A file that is still locked does not fail the update, and its id stays in the list until the file is gone. The list has no limit: an id is
short, and many files that stay locked for ever are not expected. Only ids from this list are deleted, so a listed job or a job that is
being made keeps its files. A link in the place of one of the three is removed, not followed.

**Alternatives**: look through the `jobs` folder for files that no list names. That also finds files that are lost already, but a job that is
being made has files before it is in the list, so it needs an age rule.

**Files likely to change**: `plugins/copilot/scripts/lib/state.mjs`, `tests/state.test.mjs`, `README.md` ("Differences from the Codex
plugin"), `docs/operations.md` (what `state.json` holds), `CHANGELOG.md` and the version files (a patch release).

**Tests to add** in `tests/state.test.mjs`:

- A job file, a log and a patch folder that cannot be deleted once are gone after a later update, and the list is empty then. The same
  for the oldest of more than 50 ids.
- A file that stays locked: each update still saves.
- The files of a listed job, and the files of a job that is not in any list, stay.
- A link in the place of a patch folder is removed, and its target stays.
- An entry with a path in its id, or with another form, deletes nothing.
- The second save fails: the update still succeeds, and a later one finishes the work.
- A stop right after the first save: a later update finishes the work.

## Risks & Considerations

- An update that removes a job now saves twice. That is so for each new job once the list holds 50 finished jobs.
- An id is random and holds the time, so a new job never gets the id of an old one.
- A `jobs` folder that is itself a link is followed, as on `main`.
- Files that an older version left behind stay. They are not in the list.
- An older version of the plugin drops the list when it saves.

## Constitution Check

- I. Upstream parity: met. Upstream leaves such a file too; the README names the difference.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. Only files of jobs that this plugin removed are deleted, and no link is followed.
- V. Cross-platform: met. A locked file is mostly a Windows case; the code is the same on each system.
- VI. Tested: met. macOS is not tested: its CI job is paused by an earlier decision.

## Open Questions

None.
