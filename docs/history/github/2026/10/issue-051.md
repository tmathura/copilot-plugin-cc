---
kind: "issue"
number: 51
title: "Upgrade Spec Kit to the v1.1.3 release"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-13T08:38:46Z"
updated_at: "2026-12-30T22:37:19Z"
closed_at: "2026-10-13T11:41:48Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/51"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,26]
---

# Issue #51: Upgrade Spec Kit to the v1.1.3 release

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-13T08:38:46Z, https://github.com/tmathura/copilot-plugin-cc/issues/51

## Problem
The repo uses Spec Kit 1.1.2.dev0, a build from the main branch. The newest release is v1.1.3.

## Expected behaviour
The repo's Spec Kit files and docs match the v1.1.3 release. The docs install and upgrade Spec Kit from a release tag, not from main.

## Solution requirements
- Install the CLI from the `v1.1.3` tag and run `specify integration upgrade claude`.
- Commit the changed managed files.
- Update the version, the install command and the upgrade steps in `docs/development.md`.
- Leave the shared files the upgrade skipped as they are, because they match a clean 1.1.3 install.

## Acceptance criteria
- [x] `.specify/integration.json` and `.specify/init-options.json` say 1.1.3
- [x] The manifest hashes match the files
- [x] `docs/development.md` names 1.1.3 and installs from a release tag
- [x] `npm test`, `npm run build` and `npm run check-version` pass
