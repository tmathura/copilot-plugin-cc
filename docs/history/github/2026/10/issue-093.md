---
kind: "issue"
number: 93
title: "Escape backslashes in status table cells"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-19T21:24:59Z"
updated_at: "2026-10-20T11:06:41Z"
closed_at: "2026-10-20T10:27:01Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/93"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,42]
---

# Issue #93: Escape backslashes in status table cells

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-19T21:24:59Z, https://github.com/tmathura/copilot-plugin-cc/issues/93

## Problem

CodeQL alert #1 (`js/incomplete-sanitization`, security level high) points at `escapeMarkdownCell` in `plugins/copilot/scripts/lib/render.mjs:98-103`. The function escapes `|` as `\|` but does not escape `\`. So a value that already holds `\|` becomes `\\|`: Markdown reads `\\` as one backslash and the `|` as a cell break. A job title or summary with that text breaks the status table that `appendActiveJobsTable` (`render.mjs:124`) prints.

The same code is in upstream codex-plugin-cc (`plugins/codex/scripts/lib/render.mjs:95-100`, main at `db52e28f4d9ded852ab3942cea316258ae4ef346`), so the defect exists upstream too.

## Expected behaviour

Any text in a status table cell stays in its own cell, also when it holds `\` or `\|`. CodeQL reports no `js/incomplete-sanitization` alert for `render.mjs`.

## Solution requirements

- Escape `\` before `|` in `escapeMarkdownCell`, so `\|` in the input becomes `\\\|`.
- Keep the newline handling and `trim()` as they are.
- Add a test with a job summary that holds `\|`, and check that the table row keeps its column count.
- List the difference from upstream in the README section "Differences from the Codex plugin" (correctness), unless upstream has fixed it by then.

## Acceptance criteria

- [ ] `escapeMarkdownCell("a\\|b")` returns `a\\\\\\|b` (the text `a\\\|b`).
- [ ] A test covers a value with `\|` in the status table.
- [ ] The CodeQL alert for `render.mjs` is closed after the merge.
- [ ] The README lists the difference from upstream, or the PR says upstream fixed it.

## Plan comparison

- **Agree:** Claude, Codex and Copilot find the same root cause: `escapeMarkdownCell` escapes `|` but not `\`, so `\|` becomes `\\|` and the pipe ends the cell. All three add `.replace(/\\/g, "\\\\")` before the `|` replace, keep the newline handling and `trim()`, test the status table row with a parity-aware split (a pipe after an even number of backslashes is a cell break), and add the README bullet (upstream main `db52e28` still has the old code). On today's code the row has 9 cells, not 8.
- **Differ:** Copilot would export `escapeMarkdownCell` to test it directly. Codex and Claude keep it private and test through `renderStatusReport`; the summary cell must be exactly `a\\\|b`, the same text as the acceptance example.
- **Taken from Codex:** test cases for a lone backslash, more than one backslash before a pipe, and CRLF and trim handling.
- **Plan review (1 round):** both approved. Taken from Copilot's notes: the split is a small helper in the test file, and a value that ends in `\` gets a case too.
- Patch release 1.0.17, because the status output changes.

Bug notes: .specify/bugs/093-escape-backslashes-status-table/

***

**Comment** by `tmathura`, 2026-10-20T11:06:41Z, https://github.com/tmathura/copilot-plugin-cc/issues/93#issuecomment-6289462866

Reported upstream: openai/codex-plugin-cc#823
