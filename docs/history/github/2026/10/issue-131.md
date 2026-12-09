---
kind: "issue"
number: 131
title: "Run claude plugin validate in CI"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-21T09:13:48Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/131"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,31]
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

- [ ] CI runs `claude plugin validate .` on ubuntu, macOS and Windows, or the issue records why it cannot.
- [ ] A PR that breaks a manifest fails CI.
- [ ] `docs/development.md` and `REFERENCE.md` say what CI runs.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
