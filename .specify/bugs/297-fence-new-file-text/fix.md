# Bug Fix: A new file with a code block breaks out of its own block in a review

- **Slug**: 297-fence-new-file-text
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The fence around the text of a new file is now one backtick longer than the longest run of backticks in that text, and
three at least. So a code block in the file no longer ends the block. Patch release 1.0.54.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/git.mjs` | modified | `formatUntrackedFile`, and the notice of the changes from upstream |
| `tests/git.test.mjs` | tests added | three tests, see below; the helper `newFileText` takes the fence as an optional argument |
| `tests/runtime-review-safety.test.mjs` | test added | one test, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.54 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.54 |

## Tests Added or Updated

No existing test changed.

In `tests/git.test.mjs`:

- "a new file with a code block stays inside its own block, and the next new file starts right after it, inline, in the
  short context and in untracked.md".
- "the fence of a new file is one backtick longer than the longest run in its text, and three at least, inline, in the
  short context and in untracked.md".
- "the inline limit counts the wide fence of a new file, and one byte less moves its text to untracked.md".

In `tests/runtime-review-safety.test.mjs`:

- "a review sends Copilot a new file with a code block inside one block, in the prompt and in untracked.md".

The tests were written first. On the old code all four failed.

## Local Verification

- `node --test tests/git.test.mjs` → 78 pass, 0 fail, 1 skipped
- `node --test tests/runtime-review-safety.test.mjs` → 31 pass, 0 fail, 1 skipped
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.54."
- `git diff --check` → exit 0
- The script of the assessment: before the fix, the fence had three backticks, the same as the code block in the file.
  After the fix it has four, and the line `### src/auth.js` is inside the block.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

None.

## Follow-ups

None.
