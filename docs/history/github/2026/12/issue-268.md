---
kind: "issue"
number: 268
title: "Keep the review result when its patch folder cannot be removed"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-24T21:38:22Z"
updated_at: "2026-12-30T22:42:43Z"
closed_at: "2026-12-26T08:55:41Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/268"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,52]
---

# Issue #268: Keep the review result when its patch folder cannot be removed

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-24T21:38:22Z, https://github.com/tmathura/copilot-plugin-cc/issues/268

## Problem

A review of a large change writes its patch files to `jobs/<id>.patches`. `withReviewPatches` (`plugins/copilot/scripts/copilot-companion.mjs:323-358`) removes that folder in a `finally` block, with `fs.rmSync`. On Windows, `fs.rmSync` can throw, for example `EBUSY` or `EPERM`, when another program has a file in the folder open.

An error in `finally` replaces the result of the run:

- **The run failed because Copilot could not be stopped.** That error has `copilotStillRunning`, and `runTrackedJob` (`plugins/copilot/scripts/lib/tracked-jobs.mjs:300`) keeps the job's `copilotPid` only when it sees it. The removal error does not have it, so the pid is cleared. A later `/copilot:cancel` cannot find the Copilot that still runs.
- **The run gave a review.** The review is lost, and the job fails with the removal error.

Codex found the first case in the review of #159, with a removal that was made to fail. The second case follows from the same code and was not tried. #127 is about the same folder after a cancel, which is another path.

## Expected behaviour

A patch folder that cannot be removed never changes the result of a review. The review, or the first error, comes through as it is.

## Solution requirements

- Plan with Spec Kit bug triage (it fixes a defect in the plugin).
- Keep the result or the error of the run when the removal fails, and say in the job log that the folder is still there.
- The folder holds the whole diff, so say what removes it later (today: the removal of old jobs).
- Do the same for the removal in the signal handler, which must still end the process.
- Do not add a sleep.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [x] When the removal fails after a Copilot that could not be stopped, the job keeps its `copilotPid` and shows the first error.
- [x] When the removal fails after a finished review, the review is shown and the job is `completed`.
- [x] When the removal fails in the signal handler, the companion still exits with the signal's exit code.
- [x] A test covers each case with a removal that fails.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and CI passes.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: one function removes the patch folder, for `finally` and for the signal handler. It catches the error and reports the folder. There is no wait and no second try, and `runTrackedJob` does not change.
- Taken from Codex: the next review gate skips an old folder that is still busy. Otherwise that folder would block the stop.
- Taken from the plan review: an error of the report itself is dropped (Codex); the texts say that the plugin tries again, not that the folder will be gone (Codex); tests for the gate's own folder (Codex, Copilot), for a failed write of the patches (Copilot), for a signal before Copilot starts and for the job log after an error (Codex); the diagram in `docs/architecture.md` (Copilot).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/268-keep-review-result/
