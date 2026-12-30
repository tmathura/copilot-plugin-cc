---
kind: "issue"
number: 186
title: "Time the Copilot drop check of a re-trigger from the re-trigger itself"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-18T23:40:50Z"
updated_at: "2026-12-30T22:40:54Z"
closed_at: "2026-12-27T19:24:37Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/186"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,41]
---

# Issue #186: Time the Copilot drop check of a re-trigger from the re-trigger itself

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:40:50Z, https://github.com/tmathura/copilot-plugin-cc/issues/186

## Problem

`.claude/skills/workflow-common/poll-reviews.mjs:161-162` takes Copilot's request time from the PR's own data: the later of the head's first check suite and the newest `review_requested` event. After a timeout (exit 1), the loop triggers Copilot again (`PR-REVIEW-LOOP.md:81-82`). #140 found that a dropped request leaves no `review_requested` event. So when the re-trigger is dropped, the request time stays at the first request. The first request's `copilot_work_started` event then counts as a start (lines 162 and 168), exit 4 never comes, and the second poll waits the full 30 minutes.

Another repo with a similar workflow fixed the same fault in its wait script (2026-11-25).

## Expected behaviour

A re-trigger that Copilot drops is reported as exit 4 about 2 minutes after the re-trigger. A Copilot review of the head that lands between the two requests still ends the wait.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- First check on a PR whether a dropped `gh pr edit --add-reviewer "@copilot"` leaves a `review_requested` event. Write the result in the PR.
- Add an optional `--requested-at <yyyy-mm-ddThh:mm:ssZ>`, noted with `date -u +%FT%TZ` before the re-trigger. The start check and the 2-minute clock use it. The review match does not change. Without the option, the poll works as today.
- Update `PR-REVIEW-LOOP.md` step 1, the timeout paragraph, and `workflow-auto/SKILL.md:143`.
- #187 changes the same file: run them one after the other.

## Acceptance criteria

- [x] Tests in `tests/poll-reviews.test.mjs`: a dropped re-trigger gives exit 4 near 2 minutes; a review between the requests gives exit 0; without the option nothing changes.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: `--requested-at` gives the time of the new request; a start counts only from then on, and the 2 minutes run from then on. A review of the same head still counts. Without the option nothing changes.
- Difference: both take the time from the clock of the computer. The plan takes it from GitHub's answer, because a wrong clock would give a wrong result (plan review, both).
- Taken from the plan review: the time belongs to one head and goes away at a new push (Codex); the test starts the poll 90 seconds after the request (Codex); the check suites are not read with the option (Codex); step 1 of the loop names the option (both).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
