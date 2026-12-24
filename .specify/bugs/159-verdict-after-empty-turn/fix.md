# Bug Fix: an adversarial review ends with no verdict after an empty last turn

- **Slug**: 159-verdict-after-empty-turn
- **Fixed**: 2026-12-24
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

When Copilot ends a successful adversarial review with an empty last turn, the command now asks once
more in the same session. The output says that a second try was made.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/copilot-companion.mjs` | modified | `runWithSecondTry`, used by `executeReviewRun` inside `withReviewPatches`; `secondTry` in the payload |
| `plugins/copilot/scripts/lib/render.mjs` | modified | One line about the second try in the three outputs of `renderReviewResult` |
| `tests/fake-copilot-fixture.mjs` | modified | The behaviours `empty-last-turn` and `empty-then-cancelled`, the variable `FAKE_COPILOT_RESUME_BEHAVIOR`, and reasoning in `fail` |
| `tests/runtime-review-safety.test.mjs`, `tests/render.test.mjs` | added tests | See below |
| `README.md`, `docs/architecture.md` | modified | The second try |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.30 |

## Tests Added or Updated

- `tests/runtime-review-safety.test.mjs`:
  - Empty, then a valid verdict: two runs, the same session, the same read-only arguments, model and
    patch files, the note, `secondTry` in the JSON, and the reasoning of both runs in order. The valid
    verdict in an earlier message of the first run does not count.
  - Empty twice, empty then a failed run, and empty then JSON of the wrong shape: exit 1, two runs, the
    right error, the note and the reasoning.
  - A failed run, a cut-off run, a stopped run, an answer that is not JSON, and a good answer: one run
    and no note.
  - A job marked cancelled between the two runs: one run, an error that names the second try, the job
    stays cancelled, and no patch folder is left.
  - A second Copilot that cannot be stopped: the failed job keeps its pid, and a cancel stops it.
- `tests/render.test.mjs`: the note is in each of the three outputs, and only after a second try.

These checks used a copy of the repo in a temp folder:

- With the old `copilot-companion.mjs` and `render.mjs`, five of the six new tests failed. The sixth,
  "gets no second try", passes on the old code, because that code never asks again.
- With a second try after every first run, the sixth test failed.
- With a new error object in place of the same one, the test of the Copilot that cannot be stopped failed.

## Local Verification

- `npm run build` → exit 0. `npm run check-version` → exit 0, 1.0.30.
- `node --test` on `runtime-review-safety`, `render`, `runtime-review`, `runtime-jobs`, `copilot`,
  `runtime-task`, `runtime-setup` and `runtime-hooks` → exit 0 for each (Windows 11). One test in
  `runtime-review-safety` and two in `runtime-setup` were skipped.
- The full suite did not run in this step.

## Deviations from Assessment

- `tests/render.test.mjs` is not in the assessment's file list. The output for an unexpected review
  shape cannot be reached through the command, because the schema check fails first. So a render test
  checks the note there.
- The fake's `fail` behaviour now sends reasoning. The test of the reasoning after a failed second run
  needs it.
- 2026-12-24: a last message with only white space also counts as empty (review round 1).

## Follow-ups

- The 20 real reviews that the assessment asks for run apart from this step. Their counts are in the pull request.
