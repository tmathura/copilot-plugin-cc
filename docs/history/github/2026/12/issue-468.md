---
kind: "issue"
number: 468
title: "Update typescript to 7.1.2"
state: "open"
state_reason: null
labels: ["enhancement","question"]
author: "tmathura"
created_at: "2026-12-30T12:12:51Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/468"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,29]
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

- [ ] `typescript` 7.1.2 is on `main`.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and so does CI.
