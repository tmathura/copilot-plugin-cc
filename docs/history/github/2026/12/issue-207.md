---
kind: "issue"
number: 207
title: "Ask the owner about open requirements, drift and scope-changing findings, and hold in workflow-auto"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-19T01:13:29Z"
updated_at: "2026-12-28T06:21:26Z"
closed_at: "2026-12-28T06:21:26Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/207"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,54]
---

# Issue #207: Ask the owner about open requirements, drift and scope-changing findings, and hold in workflow-auto

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-19T01:13:29Z, https://github.com/tmathura/copilot-plugin-cc/issues/207

## Problem

`workflow-auto` answers every question that has a "(Recommended)" option by itself: "Any other choice | The (Recommended) option, logged under "To verify"" (`.claude/skills/workflow-auto/SKILL.md:149`). Three kinds of question belong to the owner, and today nothing stops the run from deciding them:

- **Open requirements.** `/speckit-clarify` runs "if the spec has open questions" (`.claude/skills/workflow-common/REFERENCE.md:138`). Under `workflow-auto`, its questions get the recommended answer. A thin issue gets its sections filled in by the run. In both cases the run invents a requirement.
- **Drift found while implementing.** `workflow-manual` Step 4 only adds a dated scope line to the issue (`workflow-manual/SKILL.md:156`). `workflow-auto` does the same with no one asked: a scope cut, a different approach, or an acceptance criterion found to be wrong.
- **Review findings that change scope.** A confirmed finding is applied "without asking" (`REFERENCE.md:211`), also when it adds a dependency, changes a published contract, or needs a constitution change.

`workflow-auto` can then merge, so an invented requirement or a scope change reaches `main` with no one having decided it. The "When to ask the user" list in `workflow-manual` (`SKILL.md:12-44`) does not name these cases either.

Another repo with a similar workflow holds the ticket in each of these cases, and never invents a reading of a ticket that is too thin to plan.

## Expected behaviour

- A `speckit-clarify` question, or a requirement the issue leaves open, is asked in `workflow-manual`. In `workflow-auto` it holds the ticket.
- A ticket too thin to plan is asked about, not filled in by guessing.
- Drift found while implementing (a scope cut, a different approach, a wrong acceptance criterion) is asked. In `workflow-auto` it holds the ticket.
- A confirmed finding that changes scope is asked, also in a round that applies other findings without asking. In `workflow-auto` it holds the ticket. Changing scope means: a new dependency, a change to a published contract (a command, flag, output shape or file format), a constitution change, or work outside the issue's requirements.
- Each hold names the question, so the owner can answer it with a `decision:` comment.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- `workflow-manual` "When to ask the user": add the three cases.
- `workflow-auto` table: one row per case, with "hold" as the answer, above the "Any other choice" row.
- `REFERENCE.md` "Checking review findings": a scope-changing finding is not applied without asking.
- `REFERENCE.md` "Spec Kit": `speckit-clarify` questions are the owner's.
- Relation to #183: that end rule tests whether a finding changes a requirement or a contract. This issue decides who answers such a finding. Use one definition of "changes a requirement or a contract" for both.

## Acceptance criteria

- [ ] `workflow-manual` lists the three cases under "When to ask the user".
- [ ] `workflow-auto` holds on a clarify question, on drift found while implementing, and on a scope-changing finding.
- [ ] `REFERENCE.md` says a scope-changing finding is never applied without asking.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: three cases go to the owner: an open requirement, work that departs from the plan, and a finding that changes the scope. `workflow-auto` holds the ticket. One definition, and the other files point to it.
- Difference: Codex and Copilot move the definition to `REFERENCE.md`. The plan keeps it in `REVIEW-LOOP.md`, where it is today. Copilot adds a test on the words of the rules; the plan does not, because such a test only repeats the text.
- Taken from the plan review: no exception for a wide permission in the chat (both); a repair of the code is not a change of the scope (Codex); the question comes before the issue text is filled in (Codex); what happens in a round with both kinds (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
