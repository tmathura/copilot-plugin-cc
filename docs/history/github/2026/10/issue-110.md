---
kind: "issue"
number: 110
title: "Skip untracked files behind a directory junction on Windows"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:12:44Z"
updated_at: "2026-12-30T22:38:37Z"
closed_at: "2026-10-27T14:45:30Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/110"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,59]
---

# Issue #110: Skip untracked files behind a directory junction on Windows

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:12:44Z, https://github.com/tmathura/copilot-plugin-cc/issues/110

## Problem

On Windows, a review reads a file that lies outside the repo when a directory junction inside the repo points at it. `formatUntrackedFile` (`plugins/copilot/scripts/lib/git.mjs:228-259`) runs `lstat` on the leaf path only (line 234). Git for Windows descends into a junction and lists `linkdir/key.txt` as untracked. The leaf is a plain file, so its content is inlined into the prompt and into `untracked.md`.

Reproduced on 2026-10-21 (main at 960d3c1): a repo with `mklink /J linkdir ..\outside`, where `outside\key.txt` holds `SECRET_OUTSIDE_MARKER`. `getWorkingTreeState().untracked` is `["linkdir/key.txt"]`, and `collectReviewContext().content.includes("SECRET_OUTSIDE_MARKER")` is `true`. A junction needs no privilege to create.

The README ("Differences from the Codex plugin", lines 287-288) and the header comment of `git.mjs` say a review never reads the target of an untracked link. That is false on Windows. On macOS and Linux git does not descend into a symlinked directory, so those are safe. `tests/git.test.mjs:361` covers a file link only.

## Expected behaviour

A review never reads a file whose real path is outside the repo root, on every platform. Such a file is shown as `(skipped: symlink)` or an equivalent note, as a file link is today.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- In `formatUntrackedFile`, compare `fs.realpathSync.native(absolutePath)` with the real repo root, or `lstat` every path component, and skip a file that resolves outside the root. Keep the current file-link check.
- Apply the same rule to the patch files that `writeReviewPatches` writes, so `untracked.md` never holds the target's text.
- Add a test that makes a junction on Windows (as `tests/runtime-hooks.test.mjs:155` does) and a symlinked directory elsewhere, with a marker file outside the repo, and checks that the marker never reaches the context or the patch folder.
- Keep the README claim, now true, and add the junction case to it.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [x] A file behind a directory junction (Windows) or a symlinked directory (macOS, Linux) is skipped with a note, and its content is not in the prompt or in `untracked.md`.
- [ ] A test proves it on Windows and on POSIX, with the fake copilot CLI.
- [x] The README says that a review reads no file whose real path is outside the repo.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and CI passes on ubuntu, macOS and Windows.

## Plan comparison

- Codex, Copilot and Claude agree: in `formatUntrackedFile`, keep the leaf-link check and add
  `fs.realpathSync.native` of the file and of the repo root with a `path.relative` check, in the
  same `try`; skip with `(skipped: symlink)`. All three callers (inline context, lightweight
  context, `writeReviewPatches`) use this function, so one fix covers `untracked.md` too.
- Codex adds: a fake-CLI runtime test inline and above the limit, a sibling folder whose name starts
  with the repo's, and an ordinary nested file that is still read. Taken.
- Copilot adds: update the `git.mjs` header comment. Taken. It also suggests editing
  `specs/005-copilot-plugin-port/`; rejected, a merged spec folder is history.
- Codex notes that git on macOS and Linux lists a symlinked directory as one link; the new branch is
  then exercised only on Windows. Claude records this as a test limit.
- Claude reproduced the leak on `main` (18527bc) on Windows.
- Plan review (4 rounds; Codex approves from round 2, Copilot in round 4): both found that a bare
  "starts with `..`" would skip an in-repo `..notes.txt`, so the check is `..`, `..` plus the path
  separator, or an absolute path. Added: mocked `realpathSync.native` tests that run the new branch
  on every platform (an outside path, another drive on Windows, a failed `realpath`), a nested
  junction, an inner link, and exact skip notes in the runtime test. Stated: on POSIX the fake-CLI
  test is a regression guard only. Rejected: a dangling junction and a junction to a parent as
  tests (no file listed; a loop).

Bug notes: .specify/bugs/110-skip-files-behind-junction/

***

**Comment** by `tmathura`, 2026-12-30T22:38:37Z, https://github.com/tmathura/copilot-plugin-cc/issues/110#issuecomment-8236864226

Acceptance criteria that are not met

- A test proves it on Windows and on POSIX, with the fake copilot CLI.
  Reason: The PR says that this is met in full on Windows only: on macOS and Linux the test with the fake Copilot CLI also passes without the fix, because git lists a folder link there as one entry that was skipped already.
