---
kind: "issue"
number: 183
title: "End a review loop when no finding changes a requirement or a contract"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:40:41Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/183"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,44]
---

# Issue #183: End a review loop when no finding changes a requirement or a contract

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:40:41Z, https://github.com/tmathura/copilot-plugin-cc/issues/183

## Problem

The Codex and Copilot loop ends only when every reviewer approves, or when every finding left was rejected before (`.claude/skills/workflow-common/REVIEW-LOOP.md:45-48`). Late rounds keep finding points in text that the round before added, so a loop can run for very many rounds. `workflow-auto` has no cap (`SKILL.md:138`). The rule "wording only, from round 3 on" (`REVIEW-LOOP.md:154-161`) limits only `code-review` and the docs check.

Another repo with a similar workflow added an end rule for rounds with no requirement or contract change, and dropped the wording-only rule (2026-12-11).

## Expected behaviour

A round whose verified findings change no requirement and no contract applies its fixes, runs its checks, and then ends the loop.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- New end rule in `REVIEW-LOOP.md`: no verified finding of the round changes a requirement, an acceptance criterion, a decision, the scope, a published contract or an output shape.
  - In a code round, a finding that shows the code breaks one of these also counts.
  - A fix that only adds a test, or only corrects wording, does not count.
  - An unclear finding counts.
- Test order: first "every finding left was rejected earlier"; then a round with no finding ends by approval; otherwise test the new rule after the round's fixes and checks, and before its record.
- A round that leaves a `not applied:` line does not end by this rule.
- In a round that reviews commits, the rule holds only if `HEAD` is still the head noted before the reviewers started.
- `workflow-manual` asks **End the loop here (Recommended)** / **Run one more round**. `workflow-auto` ends the loop and lists the round's applied and rejected findings under "To verify".
- A fix that would change an existing test is not applied by this rule. The test-change rules apply.
- The round's record ends with `loop ended: no finding changed a requirement or a contract`. A resume does not reopen that loop.
- The rule applies to the plan review, the code review round, and the Codex and Copilot round in PR review loop step 4. It does not apply to the bot PR review loop.
- Remove "Later rounds take substance only (from round 3 on)".
- The PR body takes the longest past review loops in this repo (from the round commits on `main`) and shows, for each, the round at which the new rule would have ended it.
- The end line uses the record form of #180 if that lands first; this issue does not wait for it.

## Acceptance criteria

- [ ] `REVIEW-LOOP.md` has the new rule, its test order and the head check.
- [ ] `workflow-manual` asks the question. `workflow-auto` ends the loop and lists the findings under "To verify".
- [ ] The wording-only rule is gone.
- [ ] The PR body shows where the new rule would have ended the longest past loops.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
