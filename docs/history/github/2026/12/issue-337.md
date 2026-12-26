---
kind: "issue"
number: 337
title: "Fix the problems in the third draft security advisory"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-26T17:20:06Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/337"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,33]
---

# Issue #337: Fix the problems in the third draft security advisory

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T17:20:06Z, https://github.com/tmathura/copilot-plugin-cc/issues/337

## Problem

This repo has an open draft security advisory, GHSA-xgvp-p35f-64c7. Only the owner can read it. It holds the problem, the evidence and the fix.

Read it with `gh api repos/tmathura/copilot-plugin-cc/security-advisories/GHSA-xgvp-p35f-64c7 --jq .description`, signed in as the owner.

## Expected behaviour

The problem in the advisory is fixed and released, and the advisory is published.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Make the fix that the advisory describes.
- Do not put details of the problem in this issue. The PR shows the fix, so merge and release it soon after it is opened.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.
- After the release, the advisory gets the fixed version and is published.

## Acceptance criteria

- [ ] The test that the advisory describes is in the test suite and passes.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
- [ ] The fixed version is released.
- [ ] The advisory is published.
