---
kind: "issue"
number: 158
title: "Move the spec folders to .specify/specs"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-11-13T21:55:40Z"
updated_at: "2026-12-30T22:40:07Z"
closed_at: "2026-11-15T07:20:25Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/158"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,133]
---

# Issue #158: Move the spec folders to .specify/specs

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-11-13T21:55:40Z, https://github.com/tmathura/copilot-plugin-cc/issues/158

## Problem

The planning folders are in two places. Spec folders are in `specs/` at the repo root. Bug notes
are in `.specify/bugs/`. There is no single parent folder for both.

State of `main` at 23adb5b:

- `specs/` holds two folders, `005-copilot-plugin-port` and `108-copilot-reviews-whole-diff`, and
  no loose files. `.specify/specs/` does not exist.
- 19 tracked files outside `specs/` name the path `specs/`:

  | File | Mentions | Managed by Spec Kit |
  | --- | --- | --- |
  | `docs/development.md` | 14 | no |
  | `.claude/skills/workflow-common/REFERENCE.md` | 9 | no |
  | `.claude/skills/workflow-ticket/SKILL.md` | 9 | no |
  | `.claude/skills/spec-review-page/SKILL.md` | 5 | no |
  | `.claude/skills/speckit-specify/SKILL.md` | 5 | yes |
  | `.claude/skills/workflow-branch/SKILL.md` | 2 | no |
  | `.claude/skills/workflow-manual/SKILL.md` | 2 | no |
  | `.specify/templates/plan-template.md` | 2 | yes |
  | `.specify/templates/tasks-template.md` | 1 | yes |
  | `.claude/skills/spec-review-page/build.py` | 1 (a comment) | no |
  | `.gitattributes` | 1 | no |
  | `.specify/memory/constitution.md` | 1 | no |
  | `CLAUDE.md` | 1 | no |
  | `UPSTREAM.md` | 1 (a link, two paths) | no |
  | `.specify/bugs/022-rescue-setup-step/fix.md` | 1 | no |
  | `.specify/bugs/107-split-events-at-lf-only/assessment.md` | 1 | no |
  | `.specify/bugs/107-split-events-at-lf-only/review.html` | 1 | no (generated) |
  | `.specify/bugs/117-free-dead-reclaim-lock/assessment.md` | 1 | no |
  | `.specify/bugs/117-free-dead-reclaim-lock/review.html` | 1 | no (generated) |

- Six files inside the spec folders also name their own path (14 mentions), and
  `specs/108-copilot-reviews-whole-diff/review.html` embeds those files.
- `.specify/scripts/bash/create-new-feature.sh:279` sets `SPECS_DIR="$REPO_ROOT/specs"`. No skill
  in this repo runs that script. In Spec Kit 1.1.3, `/speckit-specify` makes the folder from its
  own text (`.claude/skills/speckit-specify/SKILL.md:84-93`), and it uses
  `SPECIFY_FEATURE_DIRECTORY` as given when the user passes it. The other scripts read
  `SPECIFY_FEATURE_DIRECTORY` or `.specify/feature.json` (`.specify/scripts/bash/common.sh:188-213`).
- This repo always passes the folder (`docs/development.md`, "Using it" and "Folder names"). So the
  move needs no edit to a managed file.
- `specify integration upgrade` refuses to run when a managed file was changed by hand
  (`docs/development.md`, "Upgrading"). The repo has no place that records such edits.
- No relative link in a spec leaves its spec folder. The only two (`checklists/requirements.md`
  in each folder) point to `../spec.md`.
- No open pull request, local branch or worktree touches `specs/`. The four open pull requests are
  Dependabot updates.
- No CI workflow names `specs/`. `tests/spec-review-page.test.mjs` uses `specs` only as the name of
  a folder that the test makes.

## Expected behaviour

All planning folders have one parent: specs in `.specify/specs/NNN-<name>/`, bug notes in
`.specify/bugs/NNN-<slug>/`. The way a spec is written and used stays the same. Only its place
changes.

## Solution requirements

- Move both spec folders with `git mv`, so that the history follows the files.
- Change paths only. Change no decision text in a spec and no rule in the constitution. For the one
  path in the constitution, follow its own amendment rule.
- Do not edit a managed Spec Kit file: the `speckit-*` skills, `.specify/scripts/` and
  `.specify/templates/`. The new place comes from the folder that the workflow passes
  (`SPECIFY_FEATURE_DIRECTORY=.specify/specs/NNN-<name>`) and from `.specify/feature.json`.
