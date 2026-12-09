---
kind: "issue"
number: 111
title: "Keep backslashes and apostrophes in focus text and rescue prompts"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:12:48Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/111"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,41]
---

# Issue #111: Keep backslashes and apostrophes in focus text and rescue prompts

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:12:48Z, https://github.com/tmathura/copilot-plugin-cc/issues/111

## Problem

Every slash command passes its arguments to the companion as one quoted string: `review "$ARGUMENTS"`, `adversarial-review "$ARGUMENTS"`, `status "$ARGUMENTS"`, and the rescue skill says `task "<raw arguments>"`. With one argument, `normalizeArgv` (`plugins/copilot/scripts/copilot-companion.mjs:182-191`) splits it like a shell with `splitRawArgumentString` (`plugins/copilot/scripts/lib/args.mjs:80-132`). The splitter drops every `\`, opens a quote at every `'` or `"`, and collapses the white space between tokens.

Confirmed on 2026-10-21 by running the function:

- `--base release/2026 focus on C:\repo\x` gives the focus text `focus on C:repox`.
- `--scope working-tree it's broken` gives `its broken`.
- A `task` prompt `Fix the bug in C:\src\app.cs:\n1. don't touch tests\n2. keep the "legacy" path` loses the path, the apostrophe and the line break before it, because the rest of the text is read as one quoted token.

So on Windows a file path in any focus text or rescue prompt reaches Copilot wrong, and a prompt with an apostrophe or a list loses its shape. The test "focus text with shell characters reaches the prompt unchanged" (`tests/runtime-review-safety.test.mjs:317`) passes the focus text as its own argv entry, so it never goes through the splitter. The code comes from upstream codex-plugin-cc (same `normalizeArgv`), so the defect very likely exists there too.

## Expected behaviour

Focus text and a rescue prompt reach Copilot as the user typed them: backslashes, apostrophes, quotes and line breaks kept. Only the flags at the start are parsed.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Smallest fix in the splitter: keep a backslash that is not followed by a quote, and treat a quote inside a word as text. Or stop splitting after the last flag and keep the rest as one text.
- Check the rescue agent and skill text: the subagent can pass the prompt with `--prompt-file`, which needs no splitting at all.
- Add tests with a Windows path, an apostrophe inside a word, a quoted word and a line break, through the one-argument path that the commands use.
- Record the difference from upstream in the README section "Differences from the Codex plugin" (correctness).
- Related: #115 covers what bash does to `$ARGUMENTS` before the companion sees it. The two can share one transport change.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] `/copilot:adversarial-review focus on C:\repo\x` sends `C:\repo\x` to Copilot.
- [ ] A focus text or rescue prompt with an apostrophe, a quoted word and a line break reaches Copilot unchanged.
- [ ] Tests cover the one-argument path with these cases.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
