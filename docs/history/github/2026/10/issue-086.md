---
kind: "issue"
number: 86
title: "Judge review findings against the old behaviour and say when a repeat counts"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-19T19:32:59Z"
updated_at: "2026-10-19T19:58:30Z"
closed_at: "2026-10-19T19:58:30Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/86"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,67]
---

# Issue #86: Judge review findings against the old behaviour and say when a repeat counts

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-19T19:32:59Z, https://github.com/tmathura/copilot-plugin-cc/issues/86

## Problem

On PR #85 (ticket #82), the first ticket that used the new parallel review round (`workflow-manual`
Step 7), `code-review` raised new points in 9 of 10 rounds. Codex and Copilot settled early. Most of
the later findings were about the wording of the previous round's fix. Two were reversals:

- A special Skip rule for a failed `code-review` was added in round 6, then criticised, then removed
  in round 8.
- "Fix the confirmed ones by the rules of Step 4" was narrowed in round 2, then put back in round 3.

Both reversals came from accepting a finding that changed how the workflow behaved before the
ticket. `.claude/skills/workflow-common/REFERENCE.md` "Checking review findings" says "Do not check a
rejected finding again in a later round", but it does not say what counts as the same finding, and
it does not say to compare a finding with the old behaviour. `code-review` gets only a commit range,
so it cannot know which points were already rejected.

The lesson is kept only in a Claude Code memory on one PC, so a session on another PC does not have
it.

## Expected behaviour

The rules for judging a review finding are in the repo, so every PC and every session uses them.

## Solution requirements

- In REFERENCE.md "Checking review findings", add:
  - Check a finding against the behaviour before the ticket. Reject a finding that changes that
    behaviour, unless the issue asks for the change.
  - A finding that comes back with the same point and the same evidence: reject it with the earlier
    reason. A finding with new evidence (the text changed, or a new case): check it again.
- Keep the rest of the review loops as they are.
- Out of scope: a cap on `code-review` rounds, and passing the rejected findings to `code-review`.
  Watch for them instead: if, on the next 2 or 3 tickets, `code-review` still needs 5 or more rounds
  after Codex and Copilot approve, open a ticket for one of them.

## Acceptance criteria

- [ ] REFERENCE.md "Checking review findings" has the rule about the behaviour before the ticket.
- [ ] REFERENCE.md "Checking review findings" says when a finding that comes back is checked again
      and when it is rejected with the earlier reason.
- [ ] No other workflow step changes.

## Plan comparison

- Claude, Codex and Copilot agree: change only REFERENCE.md "Checking review findings"; add the
  rule about the behaviour before the ticket; replace "Do not check a rejected finding again" with a
  same-evidence / new-evidence rule; no round cap, no change to what `code-review` gets, no other
  step. Not a release.
- Codex added `git diff --check` and trying the rules on example cases. Claude took both.
- Copilot suggested running `npm test` only if tests read REFERENCE.md. Claude keeps the full
  commands from REFERENCE.md "Commands".
- Claude added that the **rejected** mark covers a true finding that changes the old behaviour, so
  the marks do not contradict the new rule.
- The plan review (4 rounds, both approve) added: the repeat rule covers only rejected findings; a
  finding on what the issue asks for, or one that says the branch broke the old behaviour, is
  checked as usual; a real problem in the old behaviour is named in the reason, so it can get its
  own ticket; "same point" is judged by meaning; the issue now asking for the change counts as new
  evidence; when it is not clear whether the evidence is new, check again.
