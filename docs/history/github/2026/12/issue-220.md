---
kind: "issue"
number: 220
title: "Accept a taskkill failure for an ended process on Windows in any language"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T15:29:36Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/220"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,33]
---

# Issue #220: Accept a taskkill failure for an ended process on Windows in any language

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-22T15:29:36Z, https://github.com/tmathura/copilot-plugin-cc/issues/220

## Problem

`looksLikeMissingProcessMessage` (`plugins/copilot/scripts/lib/process.mjs:192`) knows only English texts such as "not found". `taskkill` answers in the language of the system. So on a Windows that is not in English, a cancel of a process that has already ended fails.

Reproduced on 2026-12-22 with a simulated German answer, exit code 128 and `FEHLER: Der Prozess "999999" wurde nicht gefunden.`: `terminateProcessTree` throws. The simulated text was not taken from a real German system.

Found while the same code was ported in tmathura/antigravity-plugin-cc (PR #14), where it is fixed. The code here is unchanged since `5fef77a` (version 1.0.26).

## Expected behaviour

A process that has already ended counts as ended, whatever the language of the system.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Use the exit code of `taskkill` (128) and a check that the root process is gone, not only the text.
- An answer that names other processes that still run stays an error.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A test with a German answer for an ended process gives no error.
- [ ] A test proves that a real failure is still an error.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
