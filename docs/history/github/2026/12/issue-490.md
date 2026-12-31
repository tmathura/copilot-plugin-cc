---
kind: "issue"
number: 490
title: "Fix the problem in the fourth draft security advisory"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-31T07:46:18Z"
updated_at: "2026-12-31T09:58:11Z"
closed_at: "2026-12-31T09:52:21Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/490"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,46]
---

# Issue #490: Fix the problem in the fourth draft security advisory

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T07:46:18Z, https://github.com/tmathura/copilot-plugin-cc/issues/490

## Problem

This repo has an open draft security advisory, GHSA-pcr5-v2wc-3j6v. Only the owner can read it. It holds the problem, the evidence and the fix.

Read it with `gh api repos/tmathura/copilot-plugin-cc/security-advisories/GHSA-pcr5-v2wc-3j6v --jq .description`, signed in as the owner.

## Expected behaviour

The problem in the advisory is fixed and released, and the advisory is published.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Make the fix that the advisory describes.
- Do not put details of the problem in this issue. The PR shows the fix, so merge and release it soon after it is opened.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.
- After the release, the advisory gets the fixed version and is published.

## Acceptance criteria

- [x] The tests that the advisory describes are in the test suite and pass.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
- [x] The fixed version is released.
- [x] The advisory is published.


## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on the cause and on the fix: a tag with a random name for each prompt, and a sentence that calls the text of the repo data.
- Taken from Codex: the reading guide of the review gate moves out of the repo part.
- Dropped: to escape or remove the closing tag in the text of the repo. It changes the text that is reviewed.
- Taken from the plan review: the sentence on data also covers the patch files and has tests, a test with a folder and a file for the path, the empty reading guide outside Git, and the order of the release steps.
- Rejected in the plan review: nothing.

Plan review: 1 rounds, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

Bug notes: .specify/bugs/490-fix-fourth-security-advisory/

***

**Comment** by `tmathura`, 2026-12-31T09:37:13Z, https://github.com/tmathura/copilot-plugin-cc/issues/490#issuecomment-8250293118

Plan review round 1 (2026-12-31): Codex needs-attention, 5 findings; Copilot CLI approve, 3 findings

fixed: Codex: a file name cannot hold the slash of the closing tag, so the test needs a folder and a file

fixed: Codex: the check of the text after the part cannot pass for the two review prompts, which end with the closing tag

fixed: Codex: the plan does not say that the issue gets no detail and that the release is prepared before the PR

fixed: Codex: the planned sentence on data does not cover the patch files

fixed: Codex: the text on Principle IV promises too much

fixed: Copilot CLI: the check of the text after the part has a meaning only for the gate

fixed: Copilot CLI: the plan does not name the empty reading guide outside Git

fixed: Copilot CLI: no test checks the sentence on data when patch files are used

loop ended: no finding changed a requirement or a contract
