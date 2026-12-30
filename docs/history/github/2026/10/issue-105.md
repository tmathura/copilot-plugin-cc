---
kind: "issue"
number: 105
title: "Add the spec review page to the ticket workflow"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-20T14:50:51Z"
updated_at: "2026-12-30T22:38:28Z"
closed_at: "2026-10-21T07:10:02Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/105"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Constitution Check","Plan comparison"]
body_text: true
body_lines: [10,82]
---

# Issue #105: Add the spec review page to the ticket workflow

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-20T14:50:51Z, https://github.com/tmathura/copilot-plugin-cc/issues/105

## Problem

A reviewer must read every Markdown file in a spec folder (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, `tasks.md`, `checklists/`) to judge a spec. For `specs/005-copilot-plugin-port/` that is 10 files and 2534 lines. The ticket workflow has no step that condenses them.

The owner's [removed: private term] repo has a Claude Code skill for this, `spec-review-page`. It builds one `review.html` per spec folder: the change on one screen, what moved since the last read, diagrams, examples, what breaks, what to check, and the source files with line-cited claims. The owner copied it as a kit to `~/Downloads/spec-review-page-kit/` (`INTEGRATION.md`, `skill/SKILL.md`, `skill/build.py`, `skill/template.html`).

Constitution Principle II allows code from only three sources: this repo, upstream codex-plugin-cc, and the Spec Kit files already here. The kit is none of these.

## Expected behaviour

- With the spec flow, the workflow builds the page after the first commit (Step 6), and refreshes it after each round of fixes that changed Markdown in the spec folder. The "What moved" section then shows what that round changed.
- The refresh rule is written once, in REFERENCE.md "Checking review findings". The other places point to it.
- The constitution allows the owner's own tooling from another repo, outside the plugin.

## Solution requirements

- Copy the kit's `skill/` to `.claude/skills/spec-review-page/`. `template.html` stays as it is. Change only the [removed: private term] names and paths (`INTEGRATION.md`, "Where [removed: private term] names appear"): the example folder, the ticket id `#<n>`, and the folder `specs/NNN-*/` from the branch `<type>/<n>-<slug>`. Two more changes come from REFERENCE.md "Shell and paths": run the build with `uv run --no-project python`, and pass `--title` in single quotes.
- Keep the kit's "Rules to keep": no review controls, every claim cited, the build overwrites only its own page, no commit unless asked.
- Hooks, matched to the kit's four places:
  1. after the spec review loop: `workflow-manual` Step 6 builds the first page (spec flow only) and commits it on its own;
  2. every review round that applies findings: the rule, in REFERENCE.md "Checking review findings"; Step 7 point 3 points to it;
  3. the PR review loop: step 6 points to it before the push;
  4. a spec decision that changes during implementation: the sweep is committed in Step 6 or a round commit, so the same pointers cover it. `docs/development.md` "Keeping the spec current" refreshes the page after the commit, not before.
- The rule: it applies when the folder holds a `review.html` that the skill built (its marker) and a commit changed a Markdown file in that folder. Once, before the push, after every change in the folder is committed: run the skill on the folder; the build must print `missing anchors: 0`; commit the page on its own (`workflow-commit`, description `Refresh the spec review page`, file list `<folder>/review.html`). A failed build offers only Retry or Abort, because a skipped refresh pushes a stale page. A Codex and Copilot round inside a PR round does not refresh by itself. A round with no Markdown change, or a hand-written `review.html`, leaves the page alone.
- `.gitattributes`: `specs/**/review.html -diff linguist-generated=true`, so branch reviews do not read the generated page.
- `tests/spec-review-page.test.mjs` tests the build with a local Python (`python3`, then `python`, probed with `--version`). It skips locally and fails in CI when there is none.
- Amend the constitution (3.0.0 → 3.1.0): Principle II gets a 4th source, repo tooling outside the plugin that the owner wrote in another of the owner's own repos. Its PR names the origin, lists the files, and says someone read them line by line.
- Add the skill to the `CLAUDE.md` layout, and a `uv` row to the REFERENCE.md tools table.
- No match, so nothing is added: the kit's "Apply only" round, colleague reviews, and bug triage folders.
- Do not commit a test `review.html` for `specs/005-copilot-plugin-port/`.
- Not a release: no file under `plugins/copilot/` changes.

## Acceptance criteria

- [ ] `.claude/skills/spec-review-page/` holds the three kit files; `template.html` is identical to the kit's; `grep -ri [removed: private term]` on the folder prints nothing.
- [x] The rule is in REFERENCE.md "Checking review findings" once; `workflow-manual` Step 6, Step 7 point 3 and PR review loop step 6 point to it.
- [x] The skill, run on `specs/005-copilot-plugin-port/`, builds a page with `missing anchors: 0`, within the word and diagram budget. The page is not committed.
- [x] A refresh in a throwaway clone shows a clean snapshot (no `-wip`) and the previous snapshot as the delta start.
- [x] `tests/spec-review-page.test.mjs` covers a good build (non-ASCII text kept), the previous-snapshot line, and the failures: bad citation, hand-written page, no Markdown, colliding anchors. Each failure leaves the existing file unchanged.
- [x] A `--title` with `$(echo x)` and a `'` reaches the page literally.
- [x] The constitution is at 3.1.0 with the 4th source.
- [x] `npm run build`, `npm test`, `npm run check-version` and `claude plugin validate .` pass.

