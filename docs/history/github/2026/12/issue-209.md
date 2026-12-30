---
kind: "issue"
number: 209
title: "Read the ticket's spec or bug notes at session start and after a summary"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-19T01:13:35Z"
updated_at: "2026-12-29T13:30:20Z"
closed_at: "2026-12-29T13:30:20Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/209"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,42]
---

# Issue #209: Read the ticket's spec or bug notes at session start and after a summary

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-19T01:13:35Z, https://github.com/tmathura/copilot-plugin-cc/issues/209

## Problem

A workflow session on a ticket branch does not read the ticket's planning folder unless a step tells it to. After a summary of the conversation, the after-compaction hook (`.claude/settings.json`) tells the session to read the skill files and the scratchpad files again. It does not name the spec or bug notes. So a session that is implementing a spec can go on with only the summary's memory of `spec.md` and `tasks.md`. `CLAUDE.md` has no session-start rule either.

Another repo with a similar workflow has a rule in its root `CLAUDE.md`: at session start, and after each summary, find the ticket from the branch name and read its spec (`spec.md` and `tasks.md`) or its bug notes, or the constitution when the branch has neither. It also says that a spec is context for the change, not the source of truth for how the code works today.

## Expected behaviour

- On a ticket branch (`feature/<n>-*` or `bugfix/<n>-*`), the session reads the ticket's planning folder at its start and after each summary: `spec.md` and `tasks.md` for a spec, `assessment.md` and `fix.md` for a bug. It says in one line what it read.
- A branch with no planning folder reads nothing extra.
- `CLAUDE.md` says that a spec describes the change, and the code is the source of truth for current behaviour.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Add the rule to the after-compaction hook text (rule 1) in `.claude/settings.json`, and update `tests/shared-settings.test.mjs`.
- Add a short "Session start" section to `CLAUDE.md`. Keep `CLAUDE.md` a page of directions, as it says of itself.
- Find the folder from the issue's `Spec:` or `Bug notes:` line, or from the number in the branch name (`.specify/specs/NNN-*` or `.specify/bugs/NNN-*`).

## Acceptance criteria

- [ ] The hook text tells the session to read the ticket's planning folder after a summary, and the test checks it.
- [ ] `CLAUDE.md` has the session-start rule and the "spec is not the source of truth" sentence.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: a short instruction in `CLAUDE.md` and in the after-compaction hook, one line that says what was read, and no script.
- Taken from the plan review: the rule stands before the sentence that ends the hook for other sessions (Codex); the folder is looked for in both places, because a `bugfix` branch can have a spec (Codex); the folder line of the issue is used when the number does not match (Copilot); the one line also comes after a summary (both).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
