---
kind: "issue"
number: 109
title: "Tick the acceptance criteria when a ticket is done"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-21T08:04:22Z"
updated_at: "2026-12-30T22:45:56Z"
closed_at: "2026-12-30T22:33:21Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/109"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,44]
---

# Issue #109: Tick the acceptance criteria when a ticket is done

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T08:04:22Z, https://github.com/tmathura/copilot-plugin-cc/issues/109

## Problem

No closed issue has a ticked acceptance box. An audit of all 50 closed issues found every box under `## Acceptance criteria` is `- [ ]`. (#64 shows one `- [x]`, but that text is in its requirements, not in a box.) This is on purpose today: `docs/development.md:117` says "Do not tick the acceptance boxes", a rule #64 wrote down from earlier practice. So a closed issue does not show which criteria were met, and a reader has to open the PR to find out.

## Expected behaviour

When a ticket's PR merges, every acceptance criterion it met is ticked on the issue. Every closed issue follows the same rule.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- `docs/development.md` "Tickets", **Closing**: replace "Do not tick the acceptance boxes" with this rule. After the merge, tick each criterion the change met. A criterion that was not met stays unticked, and the issue gets a comment that says why. An issue closed with no change of its own (`duplicate`, `invalid`, `wontfix`) keeps its boxes unticked.
- `workflow-manual` Step 9:
  - The PR is ready only when each acceptance criterion is met, or is recorded as not met with its reason.
  - After the merge is confirmed, tick the boxes. Edit only `- [ ]` lines under `## Acceptance criteria`. Read the current body first, and stop if the read fails or the body is empty. Check the body after the edit. Running the step again changes nothing.
- Fix the closed issues with a throwaway script in the scratchpad that calls `gh` without a shell, with the same safe-edit rules as above:
  - For each issue closed as completed (49 issues, #1 to #105), compare each criterion with what its merged PR shows (body, diff, tests). Tick the criteria that were met. Leave the others unticked and add one comment that says why.
  - #35 (duplicate): no change.
- Run the #64 audit again on every issue, with one change: a closed, completed issue has no unticked box unless it has a "not met" comment.

## Acceptance criteria

- [x] `docs/development.md` "Tickets" says when to tick the boxes and when to leave them unticked.
- [x] `workflow-manual` Step 9 checks the criteria before the merge question and ticks them after the merge.
- [x] Every closed issue follows the new rule, and the audit passes for every issue.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: a rule in "Tickets", a check before the merge, ticks after the merge with a safe edit, and one pass over the closed issues.
- Taken from the plan review: one comment on the issue names each criterion that is not met (both); the criteria as they were read before the merge are kept, so that a new one is never ticked unseen (Copilot); export PRs are left out (Codex); the rules on `fix.md` and `test.md` stay as they are (Codex); this ticket itself is judged last (Codex); the plan of a plan-mode ticket counts too (Codex); the script for the closed issues calls `gh` with no shell (Codex); the audit is written again, because the one of #64 is not in the repo (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-10-26T17:59:00Z, https://github.com/tmathura/copilot-plugin-cc/issues/109#issuecomment-6423517074

Overlap note: #141 edits the same files (`.claude/skills/workflow-common/REFERENCE.md` "PR review loop" and `.claude/skills/workflow-manual/SKILL.md`). Run the two one after another, not at the same time, to avoid merge conflicts.

***

**Comment** by `tmathura`, 2026-12-18T23:42:40Z, https://github.com/tmathura/copilot-plugin-cc/issues/109#issuecomment-7856534603

Checks from another repo with a similar workflow, to run before the ticket counts as done. They fit "ready only when each criterion is met":

- no unticked task in `tasks.md`;
- a bug `fix.md` that is not `partial` or `not-applied`;
- a `test.md` that is `verified`;
- no ticket it depends on that is still open;
- no PR of the ticket closed without a merge.

Today the Step 9 readiness checks (`.claude/skills/workflow-manual/SKILL.md:241-250`) check none of these. #191 adds a closed-issue check after the merge in the same step.

***

**Comment** by `tmathura`, 2026-12-19T01:14:03Z, https://github.com/tmathura/copilot-plugin-cc/issues/109#issuecomment-7858149410

One more point from another repo with a similar workflow: when the plan review loop ends, update the issue body from the reviewed `spec.md` or `assessment.md` (the summary, the acceptance criteria and the decisions taken). Today an issue that already exists only gets `## Plan comparison` and the folder line (`.claude/skills/workflow-manual/SKILL.md:55-62`), so its acceptance criteria can disagree with the agreed spec. This issue ticks those criteria, so they must match the spec first.
