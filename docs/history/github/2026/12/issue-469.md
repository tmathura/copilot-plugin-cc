---
kind: "issue"
number: 469
title: "Update the npm group"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-30T12:12:53Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/469"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,32]
---

# Issue #469: Update the npm group

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T12:12:53Z, https://github.com/tmathura/copilot-plugin-cc/issues/469

## Problem

Dependabot PR: https://github.com/tmathura/copilot-plugin-cc/pull/464

These npm packages have a newer minor or patch version:

| Package | From | To | Release notes |
| --- | --- | --- | --- |
| `@types/node` | 25.9.9 | 25.9.13 | https://github.com/DefinitelyTyped/DefinitelyTyped/commits/HEAD/types/node |

## Expected behaviour

The repo uses these versions, and all commands pass as before.

## Solution requirements

- Before the branch is made, do point 1 of "Dependabot" in docs/development.md for this issue, and stop when it is closed or has "question" then. Make the change as point 4 there says.
- Only `package.json` and `package-lock.json` changes, unless a command fails because of a new version.

## Acceptance criteria

- [ ] Each version in the table is on `main`.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and so does CI.
