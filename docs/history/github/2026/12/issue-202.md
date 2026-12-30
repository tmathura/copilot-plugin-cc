---
kind: "issue"
number: 202
title: "Allow a refactor that a change needs, and make code reuse a rule"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-12-18T23:41:45Z"
updated_at: "2026-12-28T14:23:33Z"
closed_at: "2026-12-28T14:23:33Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/202"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,53]
---

# Issue #202: Allow a refactor that a change needs, and make code reuse a rule

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:45Z, https://github.com/tmathura/copilot-plugin-cc/issues/202

## Problem

- `.claude/skills/workflow-manual/SKILL.md:157` says "Make one change per ticket. Do not change things nobody asked for." A refactor that a feature needs can then be read as out of scope, for example when existing code must change shape so that a second caller can use it.
- The constitution (`.specify/memory/constitution.md`) and `docs/conventions.md` have no rule to reuse existing code before writing new code. `docs/conventions.md:14` says helpers stay private to their module.

Another repo with a similar workflow added both rules (2026-12-08). Before that, its review rounds rejected reuse findings as "a refactor outside this change".

## Expected behaviour

- A change holds one concern: a feature, a fix, a refactor or a chore.
- A feature or a fix may also hold a refactor it needs: existing code moves or changes shape so that a new caller can use it, and every existing caller keeps its behaviour.
- The plan, spec or bug notes name the refactor, the callers that change, and the reason.
- Any other refactor is a separate change.
- Reuse comes first: look for existing code that does the same thing, and use it. Do not write a copy.
- Principle I still wins: code that mirrors upstream codex-plugin-cc keeps the upstream module boundaries, even when that means a copy.
- A duplicate already on `main` that the change does not need is out of scope (see #124).

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Add both rules to `.specify/memory/constitution.md`. Raise its version as its Governance section says.
- Update `docs/conventions.md` ("Code"), `docs/development.md` (the ticket workflow) and `workflow-manual/SKILL.md:157`.
- `workflow-auto`: a needed refactor that the change carries is listed under "To verify" in the report (`workflow-auto/SKILL.md:57`), so the owner sees it.

## Acceptance criteria

- [ ] The constitution, `docs/conventions.md`, `docs/development.md` and `workflow-manual` state the same rules.
- [ ] The reuse rule names the upstream exception.
- [ ] A needed refactor must be named in the planning file, with its callers and reason.
- [ ] `workflow-auto` lists a needed refactor under "To verify".
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.



Scope, 2026-12-28: each kind of change may hold a refactor that it needs, not only a feature or a fix. A chore can need one too, and a copy is not allowed there either. The owner is asked when the refactor adds a dependency or changes a contract, a requirement, an acceptance criterion, the agreed approach or the constitution.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: one concern for each ticket; a fix or a feature can hold the refactor that it needs to reuse code; the planning notes name it, its callers and the reason; upstream copies and old duplicates on `main` stay out.
- Difference: Copilot writes the full rule in each document. The plan keeps it in the constitution, and the other files say the short form and point there.
- Taken from the plan review: look for existing code first (Codex); the rule holds from the planning on, not only from Step 4 (Copilot); no sync report (Copilot); the four checks are named (both).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
