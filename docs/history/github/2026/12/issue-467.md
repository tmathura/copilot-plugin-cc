---
kind: "issue"
number: 467
title: "Update actions/setup-node to 7.2.0"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-30T12:12:47Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/467"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,29]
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

- [ ] `actions/setup-node` 7.2.0 is on `main`.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and so does CI.
