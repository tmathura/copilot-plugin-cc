---
kind: "issue"
number: 53
title: "Add the Spec Kit bug extension for bug tickets"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-13T12:06:42Z"
updated_at: "2026-12-30T22:37:21Z"
closed_at: "2026-10-13T13:02:14Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/53"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,29]
---

# Issue #53: Add the Spec Kit bug extension for bug tickets

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-13T12:06:42Z, https://github.com/tmathura/copilot-plugin-cc/issues/53

## Problem
Bug tickets have no planning tool made for bugs. Spec Kit 1.1.3 has a bundled `bug` extension (v1.0.1) with three skills: `/speckit-bug-assess`, `/speckit-bug-fix` and `/speckit-bug-test`. The repo does not have it.

## Expected behaviour
The repo has the extension. The three skills work in Claude Code, and the docs explain how bug tickets use them.

## Solution requirements
- Run `specify extension add bug`, then `specify integration upgrade claude`, so the committed files are in the form that later upgrades write.
- Ignore `.specify/extensions/.cache/` in the root `.gitignore`. Do not edit `.specify/.gitignore`, because Spec Kit stores its hash.
- `docs/development.md`:
  - name the extension;
  - add a "Bug fixes" section: the skill order; the `.specify/bugs/<slug>/` folder is committed with the fix; where assess runs; no `specs/` or `feature.json`; changes from the assessment go in `fix.md`;
  - update ticket workflow steps 1 and 3, and the upgrade steps.
- `CLAUDE.md`: the `.specify/` layout line also names extensions.

## Acceptance criteria
- [x] `specify extension list` shows `bug` 1.0.1 enabled
- [x] After a fresh checkout, the registry and manifest hashes match the files
- [x] Running both upgrade commands again changes only `installed_at`
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass
