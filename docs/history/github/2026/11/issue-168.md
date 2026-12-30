---
kind: "issue"
number: 168
title: "Build the spec review page with a Sonnet subagent"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-11-17T23:43:43Z"
updated_at: "2026-12-30T22:40:27Z"
closed_at: "2026-11-18T14:31:30Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/168"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,80]
---

# Issue #168: Build the spec review page with a Sonnet subagent

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-11-17T23:43:43Z, https://github.com/tmathura/copilot-plugin-cc/issues/168

## Problem

The ticket workflow builds or refreshes the spec review page after the Step 6 commit and after each
review round that changed a Markdown file in the planning folder
(`.claude/skills/workflow-common/REFERENCE.md`, "Spec review page", step 1). The build runs in the
main session. It reads the whole planning folder and the previous page, and writes a content
fragment. All of that stays in the main session's context for the rest of the run, on the session's
model, which is the most costly one. The page is a reading aid: it needs careful reading of the
folder, not the main session's memory of the run.

Another repo with the same skill moved the build into a subagent on Sonnet (2026-11-05). The main
session keeps only the missing-anchor count and makes the commit.

## Expected behaviour

- The page is built by a subagent that runs on Sonnet.
- The subagent reads the folder, diffs from the previous page, builds the page and reports the
  missing-anchor count. It does not commit.
- The main session checks that the count is 0 and commits the page on its own, as today.
- A failed build is handled as today (Retry / Abort).

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Change step 1 of "Spec review page" in REFERENCE.md: run `spec-review-page` on the folder in a
  subagent started by an Agent call with `model: sonnet`. Give the reason in one sentence: a
  subagent started without `model` runs on the main session's model, and a skill's own `model:`
  line does not apply inside a subagent, so the Agent call names the model.
- The prompt to the subagent gives the folder path and says: build the page with the skill, do not
  commit, report the line `missing anchors: <n>`.
- Change no other rule of the page step: when it runs, the remove case, the commit of the page on
  its own, the hand-written page rule.
- `spec-review-page/SKILL.md` changes only if a sentence there says who runs the build.
- Build one page this way on a real planning folder and show the result in the PR body.

## Acceptance criteria

- [x] REFERENCE.md "Spec review page" step 1 runs the build in a subagent with `model: sonnet`,
      and the main session checks the count and commits.
- [x] The PR body shows one page built this way with `missing anchors: 0`, and that the subagent
      made no commit.
- [x] No other rule of the page step changed (word diff in the PR).
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

- **Agree:** Codex, Copilot and Claude change only step 1 of "Spec review page" in REFERENCE.md.
  All leave `spec-review-page/SKILL.md` alone, because no sentence there says who runs the build.
  All keep Retry / Abort and step 2. All prove the change with a word diff and one real build whose
  HEAD does not move.
- **Differ:** Codex would build the proof page in a throwaway checkout. Copilot and Claude build it
  in the worktree and `git restore` the merged page after. Claude keeps the restore: it is simpler,
  and the branch gets no change to the folder either way.
- **Taken from the blind plans:** Codex's point to make sure the page build tests run (they need
  Python 3.9 or later; the test file asserts that CI runs them).
- **Claude added:** the HEAD check in the rule, and "where the skill says to ask, stop and report
  why", because the skill's Step 1 asks in some cases and a subagent cannot ask the owner.
- **Plan review (3 rounds, both approve at the end):**
  - Round 1, Codex: the build prints `missing anchors: 0` before it writes the page, and a failed
    write exits 1 after that line. The rule now also asks for the build's exit code, which must
    be 0.
  - Round 2, Codex: the snapshot of the folder 156 page (`9f57c50`) no longer exists. The proof uses
    folder 107, whose snapshot `fbf0cfc` exists on `main`.
  - Round 2, Codex: a subagent can write the page and then fail to report. A retry would then diff
    from the new page and lose "What moved". The rule now puts the page back as the noted HEAD has
    it before a retry.
- **Constitution Check:** I, III and Implementation-to-Spec Consistency not relevant (workflow text
  only, no Copilot call, no spec folder). II met (text written here, nothing copied). IV not
  relevant to the plugin; the HEAD check proves the subagent did not commit. V met (no new shell
  form). VI met (`npm test` with the page build tests, build, version check, plugin validate, and
  the real build on folder 107).
