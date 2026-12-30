---
kind: "issue"
number: 30
title: "Skip headings and label lines when picking a job summary"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-11T21:40:23Z"
updated_at: "2026-12-30T22:37:02Z"
closed_at: "2026-10-12T21:56:09Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/30"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,46]
---

# Issue #30: Skip headings and label lines when picking a job summary

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-11T21:40:23Z, https://github.com/tmathura/copilot-plugin-cc/issues/30

## Problem

`/copilot:status` can show a heading or a label as a job's summary, not what Copilot found.

`firstMeaningfulLine` in `plugins/copilot/scripts/copilot-companion.mjs` returns the first line of the output that is not empty. A normal review takes its summary from it (line 382), and so do tasks (line 610) and the adversarial review's fallback (line 448).

Copilot's `/review` sets its own output format, and the format changes from run to run. In the 2026-10-11 hand run, three reviews of the same change began with:

- `## Review` (job `review-mv4bkukp-brgj1y`, which the owner saw)
- `**Review findings**`
- `**Findings**`

Each of these lines became the summary in `/copilot:status`. One other run began with a full sentence in bold, and that summary was useful.

Upstream has the same code, but Codex's built-in review always starts with a plain one-sentence summary, so upstream does not show the problem.

## Expected behaviour

A job's summary is the first line that says something. A line that is only a heading or a label is skipped.

## Solution requirements

- Make the fix once, in `firstMeaningfulLine`, so reviews and tasks both get it.
- Skip lines that are only a markdown heading (`#` to `######`), and short bold-only label lines such as `**Findings**`.
- Keep a bold line that is a full sentence. Remove its `**` markers from the summary.
- If every line is skipped, use the fallback the caller gives.
- No change to the review prompt or to the stored job fields.

## Acceptance criteria

- [x] Output that starts with `## Review` gives the next line with real content as the summary.
- [x] Output that starts with `**Review findings**` or `**Findings**` gives the next line with real content.
- [x] Output that starts with a bold full sentence gives that sentence, without the `**` markers.
- [x] Output with only headings gives the caller's fallback.
- [x] Tests cover each case. `npm test` and `npm run build` pass.

Bug notes: .specify/bugs/030-skip-headings-job-summary/
