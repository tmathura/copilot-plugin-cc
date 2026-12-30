---
kind: "issue"
number: 55
title: "Choose the planning mode by whether the change touches the plugin"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-10-13T13:31:06Z"
updated_at: "2026-10-13T14:01:28Z"
closed_at: "2026-10-13T14:01:28Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/55"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,33]
---

# Issue #55: Choose the planning mode by whether the change touches the plugin

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-13T13:31:06Z, https://github.com/tmathura/copilot-plugin-cc/issues/55

## Problem
A plan made in Claude plan mode is not saved in the repo. Changes to the plugin, including fixes ported from upstream, leave no committed record of why they were made.

## Expected behaviour
Every change to the plugin is planned with Spec Kit, so its notes are committed with the code. Other work uses Claude plan mode.

## Solution requirements
All in `docs/development.md`:
- Ticket workflow:
  - Step 1 gets the rule: a plugin defect uses bug triage; any other plugin change uses the spec flow; everything else uses plan mode. "Touches the plugin" is the same file test as "Release".
  - Step 2 is skipped when the issue already exists. That ticket is planned in the worktree.
  - Step 3 moves planning files only when planning ran in the main checkout.
- "Using it": pass a free spec folder with `SPECIFY_FEATURE_DIRECTORY`, after checking `origin/main` and the open worktrees.
- "Bug fixes": the wording covers tickets that use bug triage, and the Constitution Check goes in `assessment.md`.
- "Upstream sync":
  - The sync is its own plan-mode ticket.
  - The `UPSTREAM.md` row goes from `pending` to `ported` or `skipped`.
  - A port's assess input is plain text: the commit SHA, the pasted diff and the file-name map.
  - The fix must match upstream. Differences go in the README; the PR lists the upstream files.
- "Release": say that its file test is also the "touches the plugin" test.

## Acceptance criteria
- [ ] Every section of `docs/development.md` agrees with the others and with the constitution
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass
