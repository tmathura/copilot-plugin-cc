---
kind: "issue"
number: 139
title: "Use contextlib.suppress for the temp file cleanup in the builder"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-21T20:26:38Z"
updated_at: "2026-12-30T22:39:47Z"
closed_at: "2026-12-30T06:57:42Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/139"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,38]
---

# Issue #139: Use contextlib.suppress for the temp file cleanup in the builder

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T20:26:38Z, https://github.com/tmathura/copilot-plugin-cc/issues/139

## Problem

After a failed write, `.claude/skills/spec-review-page/build.py` removes its temp file with `tmp.unlink(missing_ok=True)` inside `except OSError: pass` (lines 387-390). An empty `except: pass` is what CodeQL's `py/empty-except` query flags, and it hides the intent: the removal is best effort and its own failure must not replace the write error that is reported next. The repo has no open CodeQL alert for it today (checked 2026-10-21), so this is hygiene, not a finding.

A copy of this builder in another of the owner's repos changed it to `with contextlib.suppress(OSError): tmp.unlink(missing_ok=True)` in its review rounds (2026-10-21). Found while comparing the copies.

## Expected behaviour

The cleanup says in code that its failure is ignored on purpose, and behaves as it does now.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Replace the `try`/`except OSError: pass` with `contextlib.suppress(OSError)`. Check the other `except OSError` blocks in the file (lines 134, 142) and change only those that swallow the error with no other statement.
- No test change is needed if behaviour is the same; say so in the PR.

## Acceptance criteria

- [x] The temp file cleanup uses `contextlib.suppress`, and no `except ...: pass` is left in the builder.
- [x] A failed write still reports the write error and leaves no temp file behind (existing test).
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: `contextlib.suppress` around the one cleanup call. The two other blocks return a value, so they stay. No test changes.
- Plan review: 1 round, `needs-attention`: the plan names the import now (Copilot).

loop ended: no finding changed a requirement or a contract
