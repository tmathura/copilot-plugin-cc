---
kind: "issue"
number: 205
title: "Split workflow-manual into step files read at the step that needs them"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-19T01:03:23Z"
updated_at: "2026-12-30T22:41:36Z"
closed_at: "2026-12-22T23:50:57Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/205"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,58]
---

# Issue #205: Split workflow-manual into step files read at the step that needs them

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-19T01:03:23Z, https://github.com/tmathura/copilot-plugin-cc/issues/205

## Problem

`.claude/skills/workflow-manual/SKILL.md` is one 19,734-byte file (2026-12-19) that holds every step, from "Resume" to Step 9. #167 split `REFERENCE.md` into files read at the step that needs them, but did not split the skill itself. So the session loads all of it at the start of every run, and again after each summary of the conversation (the after-compaction hook in `.claude/settings.json` names this file). This includes parts that most runs do not reach at that point:

- "Resume" (`SKILL.md:67-89`), needed only when a ticket already has a branch;
- the Spec Kit and bug triage parts of Step 1 (`:95-133`), needed only in those planning modes;
- Steps 8, 8b and 9 (`:214-309`): push, PR, PR review loop, merge, cleanup and release run, needed only at the end.

Another repo with a similar workflow split its manual skill the same way it split its reference (2026-10-30). The main file keeps the input, the rules for when to ask, and the short steps. Each long part moves to its own file next to `SKILL.md`, behind a short stub that names the file and the entry points into it.

## Expected behaviour

- `workflow-manual/SKILL.md` keeps "When to ask the user", "Input", the step list, and the short steps.
- Each long part moves to its own file in `.claude/skills/workflow-manual/`, for example `resume.md`, `plan.md` (the Spec Kit and bug triage parts of Step 1) and `pr-and-merge.md` (Steps 8 to 9).
- In its place, `SKILL.md` keeps a stub of one or two lines: what the part does, the file, and when to read it.
- Each moved file is read once, at the step that needs it, under the "Reading these files" rule of `REFERENCE.md` (again after a summary or a change of checkout).
- A fresh start that does not resume, in Claude plan mode, loads less text than today.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Move the text verbatim. Change only the pointers ("below", "above", step references) that the move breaks. Change no rule.
- Add the new files to the table in `REFERENCE.md` "Reading these files".
- `workflow-auto` reads `workflow-manual` for its steps: update its pointers so it reads each moved file at the step that needs it.
- Update the after-compaction hook text in `.claude/settings.json` so it names the moved file of the step the session is on, and update `tests/shared-settings.test.mjs`.
- Update `docs/development.md` where it describes the workflow files.
- Order: before #193, which then puts its resume table into the new `resume.md`. Before #199, so the size cut is measured on the split files.

## Acceptance criteria

- [x] `workflow-manual/SKILL.md` holds only the input, the ask rules, the short steps and a stub for each moved part.
- [x] Each moved part is in its own file, with its text unchanged except for pointers.
- [x] `REFERENCE.md` "Reading these files", `workflow-auto` and the after-compaction hook name the new files, and the hook test passes.
- [x] The PR body gives the size of `SKILL.md` before and after.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

Three plans were made: Claude, Codex and Copilot. Copilot's first two runs were stopped because it started the search tool `rg`, which the plugin does not allow in a read-only run (#215). A third run, told not to use that tool, gave a plan after the first review round of the merged plan had started.

- **Same in all three plans:** three new files next to `SKILL.md` (`resume.md`, `plan.md`, `pr-and-merge.md`); text moved verbatim with only broken pointers changed; rows in the `REFERENCE.md` table under the existing read-once rule; pointers in `workflow-auto`; one mapping from step to file in the after-compaction hook, with its test; `docs/development.md`.
- **Taken from Codex:** `EXPORT.md` also gets a pointer, because its step 11 uses the merge points of Step 9. The size "before" is measured on the file as it is now (25,450 bytes), not the older number in this issue.
- **From Copilot:** nothing new. Its simpler option (one file for all long parts) was dropped by its own plan, because a run would then load parts it does not need.
- **Dropped in the plan review:** a check in Resume point 4 that merges `origin/main` into a worktree with no `pr-and-merge.md`. It would be a new rule. A worktree from before the split still has the whole text in its own `SKILL.md`, so a pointer to that is enough.
- **Differences that need the owner's decision:** none.
- **Plan review:** 2 rounds. Round 2: Copilot approves. From Codex, applied: the pointer to `plan.md` in "Input" for an existing issue; a resume that starts after Step 8 reads `pr-and-merge.md` for the draft check; the hook also names the part of the step that sent the session to another step. Rejected: Codex: say in each stub that a file is read again after a pull or a change of checkout: rule 1 of "Reading these files" says that already.

loop ended: no finding changed a requirement or a contract
