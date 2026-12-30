---
kind: "issue"
number: 149
title: "Read no untracked file that git reaches only through a link"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-27T14:46:29Z"
updated_at: "2026-10-28T00:44:16Z"
closed_at: "2026-10-28T00:44:16Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/149"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,76]
---

# Issue #149: Read no untracked file that git reaches only through a link

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-27T14:46:29Z, https://github.com/tmathura/copilot-plugin-cc/issues/149

## Problem

#110 stopped a review from putting the text of an untracked file whose real path is outside the repo
or in a `.git` folder into the prompt and `untracked.md`. Code review of #110 (PR #148) found three
related gaps that were outside that issue's scope:

- Git for Windows walks into an untracked directory junction and lists every file behind it. The
  names of those files still reach Git Status, the changed-file list and the untracked headers,
  and git walks the whole outside tree, which can be slow (a junction to a home folder).
- In self-collect mode, Copilot runs in the repo folder with its own file tools. A junction in the
  repo lets those tools open files outside the repo, for example `linkdir/key.txt`.
- A junction to a git-ignored folder inside the repo (for example `secrets/`) makes git list its
  files as untracked, because the path through the link is not ignored. Their real path is inside
  the repo and not in `.git`, so their text is read.

Found by code review on 2026-10-27, from the code and a Windows run.

## Expected behaviour

A review reads no untracked file that git reaches only through a link, and sends Copilot no names
of such files. Copilot's own file tools cannot reach a file through a link in the repo.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Decide where to filter: in `getWorkingTreeState` (skip an untracked path whose real path is not
  the path git listed, after Unicode normalization), or by telling git not to walk junctions.
- Check what Copilot's read tools do with a link in the repo, and limit them if they follow it.
- Tests with a junction on Windows and a folder link elsewhere, for the names, the ignored-folder
  case and the self-collect case.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] No name or text of a file reached only through a link appears in the prompt, the patch files
      or the status lists.
- [ ] A junction to a git-ignored folder inside the repo leaks nothing.
- [ ] Copilot's file tools in a review cannot open a file through a link in the repo, or the README
      states the limit.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

- Codex, Copilot and Claude agree: filter the untracked list once in `getWorkingTreeState`, so the
  untracked list, the changed-file list, the counts and `untracked.md` agree; keep the real-path
  check in `formatUntrackedFile` as a second guard; Git Status needs its own filter; Copilot's tools
  need a probe with the real CLI; the README states a limit the plugin cannot enforce; patch release.
- Detection: Codex and Copilot compare each path's real path with the path git listed (after
  Unicode normalization); Claude checks each folder on the path with `lstat`. Taken: `lstat`, which
  needs no normalization and finds the link folder itself, so the entry can collapse to one
  `linkdir (skipped: symlink)`, as git shows a folder link on macOS and Linux.
- Git Status: Codex would rebuild the `??` lines from the filtered list; Copilot would drop the `??`
  lines of dropped paths. Taken, after plan review: keep the one status call and drop each `??` line
  under a link folder, reading git's quotes back. A pathspec design was tried and dropped (a second
  call, and Windows' command-line limit).
- Claude's probes of Copilot CLI 1.0.95 (Windows): `view` opens a file through a junction, `glob`
  and `grep` do not follow it; `view` also opens `.git/config` with no link. So the tool limit goes
  in the README, and the `.git/config` gap, older than this ticket, became #153.
- Plan review (10 rounds; both approve in round 10) added: a tracked change under a junction stays;
  folders that cannot be checked collapse; git's quoting of names with a space is read back;
  `nested/` entries; malformed quotes; a call-count test; the README wording of both limits.
  Rejected: a failing-git-call test (no git call is added), updating the merged port spec
  (`specs/005`, history), the Changed Files list sending Copilot to the link (the guidance points at
  the patch files), and marking Principle IV not met (the gap is main's and #153's; the issue
  allows the README limit).

Bug notes: .specify/bugs/149-skip-files-through-links/
