---
kind: "issue"
number: 502
title: "Say that a failed review failed before showing its text"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-31T21:49:42Z"
updated_at: "2027-01-01T05:21:49Z"
closed_at: "2027-01-01T05:14:51Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/502"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,56]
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

- [x] A test with a failed status and a text shows the failure first, and the text marked as raw.
- [x] A test shows that the summary of such a job names the failure.
- [x] The tests for a review that succeeded pass unchanged.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

Codex and Copilot CLI each wrote a plan from this issue alone.

- **Same in all three plans:** both places take any text as the review, with no look at the status. The fix looks at the status first, in `renderNativeReviewResult` and in the summary of `executeReviewRun`. The report then has the failure, the reason, and the text marked as raw. The JSON output and the report of a review that succeeded do not change. Patch release 1.0.68.
- **Different:** the summary. Codex: only "Copilot review failed." Copilot CLI: the reason. Claude: `Review failed: ` and the first line of the reason, because the first line on stderr can be a warning.
- **Only in Claude's plan:** the fence around the raw text is longer than each fence in it, because a review text often has code blocks.
- **Taken from the others:** a reason also when there is no error text (Codex), and a test that the JSON fields of a failed review stay (both).
- **Refactor:** the text for a failed run with no error text becomes one function (callers: the adversarial review, `task`, and now this review). The safe fence in `git.mjs` becomes the function `codeFence` (callers: the part for untracked files, and now `renderNativeReviewResult`). The reason: no second and third copy. The present outputs stay the same.

Plan review: 1 round, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

Bug notes: .specify/bugs/502-failed-review-says-so-first/

***

**Comment** by `tmathura`, 2027-01-01T04:42:49Z, https://github.com/tmathura/copilot-plugin-cc/issues/502#issuecomment-8273259936

Plan review round 1 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI approve

fixed: Codex: the block with the reason keeps a fence of three backticks, and a code block in the error text can break the block after it

fixed: Codex: the renderer does not know Copilot's exit code, and no test has a failed run with no error text

fixed: Codex: the notes do not say that the summary stays the stop error when Copilot cannot be stopped, and no test checks that report

fixed: Codex: the notes do not say that the case with no text has an error text

loop ended: no finding changed a requirement or a contract
