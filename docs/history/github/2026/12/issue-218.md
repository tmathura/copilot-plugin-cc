---
kind: "issue"
number: 218
title: "Show the job status when one job log cannot be read"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T15:29:28Z"
updated_at: "2026-12-30T22:41:55Z"
closed_at: "2026-12-26T14:32:35Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/218"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,43]
---

# Issue #218: Show the job status when one job log cannot be read

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-22T15:29:28Z, https://github.com/tmathura/copilot-plugin-cc/issues/218

## Problem

`readJobProgressPreview` (`plugins/copilot/scripts/lib/job-control.mjs:64`) reads the log with no error handling. One log that cannot be read makes the whole status command fail, so the user sees no job at all.

Reproduced on 2026-12-22: the function throws `EISDIR` for a log path that is a folder.

Found while the same code was ported in tmathura/antigravity-plugin-cc (PR #14), where it is fixed. The code here is unchanged since `5fef77a` (version 1.0.26).

## Expected behaviour

The status lists every job. A job whose log cannot be read has no progress lines.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- A read error gives an empty preview for that job only.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [x] A test proves that the status shows all jobs when one log cannot be read.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: `readJobProgressPreview` catches the error of the read and gives no lines, as for a missing log. That covers the list and the status of one job.
- Taken from the plan review: the check with `existsSync` stays, because it refuses a damaged entry whose log path is a number (Codex); the test reads the lines from `--json`, because the list in the chat shows none (Codex); a failed job with a missing log (Codex, Copilot).
- Not taken: a test for each other read error (Copilot): one catch handles them all. No version number in the plan (Copilot): lower versions are for tickets that come first.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/218-show-jobs-with-bad-log/
