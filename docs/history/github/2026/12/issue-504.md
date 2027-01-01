---
kind: "issue"
number: 504
title: "Write each session variable once to the env file"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-31T21:49:48Z"
updated_at: "2027-01-01T02:55:14Z"
closed_at: "2027-01-01T02:39:51Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/504"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,50]
---

# Issue #504: Write each session variable once to the env file

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T21:49:48Z, https://github.com/tmathura/copilot-plugin-cc/issues/504

## Problem

The `SessionStart` hook writes two variables to the file in `CLAUDE_ENV_FILE`. `appendEnvVar` in `plugins/copilot/scripts/session-lifecycle-hook.mjs:54` always adds a line at the end and never looks at the file. Claude Code runs this hook at the start of a session, and again after a resume, a `/clear` and a summary. So the same lines are added each time.

Claude Code puts the text of this file in front of each Bash command. On Windows the length of one command is limited, so in a long session the Bash tool can refuse a command as too long. Seen on 2026-12-26 in a session of about one day: codex-plugin-cc, where this function comes from, had written its three lines 17 times (6460 bytes), and Bash took only very short commands. Our function works in the same way.

## Expected behaviour

The file holds each variable of this plugin once, with its newest value, however many times the hook runs.

## Solution requirements

- Fix it in `appendEnvVar`, for each variable that the hook writes.
- Never change or remove a line of another plugin or of the user.
- A value can hold quotes and line breaks. Match the whole export that the hook wrote, so that no half of it stays behind and breaks each Bash command.
- A file that already holds old copies is cleaned at the next start.
- A value that did not change adds nothing.
- Look for the fault in the issues and PRs of openai/codex-plugin-cc, as "Upstream" in `docs/development.md` says.
- This changes the plugin, so it is a patch release.
- When the last line of the file has no line end, start a new line first, so that the variable is not glued to it.

## Acceptance criteria

- [x] A test with a file whose last line has no line end shows that this line and the new variable both stay right.
- [x] A test runs the hook several times with the same input, and each line is there once. The test fails before the fix.
- [x] A test runs the hook with a new value, and a shell that reads the file gets the new value.
- [x] A test shows that other lines in the file stay as they are.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

Codex and Copilot CLI each wrote a plan from the issue alone. Both agree with Claude on the cause (the function adds without a look at the file), on the place of the fix (`appendEnvVar`) and on the approach: match each whole export with the quotes that the hook writes, also over several lines, take out the old copies, and add the new one at the end.

- **Taken from Codex:** a value that changes and then changes back must be right too, and a reason why the open upstream PR 876 is not enough.
- **Taken from Copilot CLI:** nothing that the other plans do not have.
- **Different:** both would write nothing when the file has one right copy already. The plan review showed that a later export of the same name in another form would then win. So the hook always puts its export at the end; with the same values, the text stays the same.
- **Refactor that the tests need:** `findBash` moves from `tests/runtime-typed-arguments.test.mjs` (its present caller) to `tests/helpers.mjs`, because `tests/runtime-hooks.test.mjs` needs it too.

Plan review: 2 rounds, Codex needs-attention, Copilot CLI needs-attention; exit: no finding changed a requirement or a contract

Bug notes: .specify/bugs/504-write-session-variables-once/

***

**Comment** by `tmathura`, 2026-12-31T22:11:21Z, https://github.com/tmathura/copilot-plugin-cc/issues/504#issuecomment-8266660087

Plan review round 1 (2026-12-31): Codex needs-attention, 5 findings; Copilot CLI needs-attention, 2 findings

fixed: Codex: a byte that is not UTF-8 in a line of others would change

rejected: Codex: a line in exactly the form of our export inside a value of another program is removed (part of the finding above): rare case: both names belong to this plugin, a value that is escaped as the hook does it cannot hold such a line, and a reader for shell text would miss our own old copies after an apostrophe in a comment

rejected: Codex: an export that an older version glued to a line of others is not cleaned: rare case: the hook cannot tell what the line was, the copy does not grow, and the file belongs to one session

fixed: Codex: the rule to write nothing leaves a later export of the same name in another form in force

fixed: Codex: the notes do not name the comment on the upstream report and the other upstream PRs

fixed: Codex: no test for a failed read, and the four commands are not named

rejected: Copilot CLI: a line of another program in exactly the form of our export is removed: rare case: both names belong to this plugin, a value that is escaped as the hook does it cannot hold such a line, and a reader for shell text would miss our own old copies after an apostrophe in a comment

fixed: Copilot CLI: the rule to write nothing leaves a later export of the same name in another form in force

***

**Comment** by `tmathura`, 2026-12-31T22:14:15Z, https://github.com/tmathura/copilot-plugin-cc/issues/504#issuecomment-8266713574

Plan review round 2 (2026-12-31): Codex needs-attention, 2 findings; Copilot CLI needs-attention, 1 finding

fixed: Codex: the write helper writes a string as UTF-8, so the plan must give it a buffer

fixed: Codex: the plan does not say which tests fail before the fix

fixed: Copilot CLI: the write helper writes a string as UTF-8, so the plan must give it a buffer

loop ended: no finding changed a requirement or a contract
