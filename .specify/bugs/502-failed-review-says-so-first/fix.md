# Bug Fix: A failed review shows its text without saying that it failed

- **Slug**: 502-failed-review-says-so-first
- **Fixed**: 2027-01-01
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The report and the summary of `/copilot:review` now look at the status first. A failed review says that it failed, then why, and then shows
its text as raw. Patch release 1.0.68.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/render.mjs` | modified | `renderNativeReviewResult` looks at the status first; both blocks use `codeFence` |
| `plugins/copilot/scripts/copilot-companion.mjs` | modified | new `explainFailedRun`, with three callers; the summary of a failed review |
| `plugins/copilot/scripts/lib/git.mjs` | modified | `codeFence` is now a function of its own; the output is the same |
| `tests/render.test.mjs` | added tests | three tests |
| `tests/runtime-review.test.mjs` | added tests | three tests |
| `tests/fake-copilot-fixture.mjs` | modified | new behaviour `fail-silent` |
| `README.md`, `docs/architecture.md`, `docs/operations.md` | modified | the difference from Codex |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.68 |

`docs/companion-cli.md` needed no change, because the JSON output did not change.

## Tests Added or Updated

No present test changed what it checks. These four were written before the fix and failed:

- `tests/render.test.mjs`, "renderNativeReviewResult says first that a review failed, then why, then shows its text as raw": two cases, a
  plain text and a text with code blocks.
- `tests/runtime-review.test.mjs`:
  - "a review that fails after it sent a text says so first, in its report, its summary and its stored result"
  - "a review that fails without an error text names Copilot's exit code, and its JSON keeps stderr empty"
  - "a review whose Copilot cannot be stopped gives the stop error before its answer"

These two in `tests/render.test.mjs` passed before the fix too, and guard what must stay:

- "renderNativeReviewResult shows no raw block for a failed review without a text"
- "renderNativeReviewResult shows the text of a review that succeeded as it is, then its warning"

## Local Verification

All on Windows.

- Before the fix, only the new tests: exit code 1 for both files.
  - "says first that a review failed": "Expected values to be strictly equal". The report had "No issues found so far." in the place of
    "Copilot review failed.", and no `Raw final message:`. The test stopped at its first case. A separate call with the second case
    showed the text first too, and a fence of three backticks around an error text that has such a fence itself.
  - "fails after it sent a text": the check of the start of the report failed. The text came before `stderr:`.
  - "fails without an error text": "Expected values to be strictly equal". The report had only the title, the target and the text.
  - "cannot be stopped": the check of the start of the report failed. The answer came before the stop error.
  - The three tests in `tests/runtime-review.test.mjs` stopped at the report, so they did not get to the later checks, such as the summary.
- After the fix, `node --test tests/render.test.mjs tests/runtime-review.test.mjs tests/runtime-review-safety.test.mjs tests/git.test.mjs`
  → exit code 0: 178 tests, 175 passed, 0 failed, 3 skipped.
- `npm run build` → passed; `npm run check-version` → all versions are 1.0.68; `git diff --check` → no problems.
- The whole `npm test` and `claude plugin validate .` are not part of this step.

## Deviations from Assessment

- 2027-01-01, review round 1: `docs/operations.md` said that the summary of each job is the first line of its text. It now points to the
  section on a failed review. Only this doc changed.

## Follow-ups

- The summary of a failed `task` is still the first line of its answer. The assessment leaves this for its own ticket.
