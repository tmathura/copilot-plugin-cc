---
kind: "issue"
number: 118
title: "Leave a queued job unclaimed when its session is closed"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:13:10Z"
updated_at: "2026-12-30T22:38:57Z"
closed_at: "2026-12-26T13:53:16Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/118"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,44]
---

# Issue #118: Leave a queued job unclaimed when its session is closed

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:10Z, https://github.com/tmathura/copilot-plugin-cc/issues/118

## Problem

`runClaimedTask` (`plugins/copilot/scripts/copilot-companion.mjs:994-1001`) turns a `queued` job into `running` without `assertSessionOpen`. `runTrackedJob` (`plugins/copilot/scripts/lib/tracked-jobs.mjs:209-210`) checks the session afterwards and refuses, so the job ends `failed` with "cancelled or removed before it started", instead of staying unclaimed. `docs/architecture.md:130` says a job of a closed session "is never claimed and never started".

In practice the SessionEnd hook cancels the session's jobs first, so this shows only when that hook did not run (see also the ticket on git calls without a time limit in the SessionEnd hook). Found by code review on 2026-10-21, from the code.

## Expected behaviour

A worker never claims a job whose session is closed. The job stays `queued` until the hook or a cancel removes it, as the docs say.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Call `assertSessionOpen(state, state.jobs[index].sessionId)` inside the claim mutate, before the status change.
- A test: a queued job of a closed session is not claimed by the worker, and its status stays `queued`.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [x] A worker started for a queued job of a closed session leaves the job `queued` and exits.
- [x] The behaviour in `docs/architecture.md:130` is true.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: `assertSessionOpen` goes into the locked claim, before the status changes. That alone is not enough: the worker then marks each job that is still `queued` as `failed`, so it must end there without that step.
- Taken from Codex: the check uses the time at which the job was made, not the start of the worker.
- Taken from the plan review: the assessment now says how rare the case is, because the end of a session saves the close and cancels its queued jobs in one update (Codex); an error of the log write does not fail the job (Codex); the queued job in the test holds the pid of its worker (Codex).
- Not taken: the session check before the request of the job is read (Codex): a job with no request can never run, and it ends as `failed` as today. No state write for a refused claim (Codex): a cancelled job takes the same path today.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/118-leave-closed-job-queued/
