# Bug Assessment: The review context differs from git and the disk

- **Slug**: 061-show-review-context
- **Created**: 2026-12-25
- **Source**: pasted text (issue #61)
- **Verdict**: valid
- **Severity**: medium. Copilot cannot see some defects of a new file, and a colour setting of the user breaks the split of large diffs.

## Report (summarized)

1. The text of an untracked file loses all white space at its end.
2. The first line of the diff stat of a branch loses its leading space.
3. With `color.ui=always` or `color.diff=always`, the diff and the patch files hold colour codes, and a large diff is not split.

## Reproduction

In a throwaway repo, on 2026-12-25 on Windows, on the code of version 1.0.39:

1. A new file with the text `x  \n\n\n` shows only `x`.
2. The first stat line is `a.js | 2 +-`, with no leading space.
3. With each of the two settings, the context of a branch review and of a working-tree review holds colour codes.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/git.mjs` `formatUntrackedFile`: `trimEnd()`.
- the same file, `collectBranchContext`: `trim()` on the stat.
- the same file, `SAFE_GIT_OPTIONS`: no option on colour.

## Root Cause Hypothesis

As above. Confidence: high.

## Proposed Remediation

**Preferred**:

1. `formatUntrackedFile` removes one final `\n` at most. The closing fence then starts on its own line and the text above it is the text
   on disk, also with `\r\n`. When a file that is not empty has no final new line, the line `\ No newline at end of file` follows the
   closing fence, as git shows it for tracked files.
2. `collectBranchContext` gives the stat to `formatSection` as it is. That function removes only new lines at the end.
3. `SAFE_GIT_OPTIONS` gets `-c color.ui=false -c color.diff=false`. All git calls of a review use it: the measure, the inline diff, the
   patch files, the log and the status. `color.diff` is needed too, because a user's `color.diff=always` wins over `color.ui=false`.

**Alternatives**: `--no-color` on each `diff`. The log and the status then keep their colours, and a new call can miss it.

**Files likely to change**: `plugins/copilot/scripts/lib/git.mjs`, `tests/git.test.mjs`, `README.md` ("Differences from the Codex
plugin"), `plugins/copilot/CHANGELOG.md` and the version files (1.0.45, patch).

**Tests to add** in `tests/git.test.mjs`:

- New files with white space at the end, with empty lines at the end, with `\r\n`, with no final new line, and an empty file: the exact
  text inline, in the short context that still holds the text of new files, and in `untracked.md`.
- The first line of the diff stat keeps its space, inline and with patch files.
- With `color.ui=always`, and with `color.diff=always`: no colour code in the context of a branch and of the working tree. A large diff of
  two files gives one patch for each file, for a branch, for staged and for unstaged changes.
- With each of the two settings and a limit that is exactly the size of the plain diff, the diff stays inline. With one byte less, it does
  not. So the measure counts no colour codes.

The present test that expects the exact text of `untracked.md` for a file with no final new line gets the new marker, because the issue
asks for that. No other present test changes.

## Risks & Considerations

- The size check in the two review commands runs its own git calls before the review. They only print numbers and names to Claude, and
  stay as they are.
- The context can be a few bytes longer. The size limits count the real text.

## Constitution Check

- I. Upstream parity: met. The README names the difference.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. The review stays read-only.
- V. Cross-platform: met. The new line rule holds for `\n` and `\r\n`.
- VI. Tested: met.

## Open Questions

None.
