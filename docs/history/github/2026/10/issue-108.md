---
kind: "issue"
number: 108
title: "Give Copilot reviews the whole diff of a large change"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-21T07:18:04Z"
updated_at: "2026-12-30T22:38:34Z"
closed_at: "2026-10-26T17:38:00Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/108"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,100]
---

# Issue #108: Give Copilot reviews the whole diff of a large change

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T07:18:04Z, https://github.com/tmathura/copilot-plugin-cc/issues/108

## Problem

A Copilot review of a change with more than 2 files reads only part of the diff.

- `collectReviewContext` (`plugins/copilot/scripts/lib/git.mjs:370`) puts the diff in the prompt only
  when the change has at most 2 files (`DEFAULT_INLINE_DIFF_MAX_FILES`) and at most 256 KB. This limit
  comes from upstream, where Codex runs `git diff` itself above it, one file at a time.
- Copilot has no shell in a review. Above the limit, `writeReviewPatches` (`git.mjs:349`) writes the
  whole branch diff to one file, `branch.patch`, and Copilot reads it with the `view` tool.
- On PR #106 (11 files, an 82 KB patch), Copilot's adversarial reviews said that the patch view cut
  `build.py` short, and that it did not read `SKILL.md`, `template.html`, the tests or the
  `docs/development.md` change. It approved from that part.
- So most tickets, which change more than 2 files, get a Copilot review from a part of the diff.
  This is not checked yet: the cause (the view cut-off or Copilot stopping early) is seen once, not
  proved.

Planning has a smaller gap. In the blind plan for #105, Copilot could not read the kit in
`~/Downloads`, because its sandbox reads only the repo, so its plan was partial. The "Blind plan"
rule in `.claude/skills/workflow-common/REFERENCE.md` does not say what to do with input files
outside the repo.

## Expected behaviour

- A Copilot review of a diff up to 256 KB gets the whole diff in its prompt, whatever the file
  count.
- Above 256 KB, Copilot gets one patch file per changed file and a list of those files, so that each
  `view` call is small and it can see what it has not read.
- A blind plan or plan review whose task uses files outside the repo gives both reviewers the text
  of those files.

## Solution requirements

- First, test the cause: run a Copilot adversarial review of the same large diff with the current
  patch file and with the diff inline, and compare which files Copilot says it read.
- Change only the Copilot side. Keep upstream's limit where it still fits, and record each
  difference, with its reason, in the README section "Differences from the Codex plugin" and in
  `specs/005-copilot-plugin-port/` (research §2 and the call-site map).
- Keep the patch folder rules: exact `git diff` bytes, the folder in the plugin's job storage,
  removed after the run and on a signal. This also applies to the stop-time review gate, which uses
  the same patches.
- Do not give Copilot a shell or `git` in a review.
- Add a line to the "Blind plan" rule: when the task uses files outside the repo, paste their text
  into the prompt file.
- Changes plugin files, so this is a release (spec flow).

## Acceptance criteria

- [x] The test of the cause is in the PR body: the files Copilot read with the old and the new input.
- [x] A branch review of 3 or more files and at most 256 KB puts the whole diff in the prompt.
- [x] A review above 256 KB writes one patch per changed file and a list of them, for branch and
      working-tree scope, and for the stop-time review gate.
- [x] Tests cover both paths with the fake copilot CLI, and the patch folder is still removed after
      the run and on a signal.
- [ ] The README differences section and the spec 005 folder say what changed and why.
- [x] The "Blind plan" rule says how to pass files that are outside the repo.
- [x] The version is raised and `CHANGELOG.md` has the entry.

## Plan comparison

Codex and Copilot each wrote a plan from this issue alone.

- **Agree:** drop the file count from the inline test and keep 256 KB; keep the `maxInlineFiles`
  option so tests can force the patch folder; one numbered patch per changed file above 256 KB,
  listed in the prompt with the file it holds; keep `withReviewPatches` (folder, `--add-dir`,
  removal after the run and on a signal), so the gate needs no logic change; tests in
  `tests/git.test.mjs`, `tests/runtime-review-safety.test.mjs` and `tests/runtime-hooks.test.mjs`;
  the README differences item and the "Blind plan" line.