## Constitution Check

| Principle | Mark |
| --- | --- |
| I. Upstream parity | Not relevant: no plugin file changes. |
| II. Only reviewed code | Met after the amendment: the kit is the owner's own tooling from [removed: private term], outside the plugin; the PR names its origin, lists the three files, and says they were read line by line. |
| III. Copilot CLI through documented interfaces | Not relevant: no Copilot CLI call. |
| IV. Safe by default | Met: the build overwrites only a page with its marker and writes no secret. The page loads mermaid 11.17.2 from jsdelivr, pinned with an SRI hash, and Google Fonts CSS. It runs from disk, not in the plugin. |
| V. Cross-platform | Met: the workflow calls the build from bash through `uv`, with repo-relative paths; the build is standard-library Python. The skill run is tested on Windows only; the build tests run in CI on all three OSes. |
| VI. Tested, including failure paths | Met: `tests/spec-review-page.test.mjs`; the clone refresh and title quoting are checked by hand. No plugin change, so no release run. |
| Implementation-to-Spec Consistency | Met: the page is rebuilt in the same PR, right after the spec commit. |

## Plan comparison

- **Agree (all three):** copy the skill into `.claude/skills/spec-review-page/`; the four places are the end of planning, the round that handles findings, the PR review loop, and the spec sweep in Step 4; one rule, pointers elsewhere; test on `specs/005-copilot-plugin-port/`; no new workflow step.
- **Codex differs:** the rule in `workflow-manual` Step 7. Kept in REFERENCE.md "Checking review findings": every loop uses it, and shared rules live there. Codex documents `python` as a tool; this plan uses `uv` (already used for Spec Kit, works where `python` is missing).
- **Copilot differs:** it could not read the kit (its sandbox refused `~/Downloads`), so its plan is partial. It proposed `.gitignore` for `review.html` (rejected: "What moved" reads the previous committed page) and covering bug triage folders (rejected: the skill is for `specs/`).
- **Taken from Codex:** `docs/development.md` rebuilt the page before the commit, which gives a `-wip` snapshot; now after the commit. The negative checks.
- **Taken from Copilot:** the `grep` for leftover [removed: private term] names; `git status` shows no `review.html`.
- **Plan review (6 rounds, both approve):** the first page moved from Step 1 to after the Step 6 commit; the rule names the commit file list, the Retry / Abort failure path and the hand-written-page case; the Principle II amendment and the Constitution Check (owner's decision); `--title` in single quotes; `build.py`'s usage line loses `[removed: private term]-NNN`; the build tests in `tests/` (offline Python, fail in CI without one, non-ASCII fixture).

Scope 2026-10-20 (review round 1): the refresh runs once for each review round (or the Step 6 commit) that changed spec Markdown, before the next round or the push, not once before the push, so "What moved" shows what that round changed, as the owner asked. `.gitattributes` joins the "not a release" row of REFERENCE.md. The kit files have CRLF line endings; the repo stores them with LF, so `template.html` is identical to the kit's apart from line endings.

Scope 2026-10-20 (owner, after PR review): make sure every part of the copied skill fits this repo, and fix the kit's own code defects, with tests. So `SKILL.md` text that described [removed: private term] (artifact host, publishing, [removed: private term] example files and labels, decision ids, where the ticket number comes from) is rewritten for this repo. `build.py` gets fixes: lines counted by LF as git and grep count them (CRLF counts once; a form feed or a lone CR does not split), a BOM dropped, one-pass placeholder fill, the "What moved" nav entry taken from the content's delta section (the `--no-delta` flag is removed), word and diagram counts read with the HTML parser, one read of the previous page, a clear error for non-UTF-8 files, and an atomic LF write through a temp file of its own. In `template.html`, the legend chip is no longer a citation link, and only real chips light up on hover. The page for `specs/005-copilot-plugin-port/` is checked in a real browser (headless Edge): diagrams render, and a citation chip opens its source line. This replaces "change only the [removed: private term] names" and "`template.html` identical to the kit's".





Scope 2026-10-21 (owner, before merge): the page also covers bug triage folders (`.specify/bugs/NNN-<slug>/`), because they are committed and reviewed too. This replaces "No match, so nothing is added: ... bug triage folders". The skill finds and maps a bug folder (`assessment.md`, `fix.md`, `test.md` into the same seven sections), `workflow-manual` Step 6 builds the first page for bug triage as for the spec flow, the refresh rule names both folder kinds, and `.gitattributes` marks a bug folder's page as generated. Checked on `.specify/bugs/093-escape-backslashes-status-table/`: 0 missing anchors, and the page renders in a browser.

***

**Comment** by `tmathura`, 2026-12-30T22:38:28Z, https://github.com/tmathura/copilot-plugin-cc/issues/105#issuecomment-8236860771

Acceptance criteria that are not met

- The first criterion: the three files of the skill, and a `template.html` that is identical to the one of the kit.
  Reason: The three files are there. `template.html` differs: the PR changed its legend chip, because a later scope line of the owner replaced that requirement.
