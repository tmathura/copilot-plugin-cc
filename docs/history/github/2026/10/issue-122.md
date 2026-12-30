---
kind: "issue"
number: 122
title: "Handle a review or comment with no user in poll-reviews"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:13:22Z"
updated_at: "2026-12-30T22:39:08Z"
closed_at: "2026-10-27T11:05:59Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/122"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,66]
---

# Issue #122: Handle a review or comment with no user in poll-reviews

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:22Z, https://github.com/tmathura/copilot-plugin-cc/issues/122

## Problem

`.claude/skills/workflow-common/poll-reviews.mjs` reads `r.user.login` and `c.user.login` without a guard (lines 262, 264, 268), while line 275 guards `s.creator?.login`. GitHub returns `user: null` for a review or comment whose account was deleted. The poll then throws a `TypeError` and exits 1, which the workflow reads as "timed out", instead of the documented exit 2 for a `gh` or data problem. Found by code review on 2026-10-21, from the code; not seen in a run.

## Expected behaviour

A review or comment with no user is skipped. The poll keeps waiting for the reviewers it knows.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Use `?.login` at the three places, as line 275 does, and skip an entry with no login.
- Add a case to `tests/poll-reviews.test.mjs` with a `user: null` review.
- Count CodeRabbit as done when its check run on the head SHA (app `coderabbitai`, name `CodeRabbit`)
  has the conclusion `success`, with the same "paused" and "rate limited" exclusions as the commit
  status. Read `commits/<sha>/check-runs` for it. Add a test with a clean CodeRabbit review that has
  only a check run.

## Acceptance criteria

- [x] A review or comment with `user: null` does not crash the poll.
- [x] `tests/poll-reviews.test.mjs` covers it.
- [x] A clean CodeRabbit review that reports only a successful check run ends the wait.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

Scope change 2026-10-27: added the CodeRabbit check run. On PR #145 and PR #146, CodeRabbit finished
a clean review of the head ("No actionable comments", its `CodeRabbit` check run `success`), but it
posted no review object and no commit status, so `poll-reviews.mjs` timed out with "still pending:
coderabbit" both times. The poll reads only `commits/<sha>/statuses`, and CodeRabbit now reports
through a check run.

Scope change 2026-10-27 (review rounds 1 and 2): the status and the check run use one shared
exclusion, "paused", "rate limit" or "limit reached", in place of the status's "paused" and "rate
limited". What the run says when paused or limited is not known, and CodeRabbit's comment says
"Review limit reached"; a missed rejection would end the wait with no review of the head. "skipped"
is not excluded, because a clean review can mention skipped files. Review rounds 4 and 5: a run
counts only when its summary starts "Result: Success - Review completed" (the text of real clean
runs), because a run that skipped the review (a draft, for example) also ends with success.

## Plan comparison

- Codex, Copilot and Claude agree: `?.login` at the three places, a `commits/<sha>/check-runs` read in
  the same `try` as the other reads, `items()` unwrapping `check_runs`, and a CodeRabbit check of app
  `coderabbitai`, name `CodeRabbit`, status `completed`, conclusion `success`, with the paused and
  rate-limited exclusions; tests; the REFERENCE.md end-rule line.
- Codex adds: keep the "Currently processing" veto, and test it with a successful run. Taken.
- Copilot adds: match the exclusions on both `output.title` and `output.summary`, since what
  CodeRabbit writes there when paused is not known. Taken.
- Claude checked the real check runs on the PR #145 and #146 heads (title "Finished", summary
  "Result: Success - Review completed").
- Plan review (5 rounds, both approve in round 5) added tests: null-user comments that say
  "Currently processing" or "Review finished", a run with no `output`, `app: null`, other
  conclusions, page two, a run that shows on the second try, and a failed read of each endpoint.
  Stated limits: a success on the head counts also while a re-run of the same head is going, and a
  status that skipped the review counts (`main`'s rule for the status); the read runs on every try.
  (Code review later limited the run to the summary of a real clean review; see the scope lines.) Rejected: reading check runs only while CodeRabbit is pending, a
  `check_name` filter, and a change to the "Bot reviewers" table.
