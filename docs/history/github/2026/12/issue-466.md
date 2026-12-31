---
kind: "issue"
number: 466
title: "Update actions/checkout to 7.0.1"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-30T12:12:43Z"
updated_at: "2026-12-31T01:55:56Z"
closed_at: "2026-12-31T01:55:27Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/466"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,39]
---

# Issue #466: Update actions/checkout to 7.0.1

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T12:12:43Z, https://github.com/tmathura/copilot-plugin-cc/issues/466

## Problem

Dependabot PR: https://github.com/tmathura/copilot-plugin-cc/pull/89

`actions/checkout` is at version 6.0.2. Version 7.0.1 is out. This is a new major version. Release notes: https://github.com/actions/checkout/releases/tag/v7.0.1

## Expected behaviour

The repo uses `actions/checkout` 7.0.1, and all commands pass as before.

## Solution requirements

- Before the branch is made, do point 1 of "Dependabot" in docs/development.md for this issue, and stop when it is closed or has "question" then. Make the change as point 4 there says.
- Only `.github/workflows/pull-request-ci.yml` changes, unless a command fails because of the new version.
- The checkout must still not keep the GitHub token (`persist-credentials: false`).

## Acceptance criteria

- [x] `actions/checkout` 7.0.1 is on `main`.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and so does CI.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on all points: point 1 of "Dependabot" before the branch, one line in `.github/workflows/pull-request-ci.yml` from the checked commits of PR #89, `persist-credentials: false` stays, and CI on Ubuntu and Windows is the proof.
- Taken from Codex: the new rule on pull requests from a fork holds for two other triggers, so the workflow needs no other change.
- Not taken: write the line by hand at once (Codex and Copilot CLI name it as simpler). The rule asks for the checked commits of Dependabot first.
- Taken from the plan review: the look at `main` and at the head of the PR before the pick, `npm ci` before the checks, and a look at `main` after the merge.
- Rejected in the plan review (Copilot CLI): a word on the label `question` (issue #94 decided that this update runs as a normal ticket); the action never writes the token (the CI log of PR #89 shows that it writes and removes it).

Plan review: 1 rounds, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-12-30T13:01:51Z, https://github.com/tmathura/copilot-plugin-cc/issues/466#issuecomment-8221717958

Plan review round 1 (2026-12-30): Codex needs-attention, 5 findings; Copilot CLI approve, 4 findings

fixed: Codex: step 2 names PR #89 and version 7.0.1 as fixed, also when the issue changed before the branch

fixed: Codex: the plan does not compare the fetched tip with the head that was read, and does not look at main first

fixed: Codex: the look at the log misses a cleanup of the token that failed with a warning

fixed: Codex: the plan stops at the CI of the PR and does not look at main after the merge

fixed: Codex: the plan leaves out npm ci before the checks

fixed: Copilot CLI: the first step of point 4 is missing, to leave out a version that main has already

fixed: Copilot CLI: PR #89 can have moved to another version

rejected: Copilot CLI: the plan does not say what happens to the label question for a new major version: by design: issue #94 says that the updates of these two actions run as normal tickets, so the issue has no such label

rejected: Copilot CLI: the action never writes the token, so the log cannot show its removal: wrong: the CI log of PR #89 shows that version 7.0.1 writes the token to a file and removes it in the same step
