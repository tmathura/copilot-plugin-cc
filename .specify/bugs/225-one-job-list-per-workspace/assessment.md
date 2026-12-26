# Bug Assessment: A folder that is opened by another name gets a second job list

- **Slug**: 225-one-job-list-per-workspace
- **Created**: 2026-12-25
- **Source**: pasted text (issue #225)
- **Verdict**: valid
- **Severity**: medium. Jobs seem to be missing, and a folder with a very long name cannot run a job.

## Report (summarized)

The name of the state folder has a readable part and a hash. The hash comes from the real path, but the readable part comes from the
path as given. For a folder outside git, a link or a short Windows name then gives a second state folder. The readable part also has
no length limit, so the system refuses the folder for a very long name. The same code was fixed in tmathura/antigravity-plugin-cc
(PR #14).

## Symptom

- A job that was started from a folder is not in the list when the same folder is opened by a link.
- In a folder with a name of about 239 characters or more, no job can be saved.

Expected: one workspace has one state folder, whatever name it is opened by. A very long folder name works.

## Reproduction

A script asks for the state folder of a folder outside git, of a junction to it, and of a folder with a name of 250 characters.

| Folder | State folder | Save |
| --- | --- | --- |
| `real` | `real-f131cd7c295bd2d1` | saved |
| `alias`, a junction to `real` | `alias-f131cd7c295bd2d1` | saved, in the second folder |
| a name of 250 characters | a name of 267 characters | `ENOENT` |

Reproduced on 2026-12-25 on Windows, on the code of version 1.0.38.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/state.mjs:75` (`resolveStateDir`): the readable part is `path.basename(workspaceRoot)`, the hash is made
  from `canonicalWorkspaceRoot`.

## Root Cause Hypothesis

As above. Confidence: high. In a git repo, git gives the real path, so most users have one folder already.

## Proposed Remediation

**Preferred**: change only `resolveStateDir` and the map of the roots in `lib/state.mjs`.

1. The readable part comes from the real path too, and is cut at 64 characters. The hash stays as it is, so it alone makes the name
   unique. For a folder that was opened by its real path, with a name of 64 characters or fewer, nothing changes.
2. Jobs of an older version are kept. When `<name>-<hash>` does not exist, the plugin looks in the `state` folder for a real folder (no
   link) whose name ends in `-<hash>`, and uses it. With more than one, the one with the whole real name wins, then the first by name.
   Nothing is moved, merged or deleted. When the new folder exists, it is used, and an older second folder stays on disk but is not
   listed.
3. The choice is made once for each data folder and workspace, and kept while the process runs. So a lock, the state and the job files
   of one update are always in the same folder, also when another process makes the new folder in the meantime.
4. A `state` folder that does not exist means a new workspace. Another error of the list comes out: a guess would start a second list.
5. The map of the roots then needs only the real path and the chosen folder.

**Alternatives**:

- Move the jobs of an old folder into the new one. Job files, patch folders and the paths of the logs in the state would have to
  change together, also while an older companion still runs. The gain is small: only folders outside git that were opened by two names
  have two lists.
- Ignore old folders and say so in the changelog. The issue allows it, but a user who always opens a link would lose the whole list.

**Files likely to change**: `plugins/copilot/scripts/lib/state.mjs`, `tests/state.test.mjs`, `README.md` ("Differences from the Codex
plugin"), `CHANGELOG.md` and the version files (1.0.40, patch).

**Tests to add** in `tests/state.test.mjs`:

- A folder and a link to it (a junction on Windows) have the same state folder, and a job saved through one is listed through the
  other.
- A folder with a name of 250 characters: a job is saved and read again, and the readable part has 64 characters.
- An old folder `<link name>-<hash>` with a job, and no new folder: the job is listed, a new job goes in the same folder, and no
  second folder is made.
- The new folder and an old folder both exist: the new one is used, and the old one is not changed.
- Two old folders, one with the whole real name of more than 64 characters and one with a link name: the first one is used.
  Two old folders with link names: the first by name is used.
- An old folder is in use, and the new folder appears while the lock is held: the update stays in the old folder.
- A folder with another hash, and a file or a link whose name ends in the hash, are not used.
- The list of the `state` folder fails with another error than "not found": the error comes out, and no folder is made.

The present tests stay as they are.

## Risks & Considerations

- Someone who used both names has two folders. The one of the real name is used from now on. The jobs of the other one stay on disk
  and are not listed, the review gate setting there does not count, and the end of a session does not stop its jobs. The
  changelog says so.
- The cut can leave a `-` or `.` at the end of the readable part; the hash follows it, so the name is valid on Windows.
- An older companion that still runs keeps its own folder until it ends. Its job can then be missing from the list once.

## Constitution Check

- I. Upstream parity: met. Upstream has the same defect in its own `resolveStateDir`; the README names the difference.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. Nothing is deleted or moved.
- V. Cross-platform: met. The junction test uses a directory link on macOS and Linux.
- VI. Tested: met.

## Open Questions

None.
