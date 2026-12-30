---
kind: "issue"
number: 227
title: "Fix the problem in the open draft security advisory"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T15:48:20Z"
updated_at: "2026-12-30T22:42:15Z"
closed_at: "2026-12-23T21:00:56Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/227"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,36]
---

# Issue #227: Fix the problem in the open draft security advisory

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-22T15:48:20Z, https://github.com/tmathura/copilot-plugin-cc/issues/227

## Problem

This repo has an open draft security advisory, GHSA-xrxv-rhwg-w4pj. Only the owner can read it. It holds the problem, the evidence and the fix.

Read it with `gh api repos/tmathura/copilot-plugin-cc/security-advisories/GHSA-xrxv-rhwg-w4pj --jq .description`, signed in as the owner.

## Expected behaviour

The problem in the advisory is fixed and released, and the advisory is published.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Make the fix that the advisory describes.
- Do not put details of the problem in this issue. The PR shows the fix, so merge and release it soon after it is opened.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.
- After the release, the owner sets the severity and the fixed version in the advisory, and publishes it.

## Acceptance criteria

- [x] The test that the advisory describes is in the test suite and passes.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
- [x] The fixed version is released.
- [x] The advisory is published.


Bug notes: .specify/bugs/227-fix-draft-security-advisory/
