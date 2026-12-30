---
kind: "issue"
number: 1
title: "Initialise Spec Kit with the Claude Code integration"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-07T21:08:31Z"
updated_at: "2026-12-30T22:36:23Z"
closed_at: "2026-10-07T22:20:23Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/1"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,34]
---

# Issue #1: Initialise Spec Kit with the Claude Code integration

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-07T21:08:31Z, https://github.com/tmathura/copilot-plugin-cc/issues/1

## Problem
The repo has only an empty initial commit and no Spec Kit setup. The cpcc workflow's **speckit** planning mode is offered only when `.specify/` exists in the main checkout, so it isn't available yet.

## Expected behaviour
After merge, the repo carries Spec Kit 1.1.2.dev0 scaffolding with the `claude` integration and bash scripts. The `/speckit-*` skills work from any checkout on macOS, Linux and Windows, and `cpcc-workflow-start` offers the speckit planning mode.

## Solution requirements
- First-install with `specify init --here --force --non-interactive --ignore-agent-tools --integration claude --script sh`, then `git add --chmod=+x .specify/scripts/bash/*.sh`. Use `sh`, not `ps` (PowerShell does not run on macOS or Linux) or `py` (it also installs the PowerShell scripts). Install no extensions (the `git` extension creates branches, which conflicts with the workflow's branch rule).
- Add a `.gitattributes` with `* text=auto eol=lf`, so Spec Kit's manifest hashes stay valid under `core.autocrlf=true`.
- Add a root `.gitignore` covering `.env` and `.claude/settings.local.json`. Keep the managed `.specify/.gitignore` (which covers `feature.json`).
- Commit the full generated inventory: `.specify/` templates, bash scripts, memory, workflows, init options, both integration manifests, and `.claude/skills/speckit-*`.
- Add a `README.md` with a Spec Kit section covering the first-install command, how to upgrade (`specify integration upgrade claude`, plus a manual refresh of the bundled workflow), the skill order, where specs live, and that `feature.json` is per checkout.
- Leave the constitution as the placeholder template. It gets its own ticket.

## Acceptance criteria
- [x] `.env`, `.claude/settings.local.json` and `.specify/feature.json` are gitignored, and no generated file is ignored
- [x] Every path in `claude.manifest.json` and `speckit.manifest.json` is tracked, and `check_modified()` is empty for both in a fresh detached checkout
- [x] The index stores LF for all of `.specify/` and `.claude/skills/`
- [ ] Specify → plan smoke test passes in a throwaway detached worktree: `setup-plan.sh --json` creates a non-empty `plan.md`, and `check-prerequisites.sh --json` exits 0
- [x] `resolve-template.sh` resolves `spec-template` and `plan-template`
- [x] Every script and template path referenced in the `speckit-*` skills exists
- [x] No branch is created by any Spec Kit step
- [x] The README documents setup, upgrade and usage

- [x] The index stores every `.specify/scripts/bash/*.sh` as mode `100755`, and no PowerShell script or `.ps1` reference remains

***

**Comment** by `tmathura`, 2026-12-30T22:36:23Z, https://github.com/tmathura/copilot-plugin-cc/issues/1#issuecomment-8236813904

Acceptance criteria that are not met

- Specify → plan smoke test passes in a throwaway detached worktree: `setup-plan.sh --json` creates a non-empty `plan.md`, and `check-prerequisites.sh --json` exits 0
  Reason: The PR shows that both scripts exited 0 and that plan.md had 113 lines, but it does not say that this smoke test ran in a throwaway detached worktree.
