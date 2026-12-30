---
kind: "issue"
number: 123
title: "List every accepted flag in the command hints and the companion usage text"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:13:25Z"
updated_at: "2026-12-27T02:50:16Z"
closed_at: "2026-12-27T02:50:16Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/123"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,48]
---

# Issue #123: List every accepted flag in the command hints and the companion usage text

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:25Z, https://github.com/tmathura/copilot-plugin-cc/issues/123

## Problem

`docs/conventions.md` says the command files are the contract: arguments, flags and what they print. Three command files and the companion usage text leave out flags that the companion accepts:

- `plugins/copilot/commands/review.md:3` and `adversarial-review.md:3` (`argument-hint`) omit `--model` and `-m`. The companion parses them (`plugins/copilot/scripts/copilot-companion.mjs:843-847`) and the README (lines 85, 101-102) and `docs/configuration.md:225-226` document them.
- The companion usage text (`copilot-companion.mjs:97-98`) omits `--model` for the two review commands.
- `plugins/copilot/commands/status.md:3` omits `--json` and `--poll-interval-ms` (`copilot-companion.mjs:1050`).

Found by the documentation review on 2026-10-21.

## Expected behaviour

Each command's `argument-hint` and the companion usage text list every flag the companion accepts for that command, and nothing it does not.

## Solution requirements

- Plan with Spec Kit bug triage (it changes plugin command text).
- Add the missing flags to the three hints and to `printUsage`. Compare every command against the parser once, so no other flag is missing.
- Extend `tests/commands.test.mjs` to check that each flag in a command's `argument-hint` is one the parser accepts, and the other way round, so this cannot drift again.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] `review.md`, `adversarial-review.md` and `status.md` hints list `--model`/`-m`, and `--json`/`--poll-interval-ms`, as the parser accepts them.
- [ ] The companion usage text lists `--model` for both review commands.
- [ ] A test compares the hints with the parser for every command.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: the parser options of each command go into one table, the handlers read it, and a test compares it with the hints and the usage text, both ways. All three list the same missing flags.
- `/copilot:rescue`: its hint keeps its own rules, because Claude reads its flags before it calls `task`. The test names each exception.
- Copilot and Codex print the internal names in the help too. The plan leaves them out, because no user needs them.
- Plan review: 1 round, Codex and Copilot `needs-attention`. Applied: `--cwd` and `-C` stand in the hints (both); `-m` stays out of the rescue hint, because the rescue rules know only `--model` (both); the test uses the real `--help` output and the options that each handler takes (Codex); the wait options of status stand with the job id (Codex).

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/123-list-every-accepted-flag/
