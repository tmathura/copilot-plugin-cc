---
kind: "issue"
number: 115
title: "Stop bash from expanding command arguments before they reach the companion"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:13:01Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/115"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,34]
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

- [ ] `/copilot:status $(id)` and a focus text with backticks, `$VAR` and `\n` reach the companion as typed and run nothing.
- [ ] `setup.md` no longer passes `$ARGUMENTS` unquoted.
- [ ] A test covers the chosen transport end to end with the fake copilot CLI.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
