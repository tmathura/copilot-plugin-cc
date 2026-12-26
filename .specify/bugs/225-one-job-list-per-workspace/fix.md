# Bug Fix: A folder that is opened by another name gets a second job list

- **Slug**: 225-one-job-list-per-workspace
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The readable part of the name of a state folder now comes from the real path, and is cut at 64 characters. A folder
is in use when it holds a job, when its review gate is on, or when its state file cannot be read. When the new folder is
not in use, the plugin uses a folder of an older version with the same hash that is. When none is in use, the new folder
is used if it exists, then an older one. The choice is kept while the process runs. Patch release 1.0.40.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/state.mjs` | modified | `resolveStateDir`, the new functions `findStateDir`, `isStateDirInUse` and `readStateFile` (taken out of `loadState`), and the new map `stateDirs`; the map of the roots now holds only the real path |
| `tests/state.test.mjs` | tests added | seventeen tests, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `docs/configuration.md`, `docs/operations.md` | modified | how the state folder is named, and which one is used when there are two |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.40 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.40 |

## Tests Added or Updated

All are in `tests/state.test.mjs`. No existing test changed.

- "a folder and a link to it have one state folder and one job list".
- "a folder with a name of 250 characters can save a job".
- "the state folder that an older version named after a link stays in use".
- "the state folder of the real name wins over an older one, which is not changed".
- "an older state folder with a job wins over one of the real name that has only a closed session".
- "an older state folder with the review gate on and no job wins over an empty one of the real name".
- "of two older state folders with link names, an empty first one does not win over one with a job".
- "a damaged state file of the real name is reported, also when an older state folder has a job".
- "the state folder of the real name is used when it and an older one are both empty".
- "of two older state folders, the one with the whole real name is used".
- "of two older state folders with link names, the first by name is used".
- "an update stays in the older state folder when the new one appears while it holds the lock".
- "the new state folder wins when it appears just before the list is read".
- "a folder with another hash, and a file or a link that ends in the hash, are not used as the state folder".
- "an error of the list of state folders comes out, and no folder is made".
- "an error of the list of state folders comes out when the one of the real name is empty, and nothing changes".
- "the state folders are not listed when the one of the real name holds a job".

The tests were written first. Nine of them came with the first fix. On the old code seven of these failed. The one on the
whole real name and the one on another hash, a file or a link pass before and after the fix: the old code never looked for
another folder. The tenth, on the new folder that appears just before the list is read, came with the early review. It
failed on the code of the first fix.

The five tests on empty and damaged folders came with code review round 1. Three of them failed on the code before that
change. The one on the damaged file and the one on two empty folders pass before and after it: they guard what must stay.
The last two in the list came after that change and passed at once: they guard rules that the code already had.

## Local Verification

These ran on 2026-12-26, after the change of code review round 1:

- `node --test tests/state.test.mjs` → 74 pass, 0 fail, 3 skipped (not for Windows)
- `node --test tests/state.test.mjs tests/state-modes.test.mjs tests/runtime-hooks.test.mjs tests/job-control.test.mjs
  tests/tracked-jobs.test.mjs` → 153 pass, 0 fail, 21 skipped (not for Windows)
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.40."
- `git diff --check` → exit 0
- A script for the finding: a session that ran no job ends in the real folder, and the folder of a link name holds a job
  and has the review gate on. The job is listed and the gate is on.

The script of the assessment ran on 2026-12-25, before that change, and not again: the folder and the junction to it have
the same state folder. The folder with a name of 250 characters has a state folder with a name of 81 characters, and its
job is saved.

All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- The assessment does not list `docs/configuration.md` and `docs/operations.md`. They say how the state folder is named
  and that a workspace has one, so they changed too.
- The map of the roots holds only the real path. The chosen folder is in a second map, because the choice also depends
  on the data folder.
- 2026-12-26, early review: the new folder can appear after the check that it does not exist, and before the list is read.
  For a workspace name of more than 64 characters, an older folder then won, and later processes used the new one. Now
  the new name wins when it is in the list. The whole real name comes next, then the first by name.
- 2026-12-26, code review round 1: the assessment said that the folder of the real name always wins. Now an empty one does
  not win over one that holds a job or has the review gate on. The end of a session writes a state file also when it ran
  no job. So a user who works through a link often has an empty folder of the real name. The jobs were then missing from
  the list, a cancel did not find them, and the review gate was off with no message. The order of the names stays, and the
  retries of all these reads together stop after 500 ms, because the hook at the end of a session has little time.

## Follow-ups

None.
