---
kind: "issue"
number: 133
title: "Add a whole-repo audit to the workflow at a fixed interval"
state: "open"
state_reason: null
labels: ["enhancement","question"]
author: "tmathura"
created_at: "2026-10-21T09:13:53Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/133"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,32]
---

# Issue #133: Add a whole-repo audit to the workflow at a fixed interval

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:53Z, https://github.com/tmathura/copilot-plugin-cc/issues/133

## Problem

Every ticket gets two blind plans, three reviewers per round, two PR bots and CodeQL. That catches defects inside the diff. It did not catch the three medium and high findings of the 2026-10-21 review that sit outside any single diff: the Windows junction exposure in `git.mjs`, the subfolder scope mismatch between `resolveReviewTarget` and `collectReviewContext`, and the argument splitter that eats backslashes. All three were there since the port and passed about 48 reviewed PRs. Per-diff review has a ceiling.

Of the 48 merged PRs, 24 touched the plugin; since 2026-10-13 it is 5 of 24. The workflow docs are about 1,400 lines against about 5,000 lines of plugin code. Adding more per-ticket steps costs more than it finds.

## Expected behaviour

The workflow has one whole-repo audit at a fixed interval (for example every tenth release, or once a month), with a defined scope: a code read of every plugin module for cross-module and cross-platform defects, a docs-versus-code check, and a process check (open issues, upstream, CI). Its findings become tickets in the ticket standard. No new per-ticket step is added.

## Solution requirements

- The owner decides the interval and the trigger first (`question` label): a release count, a date, or by hand.
- Planning: Claude plan mode. Workflow docs only, so this is not a release.
- Write the audit as a short section in `docs/development.md` and a `workflow-audit` skill, or a row in `workflow-auto` that runs it at the interval. Reuse the shape of the 2026-10-21 review: three parallel code reads by area, one docs check, one process check, each with "verify by reading, no guessing".
- Say where its findings go: one issue per finding in the ticket standard, duplicates checked first, an extra fact on an open issue as a comment.

## Acceptance criteria

- [ ] The owner has decided the interval in this issue.
- [ ] `docs/development.md` describes the audit, its scope and where its findings go.
- [ ] A skill or a `workflow-auto` rule runs it at the interval.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
