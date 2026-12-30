---
kind: "issue"
number: 140
title: "Detect a dropped Copilot review request in the PR review loop"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-24T20:26:23Z"
updated_at: "2026-12-30T22:39:49Z"
closed_at: "2026-10-26T22:19:03Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/140"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,122]
---

# Issue #140: Detect a dropped Copilot review request in the PR review loop

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-24T20:26:23Z, https://github.com/tmathura/copilot-plugin-cc/issues/140

## Problem

GitHub Copilot code review drops a review request without any error when the request arrives
while Copilot is still reviewing an earlier push of the same PR. A dropped request leaves no
trace: no `review_requested` event and no `copilot_work_started` event on the PR timeline, and no
review ever arrives. Seen on another repo's PR on 2026-10-21: two pushes one minute apart, each
followed by a Copilot request. The second request was dropped, and the wait sat silent for
17 minutes until a person asked what was happening.

This repo's PR review loop cannot tell a dropped request from a slow review:

- `.claude/skills/workflow-common/poll-reviews.mjs:34` counts Copilot as done only when it has a
  review on the head SHA. The script never reads the PR timeline, so it cannot see whether
  Copilot started.
- `poll-reviews.mjs:54-78` polls 60 times, 30 s apart, and exits 1 only after 30 minutes.
- `.claude/skills/workflow-common/REFERENCE.md:484-485` says to trigger Copilot again if it "has
  not started 3 minutes after the push", but not while a review of the same SHA is running. No
  step says how to tell either case, and the poll is one background call that prints nothing until
  it ends. A re-trigger can land on a running review and be dropped.
- On a timeout, `REFERENCE.md:527-531` triggers once more and polls another 30 minutes, then asks
  the owner. `.claude/skills/workflow-auto/SKILL.md:137` retries until 3 timeouts in a row, then
  marks the ticket Not done and stops the whole run. A dropped request can cost up to 90 minutes
  before anything is recorded.

The timeline does show a start here. On PR #106, each of the 6 Copilot requests got a
`copilot_work_started` event 25 to 36 s after its `review_requested` event
(`gh api repos/tmathura/copilot-plugin-cc/issues/106/timeline`).

## Expected behaviour

- The wait knows when Copilot was requested for the head: the push or the re-trigger.
- When the PR timeline holds no `copilot_work_started` event at or after the request time two
  minutes after that time, or after the wait started if that is later, the wait ends and reports
  that Copilot dropped the request.
- The loop then requests Copilot once more and waits again with the new request time.
- When the second request is dropped too, the loop records "Copilot: not available (request
  dropped twice)" in the PR body's Review rounds, as REFERENCE.md "PR review loop" allows for an
  unavailable reviewer, and goes on without Copilot for that head. The run does not hang and does
  not stop.
- A request that Copilot started on still waits for its review, up to the current limit.
- CodeRabbit's wait does not change.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- `poll-reviews.mjs`: take the Copilot request time as an argument, or read it from the
  timeline's latest `review_requested` event for Copilot on this PR. Read
  `repos/tmathura/copilot-plugin-cc/issues/<pr>/timeline` with the existing `gh` helper. Exit
  with a new code, for example 4, for a dropped request, and print which reviewer and the request
  time. Keep exit 0, 1 and 2 as they are.
- `REFERENCE.md` "PR review loop", step 1 and the timeout paragraph: replace the 3-minute rule
  with the exit-4 handling (request once more, wait again; after a second drop, mark Copilot not
  available for this head). Update the usage comment at the top of the script and the "Bot
  reviewers" note, so the two stay in step.
- `workflow-auto` "A bot reviewer's poll times out" row: add the exit-4 case. A second drop marks
  Copilot not available for that head; it does not count toward the 3-timeouts rule and does not
  stop the run.
