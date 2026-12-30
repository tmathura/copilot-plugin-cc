---
kind: "issue"
number: 283
title: "Stop the processes of a job when its job file cannot be written"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-25T15:26:55Z"
updated_at: "2026-12-25T21:30:27Z"
closed_at: "2026-12-25T21:30:27Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/283"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,50]
---

# Issue #283: Stop the processes of a job when its job file cannot be written

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-25T15:26:55Z, https://github.com/tmathura/copilot-plugin-cc/issues/283

## Problem

`/copilot:cancel` stops nothing when the job file cannot be written, for example on a full disk. `cancelJob` first marks the job through `updateJobRecord` (`plugins/copilot/scripts/copilot-companion.mjs`), and that function writes the job file before it changes the state entry. The error of the job file ends the cancel before any stop is sent. So a Copilot with write access goes on, and each new cancel fails in the same way.

Reproduced on 2026-12-25 on commit `7069be2`, with a job whose file could not be replaced (`ENOSPC`) and a fake stop function: the cancel ended with "disk full", no stop was sent, and the job stayed `running`.

`failWorkerJob` uses the same function, so a background worker that stops early leaves its job `running` in this case.

Found by Codex in the review of #219, which fixes the same defect for the final status of a run.

## Expected behaviour

A cancel stops the processes of the job also when the job file cannot be written. The state entry says `cancelled`, and a worker that stops early leaves its job `failed`.

## Solution requirements

- Planning: Spec Kit bug triage (it changes the plugin).
- The state entry is saved also when the job file cannot be written. #219 does this in `updateRunningJob` (`plugins/copilot/scripts/lib/tracked-jobs.mjs`).
- The mark and the pids are still read in one locked step, before the stops are sent.
- When `state.json` itself cannot be written, the behaviour stays as it is.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A test proves that a cancel stops the processes and marks the job `cancelled` when its job file cannot be written.
- [ ] A test proves that a worker that stops early leaves its job `failed` when its job file cannot be written.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

Codex, Copilot and Claude each made a plan before they saw another one.

- **Same in all:** `updateJobRecord` writes the job file before the state entry, so an error of that write ends the cancel before any stop. The function catches this error, and the state entry is saved in the same locked step. An error of the state file still comes out before any stop.
- **Different:** Copilot looked at a catch in each caller. Codex wants the worker test to check the original error too.
- **Taken:** the check of the original error. Not done: a catch in each caller, because it repeats the same lines.

Plan review: 1 round, last result Codex `needs-attention`, Copilot `needs-attention`. Applied: a test where one stop works and the other fails, a worker test on a job that is already claimed, a correct text on who reads the old job file, and `npm ci` in the checks. Rejected: none.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/283-stop-job-on-file-error/
