---
kind: "issue"
number: 166
title: "Add the after-compaction hook and the 400k compaction window to the shared settings"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-11-17T23:43:36Z"
updated_at: "2026-11-18T03:48:18Z"
closed_at: "2026-11-18T03:48:18Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/166"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,94]
---

# Issue #166: Add the after-compaction hook and the 400k compaction window to the shared settings

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-11-17T23:43:36Z, https://github.com/tmathura/copilot-plugin-cc/issues/166

## Problem

When Claude Code summarizes a long conversation (a compaction), the summary can drop rules that
live only in the workflow skill files. #141 added the sentence "Read it again after each summary of
the conversation" to the first line of each `workflow-*` skill. That sentence is itself text in the
conversation, so a summary can drop it too. Nothing outside the conversation brings the rule back.

A summary can also turn the output of a check into one word, such as "clean" or "no findings". A
later step can then record the check as run and passed with no output to show for it.

The repo has no `.claude/settings.json`, so it shares no hook and no setting with a new clone or a
second PC.

Another repo with a similar ticket workflow solved this in its shared `.claude/settings.json`
(2026-11-11): a `SessionStart` hook with the matcher `compact` that prints the re-read rules after
each compaction, and `CLAUDE_CODE_AUTO_COMPACT_WINDOW=400000`, so a compaction happens at about
400k tokens and not only at the model's limit.

## Expected behaviour

- After each compaction, the session gets the re-read rules from a hook, with no step by hand.
- The rules reach every clone of the repo, because they are in the tracked `.claude/settings.json`.
- A check counts as run only when it ran after the compaction, or when the summary quotes its
  output.
- A session that runs no workflow skill is told to do nothing.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Add a tracked `.claude/settings.json` (`.gitignore` already keeps `settings.local.json` out) with:
  - `"env": { "CLAUDE_CODE_AUTO_COMPACT_WINDOW": "400000" }`. First check in the Claude Code docs
    that the window is capped at the model's own context window, and say so in the PR.
  - a `SessionStart` hook, matcher `compact`, type `command`, with a short timeout, whose command
    prints the text with `cat <<'EOF'`.
- Keep the text inline in the hook. Do not run a script by a path: after `EnterWorktree` a relative
  path can run a PR worktree's copy of the script.
- The hook text says, for a session that runs `workflow-auto`, `workflow-manual` or a step skill
  one of them calls:
  1. Read again `.claude/skills/workflow-common/REFERENCE.md` and the `SKILL.md` of the skill whose
     step you are on. Under `workflow-auto`, also `workflow-manual/SKILL.md`.
  2. Read again the scratchpad files the current step names. Under `workflow-auto`, that always
     includes `<scratchpad>/workflow-auto-report.md`.
  3. Record a check (the commands in REFERENCE.md "Commands", a reviewer, a Spec Kit check, a
     release run step) as run only when you ran it after this compaction, or when the summary
     quotes its output. A result the summary only restates, such as "clean", is not its output.
- Keep the sentences that #141 added to the skills. The hook adds to them.
- Say in the root `CLAUDE.md`, in a few lines, what the two settings do and why the hook text is
  inline.
- If the ticket that splits REFERENCE.md lands first, the hook also names the split-out files of
  the current step. If it lands later, that ticket updates the hook text.
- Show in the PR body that the hook command prints the text and exits 0 from the repo root and
  from a subfolder, in Git Bash on Windows.

## Acceptance criteria

- [ ] `.claude/settings.json` is tracked and holds the `compact` hook and the 400k window.
- [ ] The hook text is inline and names REFERENCE.md, the current skill's `SKILL.md`, the
      scratchpad files and the rule for checks.
- [ ] The hook command prints the text and exits 0 from the repo root and from a subfolder (shown
      in the PR body).
- [ ] The root `CLAUDE.md` says what the two settings do.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

Claude, Codex and Copilot each planned from the issue text alone (2026-11-18).

- All three plans agree: two files (`.claude/settings.json` and the root `CLAUDE.md`), the inline
  `cat <<'EOF'` hook, no script, no plugin change, no release, and the #141 sentences stay.
- Timeout: Codex and Copilot said 5 seconds. Claude keeps 10, because Git Bash can start slowly on
  Windows, and the hook does no harm while it waits.
- Codex also asked for `git diff --check` and a `/compact` test in a live session. The first is
  taken. The second cannot run inside the workflow run that makes the change; the PR says it was
  not done.
- Copilot named a simpler option, the rules in `CLAUDE.md` only, and rejected it itself: the hook
  brings the rules back at the moment of the compaction.
- Claude added: under `workflow-auto`, the hook also names `workflow-auto/SKILL.md`, because a
  summary can drop that skill's own rules too.
- Plan review by Codex and Copilot, 3 rounds, both approve. Codex found two points, both taken:
  the PR body must say that the window is capped at the model's context window, and the hook text
  must say "before you go on with the current step", not "before the next step".


Scope, 2026-11-18: the PR also changes one row of the answer table in `.claude/skills/workflow-auto/SKILL.md` and adds `tests/shared-settings.test.mjs`. The PR review found that a new run of `/speckit-bug-test` after a compaction asks to overwrite `test.md`, and the table had no answer for that case. The test file checks the settings file and the hook text.
