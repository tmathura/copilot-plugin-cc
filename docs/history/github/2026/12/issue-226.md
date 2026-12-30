---
kind: "issue"
number: 226
title: "Delete the files of a removed job that were locked"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T15:29:57Z"
updated_at: "2026-12-27T05:10:55Z"
closed_at: "2026-12-27T05:10:55Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/226"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,49]
---

# Issue #226: Delete the files of a removed job that were locked

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-22T15:29:57Z, https://github.com/tmathura/copilot-plugin-cc/issues/226

## Problem

When an old job is removed, `updateState` (`plugins/copilot/scripts/lib/state.mjs:464`) takes it out of `state.json` and then deletes its job file, its log and its patch folder. When one of them cannot be deleted, the error is ignored (line 500), and no later update tries again, because the job is no longer listed. The file stays on disk for good. It can hold prompts, answers and parts of the user's code.

Reproduced on 2026-12-22: a job file that could not be deleted once was still there after a later update.

The same ticket in the sister repo is tmathura/antigravity-plugin-cc#16.

Found while the same code was ported in tmathura/antigravity-plugin-cc (PR #14), where it is fixed. The code here is unchanged since `5fef77a` (version 1.0.26).

## Expected behaviour

Files of a removed job that could not be deleted are deleted by a later update.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- A later update tries again to delete what an earlier one left behind.
- A file that is still locked does not fail the update.
- Never delete the files of a listed job, or of a job that is being created at that moment.
- Follow no link.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A test proves that a file that could not be deleted once is gone after a later update.
- [ ] A test proves that the files of a listed job and of a job that is being created stay.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: `state.json` keeps the ids of removed jobs that still have a file, and each later update tries again. A search for files that no list names is not used, because a new job writes its files before it is in the list.
- Taken from the plan review: the ids go into the list before the save; a second save that fails does not fail the update; an entry with a path in it is dropped.
- Not taken: job ids that are used again (an id is random and holds the time); a `jobs` folder that is itself a link (it is followed on `main` too).
- Plan review: 1 round, Codex and Copilot `needs-attention`.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/226-delete-locked-files-later/
