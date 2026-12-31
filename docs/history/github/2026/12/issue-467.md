---
kind: "issue"
number: 467
title: "Update actions/setup-node to 7.2.0"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-30T12:12:47Z"
updated_at: "2026-12-31T02:37:59Z"
closed_at: "2026-12-31T02:37:29Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/467"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,39]
---

# Issue #467: Update actions/setup-node to 7.2.0

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T12:12:47Z, https://github.com/tmathura/copilot-plugin-cc/issues/467

## Problem

Dependabot PR: https://github.com/tmathura/copilot-plugin-cc/pull/176

`actions/setup-node` is at version 6.3.0. Version 7.2.0 is out. This is a new major version. Release notes: https://github.com/actions/setup-node/releases/tag/v7.2.0

## Expected behaviour

The repo uses `actions/setup-node` 7.2.0, and all commands pass as before.

## Solution requirements

- Before the branch is made, do point 1 of "Dependabot" in docs/development.md for this issue, and stop when it is closed or has "question" then. Make the change as point 4 there says.
- Only `.github/workflows/pull-request-ci.yml` changes, unless a command fails because of the new version.
- The Node version that CI uses stays the same.

## Acceptance criteria

- [x] `actions/setup-node` 7.2.0 is on `main`.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and so does CI.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on all points: point 1 of "Dependabot" before the branch, one line in `.github/workflows/pull-request-ci.yml` from the checked commits of PR #176, `node-version: 22` and `cache: npm` stay, and CI on Ubuntu and Windows is the proof.
- Taken from Copilot CLI: a look at the release notes for a change of the inputs that the workflow uses. There is none.
- Not taken: write the line by hand at once (Codex and Copilot CLI name it as simpler). The rule asks for the checked commits of Dependabot first.
- Taken from the plan review: the look at `main` and at the head of the PR before the pick, `npm ci` before the checks, and a look at `main` after the merge.
- Rejected in the plan review (Copilot CLI): a word on the label `question` (issue #94 decided that this update runs as a normal ticket).

Plan review: 1 rounds, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-12-30T13:01:55Z, https://github.com/tmathura/copilot-plugin-cc/issues/467#issuecomment-8221719785

Plan review round 1 (2026-12-30): Codex needs-attention, 3 findings; Copilot CLI approve, 3 findings

fixed: Codex: the plan does not look at main first and does not compare the fetched tip with the head that was read

fixed: Codex: the plan stops at the CI of the PR and does not look at main after the merge

fixed: Codex: the plan leaves out npm ci before the checks

fixed: Copilot CLI: the plan leaves out the look at main and at the head of PR #176

fixed: Copilot CLI: the pick can bring more files than the workflow file

rejected: Copilot CLI: the plan does not say that a new major version normally waits for the owner: by design: issue #94 says that the updates of these two actions run as normal tickets, so the issue has no such label
