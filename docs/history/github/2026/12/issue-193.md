---
kind: "issue"
number: 193
title: "Give workflow-manual resume a table of where each ticket state resumes"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:41:14Z"
updated_at: "2026-12-29T17:16:09Z"
closed_at: "2026-12-29T17:16:09Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/193"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,66]
---

# Issue #193: Give workflow-manual resume a table of where each ticket state resumes

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:14Z, https://github.com/tmathura/copilot-plugin-cc/issues/193

## Problem

Resume item 3 (`.claude/skills/workflow-manual/SKILL.md:78-79`) says only: "Find where the run stopped from `git status`, `git log origin/main..HEAD` and `gh pr view`". Nothing says which state goes to which step, so each session guesses. For example:

- A `spec.md` with no `tasks.md` is unfinished planning, not code to write.
- Round commits made but not pushed on an open PR need the round finished and a push, not a new review of the whole branch.
- Untracked files that nobody can place need a question.

Another repo with a similar workflow resumes from fixed tables where the first matching row wins: one table per planning mode, then rows for the git state. A state that no row fits is never guessed.

## Expected behaviour

- Resume picks the step from a table, and says in one line which row matched.
- Planning rows:
  - spec flow: no `tasks.md` → from `/speckit-plan`; no clean analyze → `/speckit-analyze`; plan loop not ended → next plan round;
  - bug triage: no Constitution Check → write it;
  - plan mode: no `## Plan comparison` → plan.
- Git rows:
  - uncommitted ticket changes → Step 5, then Step 6;
  - commits not on `origin/<branch>`, no PR → Steps 5 and 7, then 8;
  - commits not on `origin/<branch>`, PR open → Steps 5 and 7, then push and go on with Step 8b;
  - PR head equals `HEAD` and the loop has not ended → Step 8b;
  - the loop has ended → Step 9;
  - changes nobody can place → ask.
- Never run `/speckit-specify` over a folder that already holds a spec, or `/speckit-bug-assess` over an existing `assessment.md`.
- A state that no row fits stops and asks. Under `workflow-auto` this is Not done.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Put the tables in a file next to `workflow-manual/SKILL.md`, read only on resume, so a fresh start loads nothing more (see #167).
- A plan-loop row needs a recorded result of the plan review loop. #181 adds a `Plan review:` line; if that is not in yet, decide in the plan where the result is recorded.
- Update the after-compaction hook text and `tests/shared-settings.test.mjs` if the hook must name the new file.
- Run after #191 and #192 (same "Resume" section).
- Add a first row: the only change in the worktree is the review page of the ticket's planning folder (the page was built, but the run stopped before its commit). Go to the page step: if the page is current, commit it with no rebuild; if not, build it again. Add the same "current, not committed: commit it" case to the page step in `REFERENCE.md` "Spec review page", which today stops when the folder is not clean (`REFERENCE.md:246-248`).
- Add a row: an uncommitted round entry at the end of `review-rounds.md` (#181) means a round stopped before its commit. Finish it and commit it as `Address review round <k>`, not as an ordinary commit. More than one such entry, or a `<k>` that does not follow the last round commit, stops and asks. Round entries are never read as planning rounds.

## Acceptance criteria

- [ ] Resume names the row that matched and the step it goes to.
- [ ] Each planning mode and each git state listed above has a row.
- [ ] A state with no row stops and asks.
- [ ] A resume where only the review page is uncommitted goes to the page step, and commits a current page without a rebuild.
- [ ] A resume with an uncommitted round entry finishes and commits that round as round `<k>`.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.




## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: a table in `resume.md`, the first row that fits, one line that names it, and a stop when none fits. A review page that is current already is committed with no new build.
- Difference: Copilot tests the words of the table. The plan walks through one state for each row and writes the result in the PR.
- Taken from the plan review: the stops come before each row that acts (Codex); an entry must be the only one and have the next number (both); a bug ticket with `Mode: spec flow` never starts the fix (both); a `fix.md` that is partial stops (Codex); a plan that is ready goes to Step 4 (both); the head of the PR is compared (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-12-19T01:03:29Z, https://github.com/tmathura/copilot-plugin-cc/issues/193#issuecomment-7857985817

Run after #205. That issue moves "Resume" into `workflow-manual/resume.md`, and this issue then puts its table there.