- Update each file in the table that is not managed: docs, the workflow skills, the
  `spec-review-page` skill, `CLAUDE.md`, `UPSTREAM.md`, the bug notes, and the pattern in
  `.gitattributes`. In `workflow-ticket`, also update the rename step and its `grep` patterns.
- Update the paths that the moved specs give for themselves.
- Build each `review.html` that embeds a changed file again with `spec-review-page`. Do not edit it
  by hand.
- Check that `spec-review-page` (`build.py`) accepts a folder under `.specify/specs/`, and add a
  test for it if none covers it.
- In `docs/development.md`, say that without a passed folder `/speckit-specify` still writes to
  `specs/`, because its text is managed.
- Check that `specify integration upgrade claude` on the same version still runs with
  `.specify/specs/` present and leaves it alone.

## Acceptance criteria

- [x] `specs/` at the repo root is gone, and both folders are in `.specify/specs/`.
- [x] `git log --follow` on one moved file shows commits from before the move.
- [ ] A search of the tracked files for the old path finds it only in the managed Spec Kit files.
      The PR lists those mentions with the reason for each.
- [x] No managed Spec Kit file changed: `git diff main --stat` shows none of them.
- [x] A script checks every relative link in the moved specs, and none is broken.
- [x] `/speckit-specify SPECIFY_FEATURE_DIRECTORY=.specify/specs/<name>`, run in a temporary copy,
      writes `spec.md` there and writes that path to `.specify/feature.json`. `setup-plan.sh --json`
      then gives the same folder. The PR shows the output.
- [x] `workflow-ticket` adds the issue number to a folder in `.specify/specs/` and writes the line
      `Spec: .specify/specs/NNN-<name>/`.
- [x] `git check-attr` shows `linguist-generated` for a `review.html` under `.specify/specs/`.
- [x] `npm test` and `npm run build` pass.
- [x] The PR says what was not checked, and what breaks for a branch that still has files in
      `specs/`.


## Plan comparison

Codex and Copilot each wrote a plan from the issue text alone, before they saw Claude's plan.

- **Agree (all three):** `git mv` of both folders; path-only edits in the six moved spec files, the
  docs, the workflow skills, `spec-review-page`, `CLAUDE.md`, `UPSTREAM.md`, the three bug notes
  and `.gitattributes`; a PATCH raise of the constitution to 3.1.1; no edit to a managed file; a
  rebuild of the three pages (108, 107, 117) with `build.py`; new build tests for a folder under
  `.specify/specs/`, one that builds and one with a linked parent; the checks in a temporary copy.
- **Copilot:** keep the line count of each changed spec file, so the citations of the pages still
  land; take each page's content fragment from the existing page; remove `specs/` from the release
  table in REFERENCE.md. Claude's plan had all three.
- **Codex:** run `setup-plan.sh --json` with no environment override, so it proves that the folder
  comes from `.specify/feature.json`. Taken. Search for the old root path with a boundary, because
  a plain search for `specs/` also matches the new path. Taken.
- **Differs, Codex:** test the `workflow-ticket` numbering in a temporary fixture, with a rerun and
  the name boundary. `workflow-ticket` is skill text, not code, so there is no test file for it.
  Taken as a check by hand in a temporary clone, not as a committed test.
- **Differs, Copilot:** it weighed leaving the old paths in merged specs and closed bug notes, and
  rejected that because the issue asks for the update. Claude agrees. The constitution says a
  merged spec folder is history; the plan reads that rule as being about what a spec decides, and
  changes only the paths.
- **From the plan review (3 rounds, both approve):** the link check in `spec-review-page` names the
  real parent folder for each kind of folder; each rebuilt page replaces its `delta` section; a
  script proves that the spec, bug-note and constitution diffs hold only the path change;
  `rmdir specs` after the moves; the merge of an older branch that still has a folder in `specs/`
  is tested, not assumed.

***

**Comment** by `tmathura`, 2026-12-30T22:40:07Z, https://github.com/tmathura/copilot-plugin-cc/issues/158#issuecomment-8236897800

Acceptance criteria that are not met

- A search of the tracked files for the old path finds it only in the managed Spec Kit files. The PR lists those mentions with the reason for each.
  Reason: The PR lists every mention with a reason, but its table shows that the old path is also in docs/development.md and in the workflow-ticket skill, which are not managed Spec Kit files.