- `tests/poll-reviews.test.mjs`: the script cannot call GitHub in CI. Make the timeline read
  testable, for example with a `gh` stub on the PATH, and cover: no start event after two
  minutes (exit 4, with a short test grace); a start event then a review (exit 0); a start event
  and no review (keeps waiting, then exit 1).
- CodeRabbit rate limit: `poll-reviews.mjs` (`headStatusDone`) counts any CodeRabbit `success`
  status on the head as done unless its description says "paused". A rate-limited CodeRabbit sets
  `success` with the description "Review rate limited" and posts no review, so the poll ends at
  once while nothing reviewed the head. Seen on PR #142 (2026-10-26). Treat "rate limited" like
  "paused" (not done), and test it with the same `gh` stub.

## Acceptance criteria

- [x] A dropped Copilot request is reported within about two minutes of the request, not after
      the 30-minute budget.
- [x] After a drop, the loop requests Copilot once more and waits again.
- [x] A second drop is recorded as "Copilot: not available" in the PR body's Review rounds, and
      the loop ends for that head without asking and without stopping a `workflow-auto` run.
- [x] A request that Copilot started on still waits for its review, and a review on the head
      still ends the wait with exit 0.
- [x] `REFERENCE.md`, `workflow-auto` and the script's usage comment say the same thing about the
      exit codes.
- [x] Tests cover the drop, the start then review, and the start with no review, with no call to
      GitHub.
- [x] A CodeRabbit `success` status "Review rate limited" on the head does not end the wait.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

- Codex, Copilot and Claude agree: read the PR timeline, exit 4 for a dropped request, a
  2-minute window, a review on the head always wins, "rate limited" treated like "paused", and the
  docs and the `workflow-auto` row updated.
- Request time: Codex wanted an explicit time argument from the push or re-trigger; Copilot an
  optional argument with the newest Copilot `review_requested` as the fallback. Both noted that a
  dropped request leaves no event, so that event can belong to an earlier push. Claude takes the
  later of that event and the head's earliest check-suite time (GitHub makes suites at the push):
  both are GitHub times, so there is no argument and no local clock to mix in.
- The plan review moved the 2-minute window to the local clock only (poll start + 2 minutes), so
  clock skew cannot cause a false drop; a poll that starts late reports a drop 2 minutes after its
  own start.
- A retry keeps the push time as the request time: if the first request only started late, its
  start belongs to this head and its review is coming (a Codex point, rejected with this reason).
- Codex's option to leave Copilot out after it is unavailable, so CodeRabbit can still finish, is
  taken as `--no-copilot`.
- Tests: Copilot wanted a `gh` stub on the PATH with a `.cmd` wrapper on Windows, which Node cannot
  start without a shell. Claude moves the loop into an exported `pollReviews` and injects the `gh`
  reads, the clock and the sleep, as `docs/conventions.md` asks; the fake returns the real
  `--paginate --slurp` page shapes (a check-suites page is an object).
- CodeRabbit's "Review finished" bound stays as it is (the issue keeps CodeRabbit's wait); the
  rate-limit fix adds no new procedure.
- Written limits: a late start of an earlier push's review can count as a start (the poll then
  times out, as today); a head whose first check suite comes after Copilot's start can give a false
  drop; a paused CodeRabbit that finishes between an exit-4 poll and the next is seen only after
  the timeout re-trigger.
- Plan review: 6 rounds with Codex and Copilot; both approve in round 6.

2026-10-26: scope: added the CodeRabbit rate-limit case of poll-reviews.mjs, found on PR #142 (#141). Same script and the same kind of problem: the wait cannot tell a reviewer that will not review.

***

**Comment** by `tmathura`, 2026-10-26T17:58:58Z, https://github.com/tmathura/copilot-plugin-cc/issues/140#issuecomment-6423516664

Overlap note: #141 edits the same files (`.claude/skills/workflow-common/REFERENCE.md` "PR review loop" and `.claude/skills/workflow-manual/SKILL.md`). Run the two one after another, not at the same time, to avoid merge conflicts.
