---
kind: "issue"
number: 119
title: "Remove the job and log files of a background launch that fails"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:13:13Z"
updated_at: "2026-12-30T22:39:00Z"
closed_at: "2026-12-27T03:38:24Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/119"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,40]
---

# Issue #119: Remove the job and log files of a background launch that fails

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:13Z, https://github.com/tmathura/copilot-plugin-cc/issues/119

## Problem

`enqueueBackgroundTask` (`plugins/copilot/scripts/copilot-companion.mjs:758-770`) writes the log file and the job file before it calls `upsertJob`. When `upsertJob` throws (a closed session through `assertSessionOpen`, or a lock timeout), the job never enters `state.json`. Pruning removes only the files of ids it has seen, so the two files stay in `jobs/` for good. Harmless for correctness, a small leak that grows with each such failure. Found by code review on 2026-10-21, from the code.

## Expected behaviour

A background launch that fails leaves no job file and no log file behind.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Write the record and the job file inside one `updateState` call, or remove both files when `upsertJob` throws.
- A test: a launch into a closed session leaves `jobs/` as it was.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [x] After a failed background launch, `jobs/` holds no file for the job that was not recorded.
- [x] A successful launch still writes both files.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: when the job cannot be put into the list, the plugin removes the log and the job file of that start, each on its own, and gives the first error. A later failure keeps the files, because that job is in the list then.
- The other option, to make the files inside the state update, holds the lock longer and still needs the cleanup.
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/119-remove-files-of-failed-launch/
