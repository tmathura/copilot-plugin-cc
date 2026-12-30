---
kind: "issue"
number: 167
title: "Split the workflow reference into files read at the step that needs them"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-11-17T23:43:40Z"
updated_at: "2026-12-30T22:40:25Z"
closed_at: "2026-11-18T10:16:53Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/167"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,113]
---

# Issue #167: Split the workflow reference into files read at the step that needs them

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-11-17T23:43:40Z, https://github.com/tmathura/copilot-plugin-cc/issues/167

## Problem

Every workflow skill reads the whole `.claude/skills/workflow-common/REFERENCE.md` first, and reads
it again after each summary of the conversation (#141). The file is 62,793 bytes, about 15,700
tokens (bytes / 4). Much of it is needed only at one step:

| Section | Bytes | Needed |
| --- | --- | --- |
| Release ("Is this ticket a release?", "Release run", "Publishing") | 24,380 | after the merge of a release ticket; the release run records at the points `workflow-auto` names |
| Codex and Copilot review loop (with "Background calls", "Code review round") | 9,694 | the plan review and Step 7 |
| PR review loop (with "Bot reviewers") | 7,075 | Step 8b |
| Spec Kit, "Bug triage" part | 3,067 | a bug triage ticket only |

A `workflow-manual` start loads `SKILL.md` (18,685 bytes) and REFERENCE.md: about 20,400 tokens. A
`workflow-auto` start adds its own `SKILL.md` (17,082 bytes): about 24,600 tokens. A long run pays
this again after each summary. The Release text alone is 39% of REFERENCE.md, and a ticket that is
not a release never uses it.

Another repo with a similar ticket workflow split its reference into files that are read at the
step that needs them (2026-10-30). Its start of a manual run went from about 16,400 to about
14,100 tokens, with no rule changed.

## Expected behaviour

- REFERENCE.md keeps what every step needs: the repo facts, shell and paths, naming, worktrees,
  commands, planning mode, commit and push rules, questions to the user, "Checking review
  findings", the PR body, and an index of the split-out files.
- Each loop or long procedure is in its own file in `workflow-common/`, and the step that needs it
  says "Read `<file>` before this step".
- A file is read once per session, and once more after each summary of the conversation.
- No rule changes. The moved text is the same text.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Measure first (bytes / 4) what a new `workflow-manual` run, a resume and a `workflow-auto` start
  load today. Put the numbers before and after in the PR body.
- Move these out of REFERENCE.md verbatim, each to its own file next to it: the Release section,
  the Codex and Copilot review loop with "Background calls", "Code review round", the PR review
  loop with "Bot reviewers", and "Bug triage". Say in the plan which part of "Release run"
  (`Record`) `workflow-auto` needs at its start, and whether that part stays in REFERENCE.md.
- Change only the pointers that the move breaks ("below", "above", "in REFERENCE.md", section
  names). Show a word diff in the PR that proves the moved text is the same.
- Add one read-once rule to REFERENCE.md: read this file and each split-out file only if the
  session has not read it since its start or its last summary. It replaces the meaning of the
  "Read it again after each summary" sentences; keep those sentences in step with it. A reviewer
  prompt or a spawned session reads the files it needs fresh.
- Update every pointer to a moved section: the six `workflow-*` skills, `spec-review-page`,
  `collect-rejected.mjs` and `poll-reviews.mjs` comments, `docs/`, `CLAUDE.md`, the constitution
  and the tests. Find them with a search for `REFERENCE.md` and for each moved section name.
- Do not split `workflow-manual/SKILL.md` or `workflow-auto/SKILL.md` in this ticket. If the
  numbers show it is worth it, name a follow-up in the PR.
- If the compaction hook ticket has landed, update its text to name the split-out files of the
  current step.
- This ticket edits the same files as #109 and #94. Run it one after another with those, not at
  the same time.

## Acceptance criteria

- [x] REFERENCE.md holds the shared rules and an index; the Release section, the two review loops
      and bug triage are each in their own file.
- [x] Each step that needs a split-out file names it at the step.
- [x] The word diff in the PR shows that no rule text changed, only pointers.
- [x] No pointer to a moved section is left that names the old place (search result in the PR).
- [ ] The PR body gives the tokens loaded before and after for a new manual run, a resume and an
      auto start, and a run of a ticket that is not a release does not load the Release file.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

Three plans: Claude, Codex and Copilot. Both blind plans ran.

- **Agree:** four new files next to REFERENCE.md, for the Codex and Copilot review loop (with
  "Background calls" and "Code review round"), the PR review loop (with "Bot reviewers"), the
  release text and bug triage. "Blind plan" and "PR body" stay in REFERENCE.md. One read-once
  rule. The same pointers to update. The word diff and a search as proof. The same baseline:
  81,478 bytes for a manual start or a resume, 98,714 bytes for an auto start.
- **Differ:** where the release text goes.
  - Claude and Copilot: "Is this ticket a release?" stays in REFERENCE.md, because Step 4 uses it
    for every ticket. All of "Release run" moves to `RELEASE.md` in one piece, and `workflow-auto`
    reads that file at its start.
  - Codex: "Record", Setup step 1 and the step 9 CI procedure stay in REFERENCE.md, so that an
    auto run of a ticket that is not a release never loads `RELEASE.md`. This cuts "Release run"
    in three places.
  - Taken: the first one. The owner went on with it on 2026-11-18. The PR names the finer split as
    a possible follow-up, with the numbers.
- **Taken from Codex:** `workflow-auto` also needs step 9 of "Release run" after each merge that
  is not a release, so its start is the place where it reads `RELEASE.md`.
- **Taken from Copilot:** `workflow-manual` Step 9 point 8 reads `RELEASE.md` only when a
  `release-run-*.md` record exists.
- **File names:** each plan chose its own. Used: `REVIEW-LOOP.md`, `PR-REVIEW-LOOP.md`,
  `RELEASE.md`, `BUG-TRIAGE.md`.


Scope change, 2026-11-18: the plan review (13 rounds, Codex and Copilot) showed that the split needs
a little new rule text, so "no rule changes" does not hold in full. New: the section "Reading these
files" in REFERENCE.md (the read-once rule with the events that end it, the pointer rule, the
per-round reads, fresh readers); one step in `workflow-commit` that points to the bug folder check
in `BUG-TRIAGE.md`, because that rule moved there and the skill no longer reads it by default; and
the after-compaction hook names the new files. "Is this ticket a release?" stays in REFERENCE.md,
because Step 4 uses it for every ticket. The code review rounds removed three things that the plan
had: a rule for a checkout from before the split, `RELEASE.md` as a second marker file in
`workflow-manual` Resume step 4, and a repair step in the hook. No such checkout exists.

***

**Comment** by `tmathura`, 2026-12-30T22:40:25Z, https://github.com/tmathura/copilot-plugin-cc/issues/167#issuecomment-8236904714

Acceptance criteria that are not met

- The PR body gives the tokens loaded before and after for a new manual run, a resume and an auto start, and a run of a ticket that is not a release does not load the Release file.
  Reason: The PR gives the token counts, but it says that workflow-auto reads RELEASE.md at its start, so an auto run of a ticket that is not a release still loads the Release file.
