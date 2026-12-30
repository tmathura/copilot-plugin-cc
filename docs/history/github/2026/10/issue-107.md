---
kind: "issue"
number: 107
title: "Read Copilot JSON events that hold a line or paragraph separator"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-20T19:57:44Z"
updated_at: "2026-12-30T22:38:30Z"
closed_at: "2026-10-26T23:48:42Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/107"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,61]
---

# Issue #107: Read Copilot JSON events that hold a line or paragraph separator

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-20T19:57:44Z, https://github.com/tmathura/copilot-plugin-cc/issues/107

## Problem

The companion reads Copilot's JSON events with `node:readline` (`plugins/copilot/scripts/lib/prompt-mode.mjs:198`). `readline` ends a line at U+2028 (line separator) and U+2029 (paragraph separator), as well as at LF and CR. JSON allows both characters unescaped inside a string, so Copilot can print an event that holds one. The companion then gets the event in two pieces, and neither piece parses. The run fails.

Seen on 2026-10-20 in #105, review round 16: `/copilot:adversarial-review` read a file that held a raw U+2028, and the run ended with:

```
Copilot error: Failed to parse Copilot JSON output: Unterminated string in JSON at position 1832 (line 1 column 1833)
{"type":"tool.execution_complete", ... "result":{"content":"...
```

Reproduced without Copilot: one valid JSON line with a raw U+2028 in a string gives 2 `line` events from `readline.createInterface`, and `JSON.parse` fails on both. `JSON.parse` of the whole line works.

So any review or task fails when Copilot reads, quotes or writes text with one of these characters, for example a file copied from a web page or a Word document.

Upstream codex-plugin-cc reads its spawned client the same way (`scripts/lib/app-server.mjs:220`, `readline.createInterface({ input: this.proc.stdout })`), so the defect very likely exists upstream too.

## Expected behaviour

An event line splits only at LF (a CR before it is dropped). A raw U+2028 or U+2029 inside a JSON string stays in the event, and the run goes on.

## Solution requirements

- Split Copilot's stdout into event lines at LF only, for example with the chunk buffer that upstream's `handleChunk` uses for its broker path.
- Keep every other part of the event handling the same, also the error that quotes a line that is not JSON.
- Add the U+2028 and U+2029 cases to the prompt-mode fake and to `tests/prompt-mode.test.mjs`.
- Check upstream codex-plugin-cc for the same defect, and report it there if it exists ("Tickets", Upstream).

## Acceptance criteria

- [x] An event whose JSON string holds a raw U+2028 or U+2029 is read as one event, and the run succeeds.
- [x] A line that is not JSON still fails the run with an error that quotes the line.
- [x] CRLF line ends from Copilot still work.
- [x] `npm test` covers both separator characters.

## Plan comparison

- Codex, Copilot and Claude agree on the cause (readline also ends lines at U+2028 and U+2029) and
  the fix: an LF-only chunk buffer after upstream's `handleChunk` in `prompt-mode.mjs`, one CR
  dropped, a last line with no LF flushed at stdout end, `handleLine` and its quoting error kept.
- Codex added chunk-split and joined-event tests and the README "Differences from the Codex plugin"
  entry (Principle I); Claude takes both.
- The plan review added: output after the run has finished is ignored (a stop that fails can finish
  the run while stdout is open); tests for a lone CR (only LF splits), CR and LF in separate chunks,
  a not-JSON last line with an immediate exit, a timeout with a partial line, and an event over 1 MB;
  the lone-CR difference from readline written down; inline test scripts for the chunk cases.
- Test source writes the separators as `String.fromCharCode(0x2028)`, because a raw separator in a
  file breaks the installed Copilot plugin when it reads that file (seen while planning this ticket).
- Upstream has the same reader; the owner reports it there.
- Plan review: 2 rounds with Codex and Copilot; both approve in round 2.

Bug notes: .specify/bugs/107-split-events-at-lf-only/

***

**Comment** by `tmathura`, 2026-10-21T08:50:38Z, https://github.com/tmathura/copilot-plugin-cc/issues/107#issuecomment-6311963726

Review notes from a code read on 2026-10-21 (main at 960d3c1).

**Upstream check, done.** Upstream's spawned client also uses `readline`: `plugins/codex/scripts/lib/app-server.mjs`, `SpawnedCodexAppServerClient.initialize()` calls `readline.createInterface({ input: this.proc.stdout })`. Only its broker client reads with `handleChunk`, which splits at LF. No open upstream issue mentions U+2028 or U+2029 as of today, so it still needs to be reported there.

**Two things for the fix that the body does not say:**

- When the chunk buffer replaces `readline`, flush what is left in the buffer when stdout ends, before `finish()` resolves the exit. A last event with no trailing LF would otherwise be lost. `readline` did this flush on its own.
- `handleLine` skips a line when `line.trim()` is empty. `trim()` also removes U+2028 and U+2029, so a line that holds only those characters is skipped as blank. That is fine, just do not read it as a sign that the splitter is wrong.

**Confirmed on Node 24.18:** `readline` also ends a line at a lone CR. `JSON.stringify` never writes a raw CR, so only U+2028 and U+2029 matter, as the body says. Split at LF only and drop a CR right before it.
