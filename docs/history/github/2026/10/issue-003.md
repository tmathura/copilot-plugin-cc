---
kind: "issue"
number: 3
title: "Ratify the constitution and add lean project docs"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-10-07T23:41:46Z"
updated_at: "2026-12-30T22:36:24Z"
closed_at: "2026-10-08T00:09:09Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/3"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,31]
---

# Issue #3: Ratify the constitution and add lean project docs

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-07T23:41:46Z, https://github.com/tmathura/copilot-plugin-cc/issues/3

## Problem
The repo has only Spec Kit scaffolding. `.specify/memory/constitution.md` is still the placeholder, the README is mostly Spec Kit notes, and there is no CLAUDE.md or written conventions. Upstream codex-plugin-cc keeps its conventions only in its code.

## Expected behaviour
A ratified constitution and a small set of docs that every plan and PR is checked against. They keep the Copilot port easy to compare with upstream, and they hold no placeholder docs.

## Solution requirements
- `.specify/memory/constitution.md` v1.0.0, written with `/speckit-constitution`: six ranked principles (upstream parity, only reviewed code, documented Copilot interfaces through one adapter, safe by default, cross-platform, tested including failure paths), plus Apache-2.0 §4 duties, versioning, the workflow and governance.
- `README.md`: written for users, with Status (planned) and "Differences from the Codex plugin". The Spec Kit notes move out.
- `CLAUDE.md`: about 30 lines. It summarises and links; it adds no rules.
- `docs/development.md`: the ticket workflow, Spec Kit usage, upstream sync and release.
- `docs/conventions.md`: code, tests, docs and commands. Match upstream and list where this repo differs.
- Delete Spec Kit's unused bundled workflow (`.specify/workflows/`).
- All files use plain writing (ASD-STE100 style, short sentences, everyday words).
- Nothing else. Architecture, design decision, configuration and operations docs come with the port ticket.

## Acceptance criteria
- [x] `constitution.md` has no placeholder tokens, template comments or TODOs, and the version line is `1.0.0 | 2026-10-08 | 2026-10-08`
- [x] A plan's Constitution Check can evaluate every MUST rule
- [x] Every upstream citation names a real upstream file
- [x] Every Spec Kit fact kept from the old README is in `docs/development.md`
- [x] Only the 5 files change and the 2 workflow files are deleted
