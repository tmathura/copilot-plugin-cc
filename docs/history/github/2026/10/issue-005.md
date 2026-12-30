---
kind: "issue"
number: 5
title: "Choose the Copilot transport and map the Codex calls"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-10-08T01:10:11Z"
updated_at: "2026-12-30T22:36:06Z"
closed_at: "2026-10-08T13:12:31Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/5"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,31]
---

# Issue #5: Choose the Copilot transport and map the Codex calls

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-08T01:10:11Z, https://github.com/tmathura/copilot-plugin-cc/issues/5

## Problem
The port of openai/codex-plugin-cc v1.0.6 (commit `db52e28f4d9ded852ab3942cea316258ae4ef346`) needs a Copilot transport and a full map of upstream's Codex calls before any plugin code exists. The constitution (Principle III) asks a feature spec to choose the transport, comparing permission control (tool permissions and the Copilot sandbox), streaming, cancel, sessions, Windows support and CLI version support first, and closeness to upstream second.

## Expected behaviour
The repo holds the Spec Kit feature `specs/005-copilot-plugin-port/`. It records the chosen transport with its evidence, maps every upstream Codex call to its Copilot match, and gives the tasks for tickets 2 to 8.

## Solution requirements
- Check that the Copilot CLI is installed (1.0.93 on Node 22 or later) and that a non-interactive call works.
- Compare ACP and prompt mode (`copilot --output-format json`) with the official Copilot CLI docs, the community ports wagnersza, chinlung and apappascs (ideas only, no code copied) and one GitHub search for other plugins with more than 20 stars and a push in the last three months.
- Record the owner's choice: prompt mode. ACP was chosen first, then dropped, because a live check showed ACP runs the reviewed repository's `.github/hooks` and no documented flag stops it.
- Map every Codex call site in upstream `plugins/codex/` and the repo root files to its Copilot match, or a reason to drop it.
- Write `spec.md`, `research.md`, `call-site-map.md`, `plan.md` (with the Constitution Check), `data-model.md`, `contracts/`, `quickstart.md` and `tasks.md`.
- No plugin code.

## Acceptance criteria
- [x] `research.md` compares both transports on every Principle III point, with the docs and live checks as evidence, and records the owner's decision.
- [x] `call-site-map.md` covers every upstream file under `plugins/codex/` and the repo root files.
- [x] `plan.md` marks every constitution principle as met, with the planned proof.
- [ ] `tasks.md` has one phase per ticket 2 to 8, each with failure-path test tasks and the closing `claude plugin validate .` and `node --test` checks.
- [x] `/speckit-analyze` finds no critical issue.

Spec: specs/005-copilot-plugin-port/

***

**Comment** by `tmathura`, 2026-12-30T22:36:06Z, https://github.com/tmathura/copilot-plugin-cc/issues/5#issuecomment-8236807757

Acceptance criteria that are not met

- `tasks.md` has one phase per ticket 2 to 8, each with failure-path test tasks and the closing `claude plugin validate .` and `node --test` checks.
  Reason: Phase 8 in tasks.md (ticket 8, the release) has the closing checks but no failure-path test task; phases 2 to 7 have both.
