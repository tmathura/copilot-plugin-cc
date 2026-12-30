---
kind: "issue"
number: 6
title: "Add the base layout, version check, CI and test setup"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-08T01:11:47Z"
updated_at: "2026-10-13T20:02:38Z"
closed_at: "2026-10-08T15:56:56Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/6"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,41]
---

# Issue #6: Add the base layout, version check, CI and test setup

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-08T01:11:47Z, https://github.com/tmathura/copilot-plugin-cc/issues/6

## Problem
The repo has no plugin yet. Before any runtime code can land, it needs the marketplace and plugin manifests, the license files, the upstream sync record, the version check, CI and the test setup.

Spec: `specs/005-copilot-plugin-port/` (from #5): `spec.md`, `plan.md`, `research.md`, `call-site-map.md`, `data-model.md`, `contracts/`, `tasks.md`.

Upstream is openai/codex-plugin-cc at commit `db52e28f4d9ded852ab3942cea316258ae4ef346` (v1.0.6). The transport is prompt mode (`copilot --output-format json`, prompt on stdin); see `research.md` §6 and §7.

Follow the "Rules for every porting task" at the top of `tasks.md`: read each upstream file line by line, apply its rows in `call-site-map.md`, mark changed files, and list the ported files and the upstream commit in the PR. Add this ticket's differences to the README section "Differences from the Codex plugin".

## Expected behaviour
The repo is a valid Claude Code marketplace (`tmathura-copilot`) with an empty `copilot` plugin. The package, plugin and marketplace versions match, and a script checks it. CI runs the tests on Ubuntu, macOS and Windows. The tests have helpers and a fake `copilot` CLI.

## Solution requirements
- Do `tasks.md` Phase 2, tasks T006 to T020.
- Root `LICENSE` and `NOTICE` (with a "Changes" heading), and `plugins/copilot/LICENSE`, `NOTICE` and `CHANGELOG.md`.
- `.claude-plugin/marketplace.json` (name `tmathura-copilot`) and `plugins/copilot/.claude-plugin/plugin.json`, version `0.1.0`.
- `package.json` (Node 22 or later; scripts `bump-version`, `check-version`, `test`) and `package-lock.json`.
- Port `scripts/bump-version.mjs` and its test.
- Port `.github/workflows/pull-request-ci.yml` with an Ubuntu, macOS and Windows matrix and no Codex or Copilot install.
- `tests/helpers.mjs` and `tests/fake-copilot-fixture.mjs` (`--version` and `--help` only).
- `UPSTREAM.md` with the checked commit and the status format.
- `README.md` skeleton with the install commands and the section "Differences from the Codex plugin".
- Add `npm test` and `npm run check-version` to the Commands table in `CLAUDE.md`.

## Acceptance criteria
- [ ] `npm run check-version` passes, and fails when one manifest version differs (tested).
- [ ] CI runs on Ubuntu, macOS and Windows.
- [ ] `UPSTREAM.md` records commit `db52e28`.
- [ ] The README lists the differences known so far, each with its reason.
- [ ] `claude plugin validate .` and `node --test tests/*.test.mjs` pass.

Spec: specs/005-copilot-plugin-port/
