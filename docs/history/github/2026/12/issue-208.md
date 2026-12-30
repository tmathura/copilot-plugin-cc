---
kind: "issue"
number: 208
title: "Add the reproducing test, the move to the spec flow and the test.md order to bug triage"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-19T01:13:32Z"
updated_at: "2026-12-28T11:46:00Z"
closed_at: "2026-12-28T11:46:00Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/208"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,51]
---

# Issue #208: Add the reproducing test, the move to the spec flow and the test.md order to bug triage

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-19T01:13:32Z, https://github.com/tmathura/copilot-plugin-cc/issues/208

## Problem

`.claude/skills/workflow-common/BUG-TRIAGE.md` misses three rules:

- **No reproducing test first.** Nothing asks a logic bug fix to start with a test that reproduces the bug and fails. Not `BUG-TRIAGE.md`, the constitution (Principle VI) or `docs/conventions.md`. Without it, nothing shows that the new test would have caught the bug.
- **No way out of bug triage.** Some bug fixes need a change to a published contract (a command, flag or output shape), or a choice between approaches. Bug triage has no plan and no tasks for that, so the design decision stays in `assessment.md`, and nothing records which approach was chosen and why. `REFERENCE.md` "Planning mode" (`:147-170`) has no test for this case.
- **A stale `test.md` can stay "verified".** After a later fix, `BUG-TRIAGE.md:43-47` changes the code, adds a dated entry to `fix.md`, and only then runs the test again. A session that stops between those steps leaves the old `test.md`, marked `verified`, next to a fix it did not test.

Another repo with a similar workflow has all three rules in its bug triage.

## Expected behaviour

- For a logic bug, the fix starts with a test that reproduces the bug. The test is run and seen to fail before the code changes. `fix.md` records that it failed.
- The Constitution Check in `assessment.md` ends with a `Mode:` line: `Mode: bug triage`, or `Mode: spec flow` when the fix needs a published contract change or a choice between approaches. With `Mode: spec flow`, the run stops bug triage and plans the ticket again in the spec flow. The issue keeps its `bug` label. In `workflow-auto` this is a hold, unless the owner already decided it.
- A finding after the fix has started that shows such a need goes to the owner.
- A later fix deletes `test.md` first, then changes the code, then adds the dated entry to `fix.md`, then runs the test again. So an existing `test.md` always describes the current fix.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- `BUG-TRIAGE.md`: "Order", "Constitution Check" and "Edits".
- `REFERENCE.md` "Planning mode": the move from bug triage to the spec flow.
- `workflow-manual` Step 4, bug triage bullet: the reproducing test.
- If the reproducing-test rule belongs in the constitution (Principle VI), say so in the plan, and raise its version as its Governance section says.
- #193 adds resume rows for bug triage. A missing `test.md` after a later fix then means "run the test", not "unknown state".

## Acceptance criteria

- [ ] `BUG-TRIAGE.md` asks for a reproducing test that fails before a logic bug fix.
- [ ] The Constitution Check ends with a `Mode:` line, and `Mode: spec flow` sends the ticket to the spec flow.
- [ ] A later fix deletes `test.md` before it changes the code.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: a test that shows the defect fails before the code changes, the Constitution Check ends with a `Mode:` line, and `test.md` goes away before a later fix.
- Difference: Copilot adds a test on the words of the rules. The plan does not, because such a test only repeats the text.
- Taken from the plan review: the owner decides too when the question comes up after the fix has started (both); a change of a documented output is a contract change, also when it repairs something (Codex); the test comes before the skill that writes the fix (Codex); the bug notes move along when the ticket goes to the spec flow (Codex); the rule holds in the PR review too (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
