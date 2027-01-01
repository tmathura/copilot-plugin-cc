---
kind: "issue"
number: 502
title: "Say that a failed review failed before showing its text"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-31T21:49:42Z"
updated_at: "2026-12-31T22:00:09Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/502"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,42]
---

# Issue #502: Say that a failed review failed before showing its text

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T21:49:42Z, https://github.com/tmathura/copilot-plugin-cc/issues/502

## Problem

`/copilot:review` can fail after Copilot has sent some text. The report then starts with that text and does not say that the review failed. `renderNativeReviewResult` in `plugins/copilot/scripts/lib/render.mjs:301` writes "Copilot review failed." only when there is no text.

With status 1, the text "No issues found so far." and no error text, the whole report is:

```text
# Copilot Review

Target: x

No issues found so far.
```

When there is an error text, it comes only below the answer, under `stderr:`. The job summary has the same fault: `executeReviewRun` in `plugins/copilot/scripts/copilot-companion.mjs:480` takes the first line of the text, whatever the status is. A person can read a failed review as a clean one.

## Expected behaviour

The report of a failed review first says that the review failed. Then it gives the reason, and then the text that came before the failure, marked as a raw message and not as the review. The job summary names the failure.

## Solution requirements

- Fix the report in `renderNativeReviewResult` and the summary in `executeReviewRun`.
- The report of a review that succeeded stays as it is.
- The JSON output keeps its fields.
- This changes the plugin, so it is a patch release.

## Acceptance criteria

- [ ] A test with a failed status and a text shows the failure first, and the text marked as raw.
- [ ] A test shows that the summary of such a job names the failure.
- [ ] The tests for a review that succeeded pass unchanged.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
