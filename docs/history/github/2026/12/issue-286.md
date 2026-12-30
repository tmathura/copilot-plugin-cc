---
kind: "issue"
number: 286
title: "Skip a rate-limited CodeRabbit in the review poll"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-25T17:23:25Z"
updated_at: "2026-12-30T22:42:54Z"
closed_at: "2026-12-25T18:45:37Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/286"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,45]
---

# Issue #286: Skip a rate-limited CodeRabbit in the review poll

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-25T17:23:25Z, https://github.com/tmathura/copilot-plugin-cc/issues/286

## Problem

When CodeRabbit has used up its free reviews, it does not review the head of a PR. It gives one free review an hour, and each ticket needs at least two: its PR and its export PR. The workflow waits for it:

- `.claude/skills/workflow-common/poll-reviews.mjs` has `--no-copilot`, but no option to leave CodeRabbit out. It waits until its timeout.
- `.claude/skills/workflow-common/reviewers/coderabbit.md` ("Wait and retry") says to wait the time that CodeRabbit gives, and then to ask for a review.

On PR #285 (head `555d280`) CodeRabbit wrote "Review limit reached" and "Next included review available in 44 minutes", while CI had passed and Copilot had no open issue. The owner said to skip CodeRabbit in that case. The same change was made in tmathura/claude-runway#101.

## Expected behaviour

A CodeRabbit that is out of free reviews does not hold a PR. The poll can wait for Copilot only, and the rules say when to do that.

## Solution requirements

- Planning: Claude plan mode. No plugin file changes, so this is not a release.
- Add `--no-coderabbit` to `poll-reviews.mjs`, in the way `--no-copilot` works. The check for a dropped Copilot request stays on.
- The two options together are bad arguments, because the poll would then wait for nobody.
- See the limit before the poll starts: on that head, the `CodeRabbit` check run is completed with the conclusion `neutral` and the title "Review rate limited". A limit that shows only during the poll leads to the same rule.
- Give one rule in `reviewers/coderabbit.md`, `PR-REVIEW-LOOP.md`, the CodeRabbit row in `REFERENCE.md`, `EXPORT.md` and `workflow-auto`: skip a limited CodeRabbit for that head, and name it in the PR body as not available, with the reason. Copilot and CI are still waited for.
- The skip needs a Copilot review of that head. When Copilot is not available for it either, wait for the limit to end and ask CodeRabbit, so that an online reviewer reads each head. A second limit after that wait counts as a poll timeout.
- #280, #255, #186 and #187 change the same script. This ticket does not change how a CodeRabbit review is counted.

## Acceptance criteria

- [x] A test covers `--no-coderabbit`: the poll ends with exit 0 when Copilot has reviewed the head and CodeRabbit is limited.
- [x] A test covers a dropped Copilot request with `--no-coderabbit` (exit 4), and both options together (exit 2).
- [x] The files named above give the same rule.
- [x] `npm test`, `npm run build` and `npm run check-version` pass.

## Plan comparison

- **Agree:** Codex, Copilot and Claude all add `--no-coderabbit` next to `--no-copilot`, refuse both together, keep the check for a dropped Copilot request, and put the full rule in `reviewers/coderabbit.md`.
- **Differ:** Codex and Copilot read the check run before the poll, and again for a limit that shows later. The merged plan lets the poll report the limit itself, with a new exit code 5, so both cases have one answer and no wait for the timeout. Copilot names a simpler option, a poll that skips a limited CodeRabbit by itself. It is not taken, because the skip would then not be visible in the record.
- **Taken from the plan review (3 rounds, ended because no finding changed a requirement or a contract):** with the option, no read that only CodeRabbit needs; exit 5 for a limit that shows during the poll; no exit 5 while a new review runs; the rule for a limit when Copilot is not available; the merge check accepts the `skipping` check of a limited CodeRabbit.
- **Rejected:** Codex: the owner can still treat the last online reviewer as unavailable after timeouts: that is the owner's decision, as on `main`. Codex: check the limit before `@coderabbitai review` on a paused PR: the poll finds it at its first check, and the comment does no harm. Codex: a first limit in the middle of a poll with `--no-copilot` costs up to 30 minutes: a rare case, stated as a limit. Codex: an old "Currently processing" comment can hide the limit: the present done rule reads the same comments. Copilot: exit 5 also for the older commit status: the issue names the check run as the sign.
