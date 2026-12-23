---
kind: "issue"
number: 215
title: "Let read-only Copilot runs use the search tool named rg"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T08:29:23Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/215"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,38]
---

# Issue #215: Let read-only Copilot runs use the search tool named rg

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-22T08:29:23Z, https://github.com/tmathura/copilot-plugin-cc/issues/215

## Problem

A read-only Copilot run stops when Copilot searches text. This hits `/copilot:review`, `/copilot:adversarial-review` and a `task` without `--write`. With Copilot CLI 1.0.122 the run ends with:

> Copilot started the tool "rg", which a read-only run does not allow. The run was stopped.

The plugin allows only `view`, `glob` and `grep` (`READ_ONLY_TOOLS`, `plugins/copilot/scripts/lib/copilot.mjs:50`). It passes them as `--available-tools=view,glob,grep` (line 264), and it stops the run when a started tool has another name (line 374). In the failed runs, Copilot reported its search tool as `rg`, not as `grep`.

Seen on Windows with plugin 1.0.26 and Copilot CLI 1.0.122, three times during #183: both calls of a blind plan, and one code review call. The whole answer is lost each time. A run works when the prompt tells Copilot to use only `view` and `glob`. Seen again on 2026-12-23 during #227: both calls of the blind plan.

## Expected behaviour

A read-only run that searches text goes on and gives its answer. Tools that can write or run a shell command stay refused.

## Solution requirements

- Accept the search tool of Copilot under each name that it reports, in the tool flags and in the check of started tools.
- First find out how Copilot 1.0.122 names the tool in `--available-tools` and in `tool.execution_start`, and whether older supported versions still use `grep`.
- `rg` can run another program (`--pre`). Before `rg` is allowed, check that the tool gives Copilot no such option, so that a read-only run stays read-only.
- If the tool does give Copilot such an option, do not allow `rg` as it is. Block the option, or make Copilot use `grep`, if it still can. If neither works, stop and ask the owner.
- Do not allow any other tool.
- Plugin change: a patch release.

## Acceptance criteria

- [ ] A read-only run in which Copilot starts its search tool, reported as `rg` or as `grep`, ends with an answer.
- [ ] A read-only run still stops when Copilot starts a shell or write tool.
- [ ] Tests with the fake Copilot cover both names and the refused tools.
- [ ] A real `/copilot:adversarial-review` with the current Copilot CLI, with a prompt that asks for a text search, gives a verdict.

***

**Comment** by `tmathura`, 2026-12-23T23:11:00Z, https://github.com/tmathura/copilot-plugin-cc/issues/215#issuecomment-8012485288

Seen again on 2026-12-23 during #258: the first call of the blind plan stopped on `rg` (plugin 1.0.27, Copilot CLI 1.0.122). The second call gave a plan. The later reviews, whose prompts allowed only `view` and `glob`, all gave an answer.
