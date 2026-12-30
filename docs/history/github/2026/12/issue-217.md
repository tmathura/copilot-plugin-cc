---
kind: "issue"
number: 217
title: "Keep a run going when its job log cannot be written"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T15:29:25Z"
updated_at: "2026-12-25T18:04:39Z"
closed_at: "2026-12-25T18:04:39Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/217"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,48]
---

# Issue #217: Keep a run going when its job log cannot be written

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-22T15:29:25Z, https://github.com/tmathura/copilot-plugin-cc/issues/217

## Problem

`createProgressReporter` (`plugins/copilot/scripts/lib/tracked-jobs.mjs:166`) calls `appendLogLine` and `appendLogBlock` with no error handling. When the log cannot be written (a full disk, or a program that holds the file on Windows), the error goes up into the run, and a healthy run fails.

Reproduced on 2026-12-22: a reporter whose log path is a folder throws `EISDIR` at the first message.

Found while the same code was ported in tmathura/antigravity-plugin-cc (PR #14), where it is fixed. The code here is unchanged since `5fef77a` (version 1.0.26).

## Expected behaviour

The run goes on and gives its result. The user can see that the log is incomplete.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- A failed log write in the progress reporter does not stop the run.
- A run that prints its progress on stderr shows the first log error there, once.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A test proves that a run completes when its log cannot be written.
- [ ] A test proves that the first log error is shown on stderr, once.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

Codex, Copilot and Claude each made a plan before they saw another one.

- **Same in all:** the two log writes of the progress reporter have no `catch` and come before the update of the job state. Each write gets its own `catch`, the state update always runs, and the first error is shown once on stderr. Later events try the log again.
- **Different:** Codex wants a test of an event that has only a log block. Copilot wants an entry in the README section on the differences from the Codex plugin.
- **Taken:** both. Not done: a catch inside `appendLogLine` and `appendLogBlock`, because all their callers would change and the message could not be shown only once.

Plan review: 1 round, last result Codex `needs-attention`, Copilot `needs-attention`. Applied: the run test reads the progress before the job ends, a test where only the write of the line fails, two different errors in the stderr test, clearer steps to reproduce, and the checks and the review page in the plan. Rejected: none.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/217-keep-run-going-on-log-error/
