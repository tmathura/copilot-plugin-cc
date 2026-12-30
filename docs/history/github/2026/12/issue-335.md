---
kind: "issue"
number: 335
title: "Fix the problem in the second draft security advisory"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-26T17:03:10Z"
updated_at: "2026-12-26T17:17:12Z"
closed_at: "2026-12-26T17:17:12Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/335"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,45]
---

# Issue #335: Fix the problem in the second draft security advisory

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T17:03:10Z, https://github.com/tmathura/copilot-plugin-cc/issues/335

## Problem

This repo has an open draft security advisory, GHSA-8q7v-546x-9xv6. Only the owner can read it. It holds the problem, the evidence and the fix.

Read it with `gh api repos/tmathura/copilot-plugin-cc/security-advisories/GHSA-8q7v-546x-9xv6 --jq .description`, signed in as the owner.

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

- Codex and Copilot (blind plans) and Claude agree on the cause and on the place of the fix.
- They differ on the form. Codex and Copilot prefer an option on the one git call. The plan uses one more entry in the shared list of safe git options, as the advisory says, because it also covers later calls. Copilot names it as a second layer.
- Taken from the plan review: the test proves its own setup on Windows and on Linux (Codex, Copilot), the notice at the top of the changed file (Copilot), the release steps, and a more exact scope sentence (Codex).
- Plan review: 1 round, Codex `needs-attention`, Copilot `approve`. All findings were applied.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/335-fix-second-security-advisory/
