---
kind: "issue"
number: 466
title: "Update actions/checkout to 7.0.1"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-30T12:12:43Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/466"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,29]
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

- [ ] `actions/checkout` 7.0.1 is on `main`.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and so does CI.
