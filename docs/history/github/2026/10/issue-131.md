---
kind: "issue"
number: 131
title: "Run claude plugin validate in CI"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-21T09:13:48Z"
updated_at: "2026-12-30T22:39:30Z"
closed_at: "2026-12-30T09:58:28Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/131"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,43]
---

# Issue #131: Run claude plugin validate in CI

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:48Z, https://github.com/tmathura/copilot-plugin-cc/issues/131

## Problem

The constitution (Principle VI) says "`claude plugin validate .` MUST pass". `.github/workflows/pull-request-ci.yml` runs `npm test`, `npm run build` and `npm run check-version` only. `docs/development.md` step 5 asks each contributor to run the validation by hand, and the ruleset on `main` requires the three CI jobs. So the one MUST that tooling could enforce is the one it does not. A manifest mistake that the test suite does not see reaches `main` until someone runs the command. Found by the documentation review on 2026-10-21.

## Expected behaviour

CI runs `claude plugin validate .` on every PR and on every push to `main`, and a PR cannot merge when it fails.

## Solution requirements

- Planning: Claude plan mode. CI only, so this is not a release.
- Add a step to the workflow that installs Claude Code (`npm install -g @anthropic-ai/claude-code`, pinned to a version, or the install script) and runs `claude plugin validate .`. Check whether the command needs a login; if it does, and no token-free way exists, write that in the issue and keep the by-hand rule instead.
- Pin the install by version, as the actions are pinned by hash (`REFERENCE.md` "Security").
- Keep the job inside the 10-minute limit of the workflow.
- Update `docs/development.md` step 5 and `.claude/skills/workflow-common/REFERENCE.md` "Commands" to say CI runs it too.

## Acceptance criteria

- [x] CI runs `claude plugin validate .` on ubuntu, macOS and Windows, or the issue records why it cannot.
- [x] A PR that breaks a manifest fails CI.
- [x] `docs/development.md` and `REFERENCE.md` say what CI runs.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

Scope, 2026-12-30: CI does not run the validation on macOS, because the macOS job is paused (#244). The step stands in the job that all systems share, so macOS gets it when that job is turned on again.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: the check goes into the two required jobs, with a fixed version of Claude Code and no login. macOS stays off (#244), and the issue says why.
- Difference: both install the package for the whole machine. The plan runs it with `npx`, which needs one line less.
- Taken from the blind plans: the check of the plugin's own manifest (Codex); the sentence in `README.md` (Copilot).
- Taken from the plan review: the broken manifest must fail this step and no earlier one, and its red commit is on purpose (Codex); the exact command is tried with no login (Codex); the reason for macOS stands in the issue (both).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
