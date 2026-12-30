---
kind: "issue"
number: 197
title: "Keep the owner's answer to a hold when a later resume reaches the same question"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:41:29Z"
updated_at: "2026-12-30T22:41:21Z"
closed_at: "2026-12-28T18:15:50Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/197"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,40]
---

# Issue #197: Keep the owner's answer to a hold when a later resume reaches the same question

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:29Z, https://github.com/tmathura/copilot-plugin-cc/issues/197

## Problem

`workflow-auto` reads only `decision:` comments written after the last `workflow-auto: waits for the owner` comment (`.claude/skills/workflow-auto/SKILL.md:116-123`). After a second hold, the answer to the first one is no longer read. If a later resume reaches the first question again, the run holds again and the owner must answer twice.

Another repo with a similar workflow says: a decision answers one hold, and that answer stands when a later resume reaches the same question, except for holds whose facts are new each time.

## Expected behaviour

A question the owner already answered on this ticket is not held again. The run applies the earlier answer and lists it under "To verify". A hold that depends on the current state (for example a merge conflict) is asked again each time.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- `workflow-auto` "Each ticket": say how a hold names its question, so a later run can match it, and list the holds that are always asked again.
- Run after #169 (same section).

## Acceptance criteria

- [x] A resumed ticket that reaches an answered question does not hold again.
- [x] The listed holds that depend on the current state still hold each time.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: each hold comment names its question, the run reads all answers of the owner, takes the newest one to the same question, and asks again when the question is about the state of the moment.
- Difference: Copilot adds a test on the words of the rules. The plan does not, because such a test only repeats the text.
- Taken from the plan review: the question names the finding or the principle, not only the table row (both); the newest answer wins, also after a correction (Copilot); a standing instruction is no answer (Codex); an answer to a question of the moment is used once (Codex); more such questions are on the list (both); an old hold counts when its text names one decision (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
