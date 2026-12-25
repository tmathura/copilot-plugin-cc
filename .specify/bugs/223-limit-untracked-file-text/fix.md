# Bug Fix: The text of new files has no size limit in a review

- **Slug**: 223-limit-untracked-file-text
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The text of new files now counts toward the 256 KB of a review, together with the diff. Above it, reading stops, the
prompt only names the new files, and Copilot reads their text from `untracked.md`. Patch release 1.0.37.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/git.mjs` | modified | `readUntrackedText` reads the new files within the bytes that the diff leaves. `collectReviewContext` uses it to choose the mode, and passes the text on. `writeUntrackedFile` writes `untracked.md` one file at a time |
| `tests/git.test.mjs` | tests added | seven tests, see below |
| `tests/runtime-review-safety.test.mjs` | tests added | two tests, see below |
| `README.md` | modified | the limit counts the text of new files, for the reviews and the review gate |
| `docs/architecture.md` | modified | the diagram labels |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.37 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.37 |

## Tests Added or Updated

No existing test changed. In `tests/git.test.mjs`:

- "collectReviewContext counts the diff and the text of new files together, in bytes, against the limit"
- "collectReviewContext reads no new file after the one that crosses the limit"
- "collectReviewContext stops reading new files when the few bytes that the diff leaves are used"
- "collectReviewContext reads no new file when the diff alone is at or over the limit"
- "collectReviewContext uses the patch folder for new files over the limit, whatever the mode options say"
- "writeReviewPatches writes the text of each new file to untracked.md in order, with its line count"
- "writeReviewPatches throws when untracked.md exists already, and keeps its content"

In `tests/runtime-review-safety.test.mjs`:

- "a review of many small new files names them in the prompt and gives Copilot their text in untracked.md"
- "a write of untracked.md that fails after its first file stops the review before Copilot starts"

The tests were written first. On the old code, the first five and the last two failed. The two `writeReviewPatches` tests
pass before and after the fix, because that behaviour does not change.

## Local Verification

- `node --test tests/git.test.mjs` → 58 pass, 0 fail, 1 skipped
- `node --test tests/runtime-review-safety.test.mjs` → 23 pass, 0 fail, 1 skipped
- `node --test tests/runtime-review.test.mjs` → 15 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.37."
- The reproduction with 300 new files of 2 KB → the mode is `self-collect`, and the context has less than 10 KB with no text
  of the files.
- The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- Review round 1 found that the prompt no longer said that a new file was skipped. The text now says that
  `untracked.md` has the reason, and tells Copilot not to open a new file by its own name, because it can be a
  link. The text of round 1 helped only after Copilot had read `untracked.md` up to the link. Round 2 changed it.

## Follow-ups

None.
