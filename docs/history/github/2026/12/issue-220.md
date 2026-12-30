---
kind: "issue"
number: 220
title: "Accept a taskkill failure for an ended process on Windows in any language"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T15:29:36Z"
updated_at: "2026-12-26T23:07:31Z"
closed_at: "2026-12-26T23:07:31Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/220"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,47]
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


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: an answer that names no process counts as "already ended" when the exit code is 128 and the root process is gone.
- Added by Claude: the only number in the answer must be the pid that was asked for. `taskkill` gives 128 also when it could not stop a child, and in another language that line could be read as an ended process.
- They differ on the English text. Copilot replaces it. The plan keeps it, so nothing changes on an English Windows.
- Taken from the plan review: tests with exit code 1 and the text of an ended process (Codex, Copilot), with no text, and with a longer number that holds the pid (Codex); the text says that a real Windows in another language was not tried (Codex).
- Not taken: the exit code and the process check also for the English text (Codex, Copilot): `main` accepts that text alone, and the issue asks for other languages.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/220-accept-ended-process/
