---
kind: "issue"
number: 129
title: "Correct the small mistakes the documentation review found"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-10-21T09:13:42Z"
updated_at: "2026-12-30T01:18:03Z"
closed_at: "2026-12-30T01:18:03Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/129"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,46]
---

# Issue #129: Correct the small mistakes the documentation review found

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:42Z, https://github.com/tmathura/copilot-plugin-cc/issues/129

## Problem

The documentation review on 2026-10-21 (main at 960d3c1) checked every value, flag, path and environment variable in `docs/` against the code. Almost all match. These do not:

- `docs/configuration.md:64` says the plugin removes "the `GITHUB_COPILOT_PROMPT_MODE_*` variables". The code removes exactly three named ones (`plugins/copilot/scripts/lib/copilot.mjs:52-57`: `_REPO_HOOKS`, `_WORKSPACE_MCP`, `_EXTENSIONS`). Any other variable with that prefix passes through.
- `docs/operations.md:41` says `/copilot:status <job id>` "shows the last lines of the log". The code shows the last 4 lines (`plugins/copilot/scripts/lib/job-control.mjs:844`), and only for a queued, running or failed job; a completed or cancelled job shows none (`job-control.mjs:1001-1004`).
- `README.md:519` says `--all` lists every job "not only the newest ones" but never says how many the default shows: 8 (`job-control.mjs:843`).
- `docs/conventions.md:54` points at upstream's `tests/fake-codex-fixture.mjs` as the example. This repo's file is `tests/fake-copilot-fixture.mjs`.
- `UPSTREAM.md` says "Upstream `main` was still at this commit on 2026-10-11". Upstream main is still at `db52e28` on 2026-10-21; the date is stale.
- `specs/005-copilot-plugin-port/quickstart.md` has the header "Ticket 8 does it in full" and the line "Run steps 2 and 3 on Windows and on one of macOS or Linux", which is stricter than constitution v3.1.0 (the release run is on the owner's system). The spec folder is history, so do not edit it; instead say in `docs/development.md` where the current release run rule lives, if a reader could be sent to the quickstart.

## Expected behaviour

Every statement in `docs/`, `README.md` and `UPSTREAM.md` matches the code and the current rules.

## Solution requirements

- Planning: Claude plan mode. Docs only, so this is not a release. Type label `documentation`.
- Fix the five statements. Leave the spec folder alone (constitution, "Implementation-to-Spec Consistency": a merged spec folder is history).
- Give `UPSTREAM.md` a date that the upstream sync ticket moves, or drop the date and keep the commit only.

## Acceptance criteria

- [ ] `docs/configuration.md` names the three variables that are removed.
- [ ] `docs/operations.md` and the README give the log line count and the job states it applies to, and the default job count of `/copilot:status`.
- [ ] `docs/conventions.md` names this repo's fake fixture.
- [ ] `UPSTREAM.md` has no stale date.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: each statement is checked against the code of today, the date in `UPSTREAM.md` goes away, and the old spec folder stays as it is.
- Taken from the blind plans and the plan review: the list can show more than 8 jobs, because jobs at work and the last finished one always show; "up to 4 progress lines", and only for jobs that are queued, running or failed; `docs/operations.md` says it too.
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
