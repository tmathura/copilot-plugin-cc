---
kind: "issue"
number: 210
title: "Run speckit-analyze until it is clean, and stop to ask after three passes"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-19T01:16:10Z"
updated_at: "2026-12-29T16:03:03Z"
closed_at: "2026-12-29T16:03:03Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/210"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,50]
---

# Issue #210: Run speckit-analyze until it is clean, and stop to ask after three passes

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-19T01:16:10Z, https://github.com/tmathura/copilot-plugin-cc/issues/210

## Problem

The spec flow does not say how long to run `/speckit-analyze`.

- `.claude/skills/workflow-common/REFERENCE.md:138-139` lists it in the order of Spec Kit steps, and `:143-144` says to run it again after a fix by hand. Nothing says to run it until it is clean, or what to do when it never gets clean.
- `docs/development.md:138` calls it "(optional)", which disagrees with the workflow.
- Nothing records that a clean run happened. #193 needs that for its resume row "no clean analyze → `/speckit-analyze`".

Another repo with a similar workflow makes `speckit-analyze` required in the spec flow, runs it until it is clean, and stops to ask after a set number of passes.

## Expected behaviour

- In the spec flow, `/speckit-analyze` is required.
- After it reports findings, fix each one by hand, or give the reason to leave it, then run it again.
- Stop and ask, with the findings left, after 3 passes that still report findings, or after a pass that changes nothing. Under `workflow-auto` this is a hold.
- A clean run is recorded, so a resume can tell whether analyze is done.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- `REFERENCE.md` "Spec Kit": the "until clean" rule and the stop rule.
- `docs/development.md` "Using it": remove "(optional)" for the workflow, or say when it is optional.
- Where the clean run is recorded: if #181 is in, in `review-rounds.md`; otherwise in the commit message of the spec commit. Name the record that #193's resume row reads.
- `workflow-auto` table: a row for the stop case.

## Acceptance criteria

- [ ] `REFERENCE.md` says `speckit-analyze` runs until clean, and when to stop and ask.
- [ ] `docs/development.md` matches.
- [ ] A clean run leaves a record that a resume can read.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: run `/speckit-analyze` again after each fix until it is clean, with a limit, keep the reasons of the findings that stay, and hold the ticket in `workflow-auto` when the limit is reached.
- Difference: Claude's first plan kept the record in a commit message. It now goes into `review-rounds.md` of the spec folder (#181), with the hashes of the checked files (plan review, both).
- Taken from the plan review: a break of the constitution is never left (Codex); a run with no report is not a clean pass (Codex); the row in `workflow-auto` covers both stops (Codex); ticks in `tasks.md` do not make the record old (Copilot); a change of the constitution does (Copilot); "Keeping the spec current" says the same (Copilot).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
