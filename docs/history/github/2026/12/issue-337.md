---
kind: "issue"
number: 337
title: "Fix the problems in the third draft security advisory"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-26T17:20:06Z"
updated_at: "2026-12-26T19:19:32Z"
closed_at: "2026-12-26T19:19:32Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/337"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,45]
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


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree on the cause and on both parts of the fix.
- Taken from the blind plans: the two command files are part of the change (Codex, Copilot), older git versions (Codex), the list of docs and specs (Copilot).
- Taken from the plan review: one helper for each git process of the plugin, another text for the error, more tests of failure paths, and two limits in the README (Codex, Copilot).
- Plan review: 2 rounds, Codex and Copilot `needs-attention` in both. Rejected: a variable in the commands of the size check (Codex; Claude Code allows only commands that start with `git` there), another language for git's messages (Copilot; git's own message is always shown), a test of git's own handling of one variable (Copilot; it does not test the plugin), variable names in another letter case (Copilot; tried, Node passes the plugin's value).

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/337-fix-third-security-advisory/
