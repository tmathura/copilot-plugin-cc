---
kind: "issue"
number: 188
title: "Keep the reviewers in one list, with one file per reviewer and a way to add or remove one"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:40:57Z"
updated_at: "2026-12-23T09:30:38Z"
closed_at: "2026-12-23T09:30:38Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/188"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,72]
---

# Issue #188: Keep the reviewers in one list, with one file per reviewer and a way to add or remove one

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:40:57Z, https://github.com/tmathura/copilot-plugin-cc/issues/188

## Problem

The local reviewers are named directly in many places: `.claude/skills/workflow-common/REVIEW-LOOP.md:5-41`, `REFERENCE.md:287-316`, `workflow-auto/SKILL.md:44-45` and `:144`, and `workflow-manual`. To add, change or remove a reviewer, you must find and edit all of them. Only the bot reviewers have a table (`PR-REVIEW-LOOP.md:7-15`), and the PR review loop still has Copilot-specific steps in its shared text. Nothing says how to remove a reviewer without breaking the records that older rounds wrote with its name.

Another repo with a similar workflow put all its reviewers in one list in its reference file, with one file per reviewer and a fixed way to add or remove one (2026-12-18).

## Expected behaviour

- One "Reviewers" section in `REFERENCE.md` is the only list of reviewers. It has two tables:
  - **Local reviewers** run on this machine. Each writes a blind plan and reviews each plan, spec, assessment and code round. Here: Codex and Copilot CLI.
  - **Online reviewers** review the PR on GitHub. Here: Copilot (GitHub) and CodeRabbit.
  - Each row gives the reviewer, its record name, its file, and what `workflow-auto` does when it is missing (for example "needed" or "runs when it can; did not run is recorded, not a hold").
- Each reviewer has its own file, `.claude/skills/workflow-common/reviewers/<name>.md`, with fixed sections:
  - **Local reviewer:** readiness check and its fix; its call for each review kind (blind plan, plan review, spec or assessment review, branch review); its background-call form; how to wait for and recover a call; its verdict words; its skip records; its config folder; its clean-up checks; "Outside this file".
  - **Online reviewer:** how to request a review; how to wait and retry; its not-run and skip records; how to read its review; when it has nothing left; how its verdict maps to the record; its closing-record name; "Outside this file".
  - "Outside this file" lists every other place that names the reviewer (for example `poll-reviews.mjs`, `collect-rejected.mjs`, a stats script, tests, CI).
- The loop files hold only shared rules that say "each local reviewer" or "each online reviewer". `REVIEW-LOOP.md` is the local review loop. `PR-REVIEW-LOOP.md` becomes a generic online review loop: steps 1 to 3 (request, wait, read) run for each online reviewer as its file says.
- **Add a reviewer:** add its row and its file, and the places its "Outside this file" list names.
- **Remove a reviewer:** first remove the scripts, tests and CI lines its file lists. Then delete its row and its file. Add a line under **Removed reviewers** with its record name and skip records. Its entries in the record parsers stay, because older round records use that name.
- The record format reads the reviewer names from the tables, so it does not change when a reviewer is added or removed.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- The Copilot CLI stays a local reviewer: this repo tests its own plugin with it. This ticket changes the structure only, not which reviewers run.
- Move the text; change no rule. Each moved rule keeps its wording, except the pointers to its new place.
- Update `workflow-manual`, `workflow-auto` (its start-up readiness check reads the tables), `BUG-TRIAGE.md`, `docs/development.md`, the PR body section of `REFERENCE.md`, and the after-compaction hook text in `.claude/settings.json` with `tests/shared-settings.test.mjs` if the list of files to read again changes.
- Order: after #205 (so `workflow-manual` is split first), and before #198 and #199 (which then work on the new reviewer files). It does not wait for #180: if this lands first, #180 writes its record names into the Reviewers tables.
- The rule holds for every workflow skill file, not only the loop files: `workflow-manual`, `workflow-auto` (also their `description` lines), `docs/development.md` and `CLAUDE.md`. Outside the Reviewers section, the reviewer files, and the scripts with their tests, no text names a reviewer tool as the one a step runs. A grep in the PR shows it.
- Each local reviewer file says how to recover a foreground call that hits the Bash time limit (600000 ms, `REVIEW-LOOP.md:33-35`): the companion job may still run, so read it with `status`, then `status <job-id> --wait`, then `result <job-id>`, instead of starting the review again. First check whether the job really survives the time limit, and write the result in the PR.

## Acceptance criteria

- [ ] `REFERENCE.md` has the "Reviewers" section with the local and online tables, the add and remove steps, and a **Removed reviewers** list (empty for now).
- [ ] Each of the four reviewers has its own file with the fixed sections, including "Outside this file".
- [ ] Outside the Reviewers section and the reviewer files, no loop file names a reviewer tool as the one a step runs.
- [ ] The PR review loop runs request, wait and read per online reviewer file, with no Copilot-only text in the shared steps.
- [ ] A grep over `.claude/skills/workflow-*`, `docs/development.md` and `CLAUDE.md` finds no reviewer tool named as the one a step runs, outside the allowed places. The PR body shows the grep.
- [ ] Each local reviewer file has the recovery steps for a call that hits the time limit.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.




## Plan comparison

- Planned blind: Codex. Copilot's plan is missing: both calls stopped on its `rg` search tool (#215).
- Both plans agree on: two tables and the add and remove steps in `REFERENCE.md`; four files in
  `workflow-common/reviewers/`; the record names of today; `collect-rejected.mjs` with no change; one
  shared call of `poll-reviews.mjs` that waits for all online reviewers, so that nothing is pushed while
  one still works; the after-compaction hook and its test name the reviewer files.
- Taken from Codex: update the numbered steps in `EXPORT.md`; test the recovery of a call at the time
  limit for a review call too, not only for `task`.
- Different: Codex would test the full 600000 ms limit. Claude tests with a short limit, because the
  same step of the Bash tool acts at any limit.
- Plan review (Codex and Copilot): 1 round, 12 findings, 11 applied. The steps of the PR review loop get
  new numbers (request, wait, read are 1, 2, 3), and each pointer to a step follows. The tables give the
  different stop rules of each reviewer. Fixed counts ("both", "all three") go. Each file lists the
  scripts, tests and docs that name its reviewer. The recovery steps cover a job that is still active,
  missing or failed, and the hook asks for recovery before a new call. Rejected: Copilot: match nested
  paths in the hook path test: the hook names the folder `reviewers/`, not a file in it.

loop ended: no finding changed a requirement or a contract
