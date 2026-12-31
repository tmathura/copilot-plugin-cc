---
kind: "issue"
number: 468
title: "Update typescript to 7.1.2"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-30T12:12:51Z"
updated_at: "2026-12-31T03:18:35Z"
closed_at: "2026-12-31T03:18:15Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/468"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,42]
---

# Issue #468: Update typescript to 7.1.2

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T12:12:51Z, https://github.com/tmathura/copilot-plugin-cc/issues/468

## Problem

Dependabot PR: https://github.com/tmathura/copilot-plugin-cc/pull/211

`typescript` is at version 6.0.3. Version 7.1.2 is out. This is a new major version. Release notes: https://github.com/microsoft/TypeScript/releases

## Expected behaviour

The repo uses `typescript` 7.1.2, and all commands pass as before.

## Solution requirements

- Before the branch is made, do point 1 of "Dependabot" in docs/development.md for this issue, and stop when it is closed or has "question" then. Make the change as point 4 there says.
- Only `package.json` and `package-lock.json` changes, unless a command fails because of the new version.
- `npm run build` must find a type error as before.

## Acceptance criteria

- [x] `typescript` 7.1.2 is on `main`.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and so does CI.

Scope, 2026-12-30: The update to the new major version is taken, on these conditions: the type check and all tests pass, and the type check still finds errors that are put in on purpose. When a condition fails, the ticket waits for the owner. The owner allowed the run to decide this.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on the change: only `package.json` and `package-lock.json`, from the checked commits of PR #211, and a planted type error as the proof that the type check still works.
- Taken from Codex: ask the installed `tsc` for its version, so that the check does not run on an older copy.
- Taken from Copilot CLI: look at the Node version that the package needs. It is 16.20 or newer, and the plugin asks for 22.
- Added by Claude: four planted errors in place of one, each compared with version 6.0.3.
- Taken from the plan review: the look at `main` and at the head of the PR before the pick; the label comes back when a condition fails; both versions must read the same files with the same options; a check of the lockfile and of the Node version; a look at `main` after the merge.
- Rejected in the plan review: nothing.

Plan review: 1 rounds, Codex needs-attention, Copilot CLI needs-attention; exit: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-12-30T13:02:00Z, https://github.com/tmathura/copilot-plugin-cc/issues/468#issuecomment-8221721799

Plan review round 1 (2026-12-30): Codex needs-attention, 4 findings; Copilot CLI needs-attention, 6 findings

fixed: Codex: the plan does not compare the fetched tip with the head that was read, and does not name the case of a failed check

fixed: Codex: the plan does not look at main first and has no case for a closed PR

fixed: Codex: the label question must stay when the owner holds the ticket for another reason

fixed: Codex: the plan stops at the CI of the PR and does not look at main after the merge

fixed: Copilot CLI: the label question goes off before the trial, and the plan does not say what happens when a condition fails

fixed: Copilot CLI: the planted errors do not show that both versions read the same files and options

fixed: Copilot CLI: the comparison of the planted errors needs the same files for both versions

fixed: Copilot CLI: an update by hand can change more than the plan names, and nothing checks it

fixed: Copilot CLI: nothing checks that the lockfile has the packages for each platform, and that macOS has no CI job

fixed: Copilot CLI: the check of the Node version has no pass condition
