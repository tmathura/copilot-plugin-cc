---
kind: "issue"
number: 151
title: "Fix release run step 4 of v1.0.23"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-27T19:59:02Z"
updated_at: "2026-12-30T22:39:57Z"
closed_at: "2026-10-27T23:21:14Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/151"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,81]
---

# Issue #151: Fix release run step 4 of v1.0.23

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-27T19:59:02Z, https://github.com/tmathura/copilot-plugin-cc/issues/151

## Problem

Release run step 4 of v1.0.23 failed (table: https://github.com/tmathura/copilot-plugin-cc/pull/150#issuecomment-6452177627).
A background `task --write` whose prompt held double quotes (`Add the comment line "// Checked by
the release run." at the top of math.js. Change no other file.`) failed at once, before Copilot
ran:

```text
Copilot stopped before it sent a result (exit 1).
Session name must not contain double quotes.
```

`buildTaskThreadName` in `plugins/copilot/scripts/lib/copilot.mjs:89` makes the session name from
the first 56 characters of the prompt, and `copilot.mjs:212` passes it as `--name=<name>`.
Copilot CLI 1.0.95 refuses a name with a `"`. So every `/copilot:rescue` or `task` whose prompt has
a double quote in its first 56 characters fails, in the foreground and the background. The same
task without the quotes completed. The defect is older than v1.0.23, which changed only the modes
of the state folders and job files (#126).

## Expected behaviour

A task runs whatever characters its prompt holds. The session name still shows the start of the
prompt, so the user can find the session in Copilot.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Make the session name safe for Copilot CLI: remove or replace the double quote, and check which
  other characters Copilot CLI refuses in `--name` (for example a newline or a control character),
  in one place where the name is built.
- Do not change the prompt that Copilot receives.
- A test that a prompt with `"` (and any other refused character found) gives a name without it,
  and a run through the fake Copilot CLI that refuses such a name, as the real one does.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry. That entry
  must also say what v1.0.23 changed, because v1.0.23 is not published: on macOS and Linux the
  plugin's state folders and job files are owner-only, also under `CLAUDE_PLUGIN_DATA`
  ("Release" in `docs/development.md`).

## Acceptance criteria

- [x] A task whose prompt holds double quotes runs and completes, also as a background task.
- [x] The session name still starts with the start of the prompt, without the refused characters.
- [x] A test covers the refused characters, with the fake Copilot CLI refusing them as the real one
      does.
- [x] The `CHANGELOG.md` entry covers this fix and the v1.0.23 change.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and
      the release run passes step 4.

Release fix: v1.0.23, step 4

## Plan comparison

- Codex, Copilot and Claude agree: the name comes from the prompt through `buildTaskThreadName`, the
  one place to fix; filter the excerpt before the 56-character cut, keep the prefix and the empty
  fallback, leave the prompt Copilot receives as it is; the fake CLI refuses such a name; runtime
  tests for a foreground and a background task; a 1.0.24 patch whose CHANGELOG entry also gives the
  unpublished 1.0.23 change.
- Codex and Copilot both said to check first what else Copilot CLI refuses. Claude probed Copilot CLI
  1.0.95 (a bad `--model`, so no model call runs): it refuses `"`, ASCII control characters (tab,
  U+0001, U+007F), more than 100 UTF-16 units, and an empty name; it accepts other punctuation,
  non-ASCII, emoji and C1 controls. Taken: replace `"` and U+0000 to U+001F and U+007F with a space;
  the length and empty rules already hold (at most 80 units, bare-prefix fallback).
- Copilot would replace control characters too; Codex would start with the quote and widen only on
  proof. The probe gave the proof, so both are taken.
- Codex adds a README difference bullet; taken (Principle I).
- Plan review (2 rounds, both approve in round 2) added: direct fake-CLI tests of each refused name
  and the boundaries; the fake CLI's check after its run record, so tests see the refused name; a
  read-only foreground case; a unit test of the length rule, the empty fallback and the ends of the
  control range; `claude plugin validate .` in the checks; and the CHANGELOG plan (a 1.0.24 entry
  that repeats the 1.0.23 change; the 1.0.23 entry stays).

Bug notes: .specify/bugs/151-safe-session-name/
