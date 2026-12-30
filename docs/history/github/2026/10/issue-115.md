---
kind: "issue"
number: 115
title: "Stop bash from expanding command arguments before they reach the companion"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:13:01Z"
updated_at: "2026-12-30T22:38:49Z"
closed_at: "2026-12-25T09:22:34Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/115"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,47]
---

# Issue #115: Stop bash from expanding command arguments before they reach the companion

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:01Z, https://github.com/tmathura/copilot-plugin-cc/issues/115

## Problem

The slash commands splice `$ARGUMENTS` into a bash command inside double quotes: `plugins/copilot/commands/review.md:46,56`, `adversarial-review.md:51,61`, `status.md:8`, `result.md:8`, `cancel.md:8` (the `!` lines run at expansion time). `setup.md:10,28` does not quote it at all. Double quotes do not stop `$(...)`, backticks, `$VAR`, `\` or `"`. So `/copilot:status $(id)` runs `id`; `check the "foo" handler` changes the argv split; `\n` in focus text becomes `n`.

The test `tests/runtime-review-safety.test.mjs:317` passes the focus text as argv directly, so it does not exercise this path. The risk is mostly self-inflicted, or a pasted command from an untrusted source. The code comes from upstream codex-plugin-cc, so the defect very likely exists there too. Claude Code has no escaping for `$ARGUMENTS`, so a real fix needs another transport. Found by code review on 2026-10-21.

## Expected behaviour

Text a user types after a slash command reaches the companion as typed. Nothing in it runs as a shell command.

## Solution requirements

- Plan with Spec Kit spec flow (it changes plugin command text and may change the companion's input path).
- Choose a transport that bash does not expand, for example: the command file tells Claude to write the arguments to a scratchpad file with the file tool and pass `--prompt-file` or a new `--args-file`; or the command passes `$ARGUMENTS` through single quotes with the `'\''` rule, if Claude Code allows it. Compare the options in the spec.
- Quote `$ARGUMENTS` in `setup.md` at the least.
- Related: #111 fixes what the companion's own splitter does to the text once it arrives. Fix both with one transport if possible.
- Record the difference from upstream in the README section "Differences from the Codex plugin" (security).
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [x] `/copilot:status $(id)` and a focus text with backticks, `$VAR` and `\n` reach the companion as typed and run nothing.
- [x] `setup.md` no longer passes `$ARGUMENTS` unquoted.
- [x] A test covers the chosen transport end to end with the fake copilot CLI.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.



## Plan comparison

- **All three plans agree** (Claude, Codex, Copilot): the shell must not see the typed text as code, all six command files change, the companion gets one new input option, and a test runs the text end to end with the fake Copilot CLI. The rescue agent and its skill change too.
- **They differ on the transport.** Copilot: Claude writes the text to a file, and the companion reads it with `--args-file`. Codex: a new `UserPromptExpansion` hook writes that file. Claude: a heredoc with a quoted end word, read from stdin. Taken: the heredoc. It needs no file and no cleanup, `status`, `result` and `cancel` still run at once, and a test with Claude Code 2.1.358 showed the text arriving unchanged. From Codex's plan comes the hook, but only as a check: it refuses text that would end the heredoc or the command block early.
- **#111 stays its own ticket.** Codex and Copilot also change the companion's splitter here. The issue asks for one transport, which this is; what the splitter does to backslashes and quotes is #111. The rescue request no longer goes through the splitter.
- **Plan review:** 5 rounds. Codex and Copilot found that pasted text could end the heredoc early, so the hook was added. They also led to single quotes for typed option values, and to a size check that is skipped for an unsafe base name. Copilot approves. Rejected: moving rescue to #111 (Codex; it has the same defect), stopping every command when the hook does not run (Codex and Copilot; stated limit), code around what a model writes in its own command (Copilot; the plugin has no place for it), the new option name in a direct call (Codex; every option takes its name), an end word with spaces around it passes (Codex; refusing it is the safe side), open stdin at a rescue with only `--resume` (Codex; same as on `main`, and Claude's Bash tool gives an empty stdin).

  loop ended: no finding changed a requirement or a contract

Spec: .specify/specs/115-typed-text-stays-text/
