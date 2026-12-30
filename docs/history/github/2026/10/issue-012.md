---
kind: "issue"
number: 12
title: "Release version 1.0.0"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-08T01:11:55Z"
updated_at: "2026-12-30T22:36:41Z"
closed_at: "2026-10-11T18:17:11Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/12"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,38]
---

# Issue #12: Release version 1.0.0

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-08T01:11:55Z, https://github.com/tmathura/copilot-plugin-cc/issues/12

## Problem
The plugin has every feature, but no full documentation, no recorded manual run and no release version.

Spec: `specs/005-copilot-plugin-port/` (from #5): `spec.md`, `plan.md`, `research.md`, `call-site-map.md`, `data-model.md`, `contracts/`, `tasks.md`.

Upstream is openai/codex-plugin-cc at commit `db52e28f4d9ded852ab3942cea316258ae4ef346` (v1.0.6). The transport is prompt mode (`copilot --output-format json`, prompt on stdin); see `research.md` §6 and §7.

Follow the "Rules for every porting task" at the top of `tasks.md`: read each upstream file line by line, apply its rows in `call-site-map.md`, mark changed files, and list the ported files and the upstream commit in the PR. Add this ticket's differences to the README section "Differences from the Codex plugin".

## Expected behaviour
Version 1.0.0 installs with `claude plugin marketplace add tmathura/copilot-plugin-cc` and `claude plugin install copilot@tmathura-copilot`. The README and the architecture doc describe the real code.

## Solution requirements
- Do `tasks.md` Phase 8, tasks T080 to T086.
- Write the full `README.md`: install, every command and flag, requirements, and the complete "Differences from the Codex plugin", checked against `call-site-map.md`.
- Write `docs/architecture.md` from the code, with Mermaid diagrams.
- Update `UPSTREAM.md` so that every upstream file has a status, and check the `NOTICE` "Changes" list.
- Run `quickstart.md` with `claude --plugin-dir` on a throwaway git repo: a review, a background task with status and result, cancel, the review gate, and the repository-hook check.
- Set version 1.0.0 with the bump script.
- Add `.claude/worktrees/` to `.gitignore`. The cpcc workflow now makes ticket worktrees there, because Claude Code enters a worktree in that folder without asking.

## Acceptance criteria
- [x] The manual run results are in the PR.
- [x] `npm run check-version` passes at 1.0.0.
- [x] `claude plugin validate .`, `npm run build` and `node --test tests/*.test.mjs` pass.
- [x] The PR gives the exact marketplace add and install commands.
- [x] `.gitignore` has `.claude/worktrees/`.

Spec: specs/005-copilot-plugin-port/