- **How to make the per-file patches:** both plans run one `git diff -- <paths>` for each file
  (Copilot with `--name-status -z -M`, so a rename passes both names). Claude's plan splits each
  full diff at its `diff --git` lines instead: one git call, the parts joined are the exact bytes,
  and renames, binary patches and submodule lines stay as git prints them, with no path parsing.
  Taken: Claude's.
- **Untracked files:** Copilot splits `untracked.md` per file. Claude keeps one file, because the
  untracked text is in the prompt in both modes already. Taken: Claude's.
- **Spec 005:** both plans edit `specs/005-copilot-plugin-port/` as the issue asks. The
  constitution says a merged spec folder is history, so Claude records the change in
  `specs/108-copilot-reviews-whole-diff/` and the README instead (scope line below).
- **Release level:** both say minor. Claude says patch (1.0.18): no command, flag or output
  changes.
- **Taken from the blind plans:** a test at exactly 256 KB against just above it (Codex); the note
  that one file above 256 KB still needs ranged `view` calls (Codex), kept as an edge case.
- **Cause test, old input (done):** a Copilot adversarial review of the PR #106 diff with the 1.0.17
  plugin said it read all 11 files. Its log shows 5 `view` calls on `branch.patch`, each cut at
  about 40 KB, and Copilot asked again from where each cut came. So a full read depends on Copilot
  seeing each cut. The new-input run comes with the code.

2026-10-21: scope: `specs/005-copilot-plugin-port/` is not changed. The constitution
("Implementation-to-Spec Consistency") says a merged spec folder is history. This ticket's spec
folder and the README record the change instead.

Spec: specs/108-copilot-reviews-whole-diff/

***

**Comment** by `tmathura`, 2026-10-21T08:50:40Z, https://github.com/tmathura/copilot-plugin-cc/issues/108#issuecomment-6311964309

Review notes from a code read on 2026-10-21 (main at 960d3c1).

- **One constant covers both paths.** The companion (`copilot-companion.mjs:359` and `:404`) and the stop gate both call `collectReviewContext(cwd, target)` with no options. So the change to the inline rule in `git.mjs` reaches the gate at once; no call-site change is needed for the "whatever the file count" criterion.
- **The 256 KB budget counts only `git diff` output.** Untracked file bodies are inlined in both modes (`git.mjs:271` and `:281`, up to 24 KB each, no cap on the count), and `writeReviewPatches` writes the same text again to `untracked.md`. A probe with 20,000 one-byte untracked files gave `inputMode: self-collect` and a 5.5 MB prompt. A fresh repo with an unignored `dist/` folder is enough to hit this. A bytes-only rule leaves the prompt unbounded unless untracked bodies join the budget. Worth fixing in the same change, since it decides what "whole diff in the prompt" means.
- **`writeReviewPatches` runs `getWorkingTreeState` again** (`git.mjs:356`). Its untracked list can differ from the one the context used if a file appears between the two calls. Reuse `context.changedFiles` instead.
- **Tests that assume "3 small files force self-collect".** `tests/git.test.mjs:163` and `makeLargeRepo` in `tests/runtime-helpers.mjs` ("three files above the inline limit of two"), plus the gate tests built on it, flip to inline under a bytes-only rule. Either pass `maxInlineFiles` there (the plan keeps that option) or give them a fixture above 256 KB.
- **If a per-path `git diff -- <file>` route is ever taken instead of the planned `diff --git` split:** do not take names from `--name-only`. Even with `core.quotePath=false`, git quotes a name with a tab, newline, quote or backslash (`git.mjs:17-18`), so the pathspec matches nothing. Use `-z`. And `--name-only` lists a rename under its new name only, so a per-path diff loses rename detection. The planned split at `diff --git` lines avoids both.

***

**Comment** by `tmathura`, 2026-12-30T22:38:34Z, https://github.com/tmathura/copilot-plugin-cc/issues/108#issuecomment-8236862854

Acceptance criteria that are not met

- The README differences section and the spec 005 folder say what changed and why.
  Reason: The README differences section says what changed and why, but the spec 005 folder was not changed, because the constitution treats a merged spec folder as history; the change is recorded in the spec folder of #108 instead.
