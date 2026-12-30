---
kind: "issue"
number: 280
title: "Do not count a CodeRabbit thread reply as a review in the poll"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-25T13:28:24Z"
updated_at: "2026-12-27T16:04:01Z"
closed_at: "2026-12-27T16:04:01Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/280"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,41]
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


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: a CodeRabbit review of the head with no text counts only when it starts a thread of its own. A review with text counts, as before.
- They differ on the read. Codex and Copilot read all review comments of the PR and match the review id. The plan reads the comments of that one review.
- Taken from Codex: a test that a reply review does not hide the review limit, and one that a comment of another review does not count.
- Plan review: 1 round, Codex and Copilot `needs-attention`. Applied: each empty review is read, not only the first (Copilot); the read uses the shared read function (both); the fake `gh` tells the two kinds of comments apart, and the present fixture gets a body (Codex). Rejected: exit 5 does not exist (Copilot): it is on `main` since #286.

loop ended: no finding changed a requirement or a contract
