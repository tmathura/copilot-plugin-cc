---
kind: "issue"
number: 179
title: "Do not stop every later round on one malformed rejected entry"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:40:22Z"
updated_at: "2026-12-30T22:40:37Z"
closed_at: "2026-12-27T20:35:24Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/179"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,39]
---

# Issue #179: Do not stop every later round on one malformed rejected entry

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:40:22Z, https://github.com/tmathura/copilot-plugin-cc/issues/179

## Problem

`.claude/skills/workflow-common/collect-rejected.mjs:47-61` exits 1 when a `rejected:` entry has another form, and `REVIEW-LOOP.md:142-144` treats that as a failed step. Round commits are never amended, so the same commit fails again on every later round until the merge. Each round then asks, and `workflow-auto` holds.

Another repo with a similar workflow names the commit but does not fail the round: it prints the entries and exits 3, which is not a failure (2026-10-30).

## Expected behaviour

A malformed entry is named loudly once per round, as #141 asks. The round goes on with the list.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Print every entry to stdout, the malformed ones included, set into the right form.
- Name each malformed line and its commit on stderr, and exit 3.
- `REVIEW-LOOP.md`: exit 3 is not a failure; use stdout. `workflow-auto` lists it once under "To verify". Exit 2 stays a failure.
- Do this before #180, or fold it into it (same script).

## Acceptance criteria

- [x] Tests: a malformed entry gives exit 3 with the full list on stdout; a git failure still gives exit 2.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: the collector repairs the form of a malformed entry, prints the whole list, names the lines on stderr and ends with exit 3. Exit 2 stays for bad arguments and git failures. The present tests on exit 1 change, as the issue asks.
- Plan review: 1 round, Codex and Copilot `needs-attention`. All findings are applied: a `Rejected:` with no mark in front stays plain text (both); the PR body also takes the list on exit 3 (Codex).

loop ended: no finding changed a requirement or a contract
