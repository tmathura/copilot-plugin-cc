---
kind: "issue"
number: 280
title: "Do not count a CodeRabbit thread reply as a review in the poll"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-25T13:28:24Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/280"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,31]
---

# Issue #280: Do not count a CodeRabbit thread reply as a review in the poll

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-25T13:28:24Z, https://github.com/tmathura/copilot-plugin-cc/issues/280

## Problem

`poll-reviews.mjs` says that CodeRabbit is done with a head as soon as a review by CodeRabbit names that head (`reviewedHead` in `.claude/skills/workflow-common/poll-reviews.mjs`). But GitHub also makes such a review when CodeRabbit only answers in a thread. That review has no text and is no review of the head.

Seen in PR #278 on 2026-12-25: CodeRabbit was rate limited on head `0d86dce` and had not reviewed it. A reply in a thread gave it a review with an empty body on that head, and the poll ended with "all reviewers done". The run saw the rate limit in the check run and waited for the real review. Without that look, the PR could be merged with no CodeRabbit review of its last head.

## Expected behaviour

The poll waits until CodeRabbit has reviewed the head. A reply in a thread does not end the wait.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Change `poll-reviews.mjs` and its header.
- A real CodeRabbit review of the head still ends the wait, also one whose findings are all in threads.
- #187 and #255 also change `poll-reviews.mjs`: run them one after the other.

## Acceptance criteria

- [ ] A CodeRabbit review that holds only replies in threads does not end the wait, with a test.
- [ ] A real CodeRabbit review of the head ends the wait, with a test.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
