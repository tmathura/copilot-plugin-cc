---
kind: "issue"
number: 255
title: "Count a CodeRabbit review that is carried forward in the review poll"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-23T20:39:30Z"
updated_at: "2026-12-30T22:42:38Z"
closed_at: "2026-12-27T16:39:47Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/255"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,41]
---

# Issue #255: Count a CodeRabbit review that is carried forward in the review poll

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-23T20:39:30Z, https://github.com/tmathura/copilot-plugin-cc/issues/255

## Problem

`poll-reviews.mjs` counts a CodeRabbit review only when its check run summary starts "Result: Success - Review completed" (`.claude/skills/workflow-common/poll-reviews.mjs:16-20`, `:111`). When CodeRabbit finds nothing new on a head, it can report "Result: Success - Prior review carried forward" instead. The poll then waits for a review that never comes, until it times out.

claude-runway tracks the same problem in tmathura/claude-runway#59.

## Expected behaviour

A successful CodeRabbit check run on the head whose summary starts "Result: Success - Prior review carried forward" counts as a review of that head.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Change `poll-reviews.mjs` and its header.
- Name the case in `reviewers/coderabbit.md`.
- Add a test in `tests/poll-reviews.test.mjs`.
- #187 also changes `poll-reviews.mjs`: run them one after the other.

## Acceptance criteria

- [x] A carried-forward CodeRabbit run on the head ends the wait, with a test.
- [x] Other CodeRabbit results are counted as before.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: the check of the summary text also takes `Result: Success - Prior review carried forward`. All other conditions stay. The header and `reviewers/coderabbit.md` name the case.
- Taken from Copilot: a test with a carried-forward run that also names a pause or a limit.
- Plan review: 1 round, Codex and Copilot `needs-attention`. All findings are applied: the word boundary holds for both phrases, and tests for a run that is not completed and for a summary that names a limit.

loop ended: no finding changed a requirement or a contract
