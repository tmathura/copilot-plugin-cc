# Bug Assessment: A failed review shows its text without saying that it failed

- **Slug**: 502-failed-review-says-so-first
- **Created**: 2027-01-01
- **Source**: pasted text (issue #502)
- **Verdict**: valid
- **Severity**: medium. A person can read a failed review as a clean one.

## Report (summarized)

`/copilot:review` can fail after Copilot has sent some text. The report then starts with that text and does not say that the review failed.
An error text comes only below it, under `stderr:`. The job summary is the first line of the text too, whatever the status is.

## Reproduction

On 2027-01-01, on commit 8e736543:

- `renderNativeReviewResult` with status 1, the text "No issues found so far." and no error text gives the title, the target and the text.
  Nothing says that the review failed.
- `/copilot:review` with the fake Copilot, behaviour `fail` and the same text, ends with exit 1. The report has the text first and the error
  below it. The job is `failed`, and its summary is "No issues found so far."

Expected: the report first says that the review failed, then gives the reason, and then the text, marked as raw. The summary names the
failure.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/render.mjs`, `renderNativeReviewResult`: it looks at the text before the status. "Copilot review failed."
  comes only when there is no text.
- `plugins/copilot/scripts/copilot-companion.mjs`, `executeReviewRun`, the part for the plain review: the summary is the first line of the
  text, with no look at the status.
- `/copilot:result` and `/copilot:status` show what this run saved: the report and the summary. So they are right when these two are
  right.

`renderNativeReviewResult` has one caller, `executeReviewRun`. The adversarial review and `task` do not use it, and
their reports give the error already. The summary of a failed `task` has the same fault as the one of the review. The issue is only about
reviews, so that is left for its own ticket.

## Root Cause Hypothesis

Both places take any text as the review. A run that fails can have sent text before. Confidence: high, it is reproduced.

## Proposed Remediation

**Preferred**: look at the status first, in both places.

The report of a failed review has, after the title and the target:

1. `Copilot review failed.`
2. the reason, in the block `stderr:` as today. With no error text, the reason is `Copilot reported a failed run (exit code <n>).` The
   renderer knows only the status 0 or 1, so `executeReviewRun` makes this text from Copilot's own exit code and gives it to the renderer.
3. when there is a text: the line `Raw final message:` and the text in a code block. The adversarial review marks such a text in the same
   way.
4. the reasoning, as today.

A review text is Markdown and often has code blocks of its own. One of them would end the block early, and the rest would then look like the
review. So the fence is longer than each run of backticks in the text. The block `stderr:` comes just before it and gets such a fence too. A
review that succeeded shows its warnings in the same block. Its report changes only when a warning has three backticks or more, which break
the block today.

The summary of a failed review is `Review failed: <first line of the reason>`. The reason alone is not enough, because the first line on
stderr can be a warning. One case keeps its own summary, as today: when Copilot cannot be stopped, the job's summary is that error, because
it names the process that a cancel must still stop (`tracked-jobs.mjs`).

In all other ways, the report and the summary of a review that succeeded do not change. The JSON output does not change: its fields and
their content stay the same, also `copilot.stderr`, which stays empty when there is no error text.

**Refactor**, needed so that there is no third copy of a text and no second copy of the fence:

- `copilot-companion.mjs`: the text for a failed run with no error text is there two times (the adversarial review and `task`). It becomes
  one small function with three callers: these two and the plain review. The two present outputs do not change.
- `git.mjs`: the fence that is longer than the backticks in a text is made inside the function for an untracked file. It becomes an
  exported function `codeFence(text)`. Callers: that function, with the same output, and `renderNativeReviewResult` for its two blocks.

**Alternatives**:

- Put only the line "Copilot review failed." on top: the text would still come before the reason and look like the review.
- Leave the text out: it can help to see how far the review came, and the issue asks to keep it.
- A plain fence of three backticks: a code block in the text ends it.

**Known effect**: when a review is complete but its Copilot cannot be stopped, the run counts as failed today (exit 1). Its text then comes
under `Raw final message:` too, after the reason `Copilot (process <n>) could not be stopped`. The whole text is still there.

**Upstream**: codex-plugin-cc has the same defect, in `renderNativeReviewResult` and in the summary. No issue or PR there reports it. No
code is taken from there.

**Files likely to change**: `plugins/copilot/scripts/lib/render.mjs`, `plugins/copilot/scripts/copilot-companion.mjs`,
`plugins/copilot/scripts/lib/git.mjs`, `tests/render.test.mjs`, `tests/runtime-review.test.mjs`, `tests/fake-copilot-fixture.mjs`, one row
in the README section "Differences from the Codex plugin", one point in "The answer" in `docs/architecture.md`,
`plugins/copilot/CHANGELOG.md` and the version files (1.0.68, patch).

**Tests to add**:

- `tests/render.test.mjs`, written first, must fail before the fix: status 1 with a text and an error text. The whole report is compared:
  the failure, the reason, then the text under `Raw final message:`. A second case has code blocks in the text and in the error text: each
  fence is longer.
- `tests/render.test.mjs`: status 1 with an error text and no other text gives the failure and the reason, and no raw block. Status 0 with
  a text and a warning on stderr gives the report of today. These two pass before the fix too, and guard what must stay.
- `tests/runtime-review.test.mjs`, must fail before the fix: a review whose Copilot sends a text and then fails ends with exit 1. The job
  is `failed`, and its summary starts with `Review failed: ` and has the error. `/copilot:result` shows the report with the failure first.
  `review --json` has the fields of today, with the text in `copilot.stdout`.
- `tests/runtime-review.test.mjs`, must fail before the fix: Copilot sends a text and fails with exit code 2 and no error text. The report
  and the summary name exit code 2, and `copilot.stderr` in the JSON output stays empty. The fake Copilot gets a behaviour for this.
- `tests/runtime-review.test.mjs`, must fail before the fix: Copilot answers and cannot be stopped. The report has the failure first, then
  the stop error, then the answer under `Raw final message:`. The summary of the job is the stop error, as the present test in
  `tests/runtime-review-safety.test.mjs` checks.

**Checks**: `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .`.

The present tests stay as they are.

## Risks & Considerations

- A script that reads the report of a failed review as text sees another order. The documented output for scripts is `--json`, and it does
  not change.

## Open Questions

None.

## Constitution Check

- I. Upstream parity: met. The difference gets a row in the README with its reason (correctness).
- II. Only reviewed code: met. The code is written here, and the normal review loops run.
- III. Copilot CLI through documented interfaces only: not relevant. No Copilot call changes.
- IV. Safe by default: met. No process, permission or file access changes. The report shows no text that it did not show before.
- V. Cross-platform: met. It is only text.
- VI. Tested: planned, and met when the tests above pass. The failure paths are a failed run with and without an error text, and a Copilot
  that cannot be stopped. The release run on Windows comes after the merge.

Mode: bug triage
