# Bug Fix: The text of all new files is in one file that Copilot cannot read in one step

- **Slug**: 298-split-new-file-text
- **Fixed**: 2026-12-26
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

Above 256 KB, the text of the new files now goes to parts of at most 20 KB: `untracked.md`, `untracked-002.md` and so
on. The text of one new file is never divided. The prompt lists each part with its line count. Patch release 1.0.55.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/git.mjs` | modified | `writeUntrackedParts` replaces `writeUntrackedFile`; the new constant `MAX_UNTRACKED_PART_BYTES`; the prompt text, the guidance on the patch folder and the notice at the top |
| `tests/git.test.mjs` | tests added | five tests, see below |
| `tests/runtime-review-safety.test.mjs` | tests changed | the two tests that the assessment names |
| `tests/runtime-review.test.mjs` | test changed | one test that the fix made out of date, see "Deviations from Assessment" |
| `README.md` | modified | the parts, and the refusal of Copilot CLI 1.0.129 |
| `docs/architecture.md` | modified | the parts in the diagram of a review |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.55 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.55 |

## Tests Added or Updated

New in `tests/git.test.mjs`:

- "writeReviewPatches writes the text of many new files in parts of 20 KB at most and divides no new file".
- "a part holds exactly 20 KB with the blank line after its last new file, and one byte more starts a new part".
- "a new file with more than 20 KB of text has a part of its own, and no part is empty".
- "new files with less text than one part give only untracked.md".
- "writeReviewPatches throws when the second part exists already, and keeps its content".

Changed in `tests/runtime-review-safety.test.mjs`, with new names:

- "a review of many small new files names them in the prompt and gives Copilot their text in parts".
- "a failed write of the second part of the new files' text stops the review before Copilot starts".

Changed in `tests/runtime-review.test.mjs`, with a new name:

- "review from a subfolder gives Copilot a new file elsewhere in the repo, in the prompt or whole in one of the untracked
  parts".

The first seven tests were written before the fix. On the old code six of them failed. The one on less
text than one part passes before and after the fix, because nothing changes there.

## Local Verification

- `node --test tests/git.test.mjs` → 83 pass, 0 fail, 1 skipped
- `node --test tests/runtime-review-safety.test.mjs` → 31 pass, 0 fail, 1 skipped
- `node --test tests/runtime-review.test.mjs` → 16 pass, 0 fail. Before the change of its test: 15 pass, 1 fail.
- `node --test tests/runtime-hooks.test.mjs` → 32 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.55."
- `git diff --check` → exit 0
- A script with the 300 new files of 2 KB of the assessment. Before the fix: one file of 621,898 bytes. After it: 34 files,
  the largest of 18,657 bytes, with the same number of bytes together and all 300 new files.
- All checks ran on Windows. The results of the full test run and of `claude plugin validate .` are in test.md.

## Deviations from Assessment

- The assessment says that the text of the prompt on skipped files and on links stays. That text names only `untracked.md`,
  so its words now name the other parts too. The rules in it are the same.
- 2026-12-26: The assessment does not name `tests/runtime-review.test.mjs`. The full test run found one test there that the
  fix made out of date. It looked for the text of `lib/new.js` in `untracked.md` only, and that text is now in a later
  part. The test now looks for the whole text in any of the parts, and checks that the prompt lists that part. No other test
  had the same problem. The code of the fix did not change.

## Follow-ups

None.
