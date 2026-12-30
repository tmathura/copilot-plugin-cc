---
kind: "issue"
number: 78
title: "Read the review verdict when Copilot writes text before the JSON"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-14T19:04:45Z"
updated_at: "2026-10-20T09:55:36Z"
closed_at: "2026-10-20T09:55:36Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/78"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,61]
---

# Issue #78: Read the review verdict when Copilot writes text before the JSON

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-14T19:04:45Z, https://github.com/tmathura/copilot-plugin-cc/issues/78

## Problem

`/copilot:adversarial-review` can report "Copilot did not return valid structured JSON" when Copilot
did return a valid verdict. `parseStructuredOutput` (`plugins/copilot/scripts/lib/copilot.mjs`)
removes a code fence only when the whole answer is one fence (`stripCodeFence`). When Copilot writes
a line of text before the fence, `JSON.parse` fails and the user gets no verdict.

Seen on 2026-10-14 (Copilot plugin 1.0.12, Windows, a working-tree review during PR #77). The final
message was:

````text
Fine; EPERM treated as alive (conservative).

```json
{"verdict":"approve","summary":"Ship. ...","findings":[],"next_steps":[]}
```
````

The plugin printed `Parse error: Unexpected token 'F', "Fine; EPER"... is not valid JSON`.

This is a different form from the ones in #34 (no final message, and a `json` tool call).

## Expected behaviour

When the final message holds exactly one fenced JSON block, the review reads the verdict from it,
also when text comes before or after the block.

## Solution requirements

- Read the JSON from the one fenced block in the final message when the whole message is not JSON.
- Keep the current error when there is no fenced block, more than one, or the block is not valid
  JSON. Keep the raw output in the error, as now.
- Do not change the prompt or the schema check.
- The change is in `plugins/copilot/`, so it is a patch release with a `CHANGELOG.md` entry. If it
  differs from upstream, add it to "Differences from the Codex plugin" in the README.

## Acceptance criteria

- [ ] A test with the fake Copilot CLI: a final message with a line of text, then a fenced JSON
      verdict, gives that verdict.
- [ ] Tests show that two fenced blocks, or a fenced block that is not valid JSON, still give the
      "did not return valid structured JSON" error.
- [ ] `npm test` passes, and CI passes on Windows, macOS and Linux.


## Plan comparison

- **Agree:** Claude, Codex and Copilot find the same root cause: `stripCodeFence` needs the whole message to be one fence. All three keep the first parse as it is. When it fails, they find all fenced blocks and parse only when there is exactly one; otherwise the old error and the raw output stay. All three test with `FAKE_COPILOT_ANSWER`, extend the README bullet, and make release 1.0.16. All three rejected an unanchored first-match regex, because it would ignore a second block.
- **Taken from Codex:** tests for text after the block, text on both sides, and CRLF line ends.
- **Plan review (5 rounds):** the returned error is the first one, from `JSON.parse(stripCodeFence(rawOutput))`, as today. Blocks pair from left to right, and an opening line with no closing line is an error. More failure tests: a valid block with an invalid or empty block (in both orders), a bare invalid fence, and an unclosed fence. A wrong-shape verdict in a fence still gets the schema error. `docs/architecture.md` is updated too.

Bug notes: .specify/bugs/078-read-verdict-text-before-json/
