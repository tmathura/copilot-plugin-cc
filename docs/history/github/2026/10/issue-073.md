---
kind: "issue"
number: 73
title: "Rename the workflow-start skill to workflow-manual"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-14T11:37:14Z"
updated_at: "2026-10-14T12:14:01Z"
closed_at: "2026-10-14T12:14:01Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/73"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,34]
---

# Issue #73: Rename the workflow-start skill to workflow-manual

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-14T11:37:14Z, https://github.com/tmathura/copilot-plugin-cc/issues/73

## Problem

`workflow-auto` (#69) runs tickets without asking. The skill that runs one ticket with the owner at each gate is still called `workflow-start` (`.claude/skills/workflow-start/SKILL.md:2`). "start" does not say how it differs from `workflow-auto`. Both skills start a ticket.

## Expected behaviour

The skill is `workflow-manual`, and you run it with `/workflow-manual`. The names `workflow-manual` and `workflow-auto` show the difference.

## Solution requirements

- Rename the folder `.claude/skills/workflow-start/` to `.claude/skills/workflow-manual/`. Set `name: workflow-manual` and the heading `# workflow: manual` in its `SKILL.md`.
- Change every reference to the old name: `.claude/skills/workflow-auto/SKILL.md` (7 lines), `.claude/skills/workflow-common/REFERENCE.md` (3 lines), `.claude/skills/workflow-commit/SKILL.md:22`, `.claude/skills/workflow-ticket/SKILL.md:10` and `docs/development.md:59`.
- Change the old name in the body of each open issue that names it. Today none does. Check again just before the PR. Leave closed issues and merged PRs as they are.
- Do not change how the skill behaves, its gates, or the branch, commit and PR formats.

## Acceptance criteria

- [ ] `grep -rn "workflow-start\|workflow: start" --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=worktrees .` prints nothing.
- [ ] `.claude/skills/workflow-manual/SKILL.md` exists with `name: workflow-manual`, and `.claude/skills/workflow-start/` does not exist.
- [ ] `/workflow-manual` loads, and `/workflow-auto` points to it.
- [ ] No open issue body names `workflow-start`.
- [ ] `npm test` passes.


2026-10-14: scope widened by the owner. In the `workflow-auto` answer table, the row "More than 3 hand-written files" no longer holds the ticket: a `workflow-auto` run goes on with any number of files. A `workflow-start` run still stops and asks. This adds no file, because `.claude/skills/workflow-auto/SKILL.md` is already in the list.

***

**Comment** by `tmathura`, 2026-10-14T11:42:31Z, https://github.com/tmathura/copilot-plugin-cc/issues/73#issuecomment-6167524766

workflow-auto: waits for the owner

**Reason:** this ticket must change 6 hand-written files, and the workflow allows at most 3 per ticket without the owner's approval (`docs/development.md`, step 4 of `workflow-start`). The files are listed under "Solution requirements": the renamed `SKILL.md`, the `workflow-auto`, `workflow-commit` and `workflow-ticket` skills, `REFERENCE.md` and `docs/development.md`. No branch was made.

**Decision needed:** how to do the rename.

- **Keep one ticket with all 6 files (recommended).** A rename cannot be split cleanly. Every split leaves references to a skill name that does not exist yet, or no longer exists, until the last ticket merges. The smallest split still has one ticket with 5 files (the folder rename and the 4 skill files that name it), so it still breaks the limit.
- **Split into 2 tickets:** (1) rename the skill and fix the references in the other workflow skills (5 files); (2) fix `docs/development.md` (1 file). Ticket 1 still needs this same approval.

To answer, comment on this issue with a line that starts `decision:`, then remove the `question` label. Only a comment from the owner counts.

***

**Comment** by `tmathura`, 2026-10-14T11:48:42Z, https://github.com/tmathura/copilot-plugin-cc/issues/73#issuecomment-6167646367

workflow-auto: resumed. The owner decided in the Claude Code session: keep one ticket with all 6 files, and drop the 3-file limit for `workflow-auto` runs as part of this ticket (scope line added to the body).
