# Bug Fix: The review context differs from git and the disk

- **Slug**: 061-show-review-context
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

A review now shows the text of a new file as it is on disk, and says when the file has no final new line. An empty
new file has no line between its two fences. The first line of the diff stat keeps its leading space. All git calls of
a review run with no colour. Patch release 1.0.45.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/git.mjs` | modified | `formatUntrackedFile`, the stat in `collectBranchContext`, `SAFE_GIT_OPTIONS`, and the notice at the top |
| `tests/git.test.mjs` | tests added, one changed | six tests, see below |
| `README.md` | modified | two differences from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.45 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.45 |

## Tests Added or Updated

All are in `tests/git.test.mjs`.

- "a review shows the exact text of new files, inline, in the short context and in untracked.md".
  Its cases include an empty file and a file that holds only one line feed.
- "a branch review keeps the leading space of the first diff stat line, inline and with patch files".
- "with color.ui=always, a review has no colour codes and one patch for each file", and the same for `color.diff`.
- "with color.ui=always, the inline limit counts the bytes of the plain diff", and the same for `color.diff`.
- Changed: "writeReviewPatches writes the text of each new file to untracked.md in order, with its line count". It now
  expects the marker after the file with no final new line, as the assessment says. It also expects no line between the
  fences of the empty file, see "Deviations from Assessment".

The tests were written first. On the old code all six new tests and the changed one failed. For the early
review, the first test got the new text of the empty file and the case with one line feed. It failed before that fix.

## Local Verification

The first four commands ran again on 2026-12-26, after the change of the early review.

- `node --test tests/git.test.mjs` → 75 pass, 0 fail, 1 skipped
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.45."
- `git diff --check` → exit 0
- A script of the reproduction, on the old and the new code, before the early review. Old: the new file shows only
  `x`, the stat line has no leading space, and each colour setting gives colour codes and one patch file for two
  changed files. New: the whole text, the leading space, no colour codes and two patch files.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- 2026-12-26, early review: an empty new file and a new file that holds only one line feed had the same text in the
  review, with one empty line between the fences. Now an empty file has no line there. A file with only one line feed
  keeps its one empty line. The assessment names the empty file only as a test case and does not say how to show it.
- 2026-12-26, early review: the assessment allows one change in a present test, the new marker. The same test has an
  empty file and expected an empty line between its fences. That second line of the test is now changed too.

## Follow-ups

None.
