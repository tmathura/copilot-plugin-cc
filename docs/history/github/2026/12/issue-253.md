---
kind: "issue"
number: 253
title: "Check every red CI run on main once, and make at most one fix ticket"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-23T20:39:24Z"
updated_at: "2026-12-30T22:42:32Z"
closed_at: "2026-12-27T21:58:40Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/253"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,45]
---

# Issue #253: Check every red CI run on main once, and make at most one fix ticket

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-23T20:39:24Z, https://github.com/tmathura/copilot-plugin-cc/issues/253

## Problem

`workflow-auto` checks the CI run on `main` after each merge ("Ready for the next ticket", `.claude/skills/workflow-auto/SKILL.md:212-235`). It misses some runs, and can file one failure twice:

- a release run done at the start of a run, and a Setup that stops early, are not checked;
- "New tickets" (`:204`) also files CI failures, so the same red run can get two tickets;
- nothing says what to do when the release record cannot be read;
- a CI fix ticket that fails again has no no-retry rule, unlike a release fix ticket.

claude-runway tracks the same gaps in tmathura/claude-runway#53.

## Expected behaviour

Each red CI run on `main` is checked once and gets at most one fix ticket, whatever step found it. A failed CI fix ticket gets the same no-retry rule as a release fix ticket. An unreadable release record stops the run and is listed under "For you".

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Change "Ready for the next ticket" and "New tickets" in `workflow-auto/SKILL.md`, and `RELEASE-RECORD.md` where it names the CI run.

## Acceptance criteria

- [x] A release run at the start and a Setup that stops early get the red-CI check.
- [x] One red run never gets two fix tickets.
- [x] A failed CI fix ticket is not retried by itself.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: one section says how a red CI run on `main` is checked, all other places point to it, a run is known by its id, and a second failure of a fix waits for the owner.
- Difference: Copilot keeps the state in the issue text only. The plan uses a small file for each red run, made so that only one session can make it (plan review, both).
- Taken from the plan review: a run with a ticket is not started again (Codex); a release that fails in its CI step makes one ticket and not two (both); all records are read before one is acted on (Codex); the start also looks at the runs since the last check (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
