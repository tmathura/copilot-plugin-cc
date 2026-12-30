---
kind: "issue"
number: 183
title: "End a review loop when no finding changes a requirement or a contract"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:40:41Z"
updated_at: "2026-12-22T08:39:25Z"
closed_at: "2026-12-22T08:39:25Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/183"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,55]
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



## Plan comparison

- **Plans:** Claude and Codex. Copilot's blind plan is missing: its call failed twice, because Copilot CLI 1.0.122 started a search tool named `rg`, which the plugin does not allow in a read-only run. The plan reviews by Copilot worked, with a prompt that names the tools to use.
- **Agree:** both change only the workflow text. The end conditions become an ordered list in `REVIEW-LOOP.md`, the wording-only rule goes, `workflow-manual` gets the question, `workflow-auto` gets the answer, and the end line goes in the record that the round already has. Neither adds a script for the rule, because it is a judgement.
- **Differ:** Codex takes past loops only from the squash bodies on `main`. Claude also shows #212, the longest one, apart and with its source, because its round commits are only on its PR head. Claude adds one test that the collector leaves the new lines out.
- **Taken from Codex:** an empty round commit when only the end line is new, and the end rule for the Codex and Copilot part of PR review loop step 4 with the later steps unchanged.
- **Plan review (Codex, Copilot):** 14 rounds, last result: both approve.
- **Options dropped:** a script that tests the rule (it is a judgement), a cap on rounds (not asked for), and rules on what a later round does with a `not applied:` line (#180 owns them).
