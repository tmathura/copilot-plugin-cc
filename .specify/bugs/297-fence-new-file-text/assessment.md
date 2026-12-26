# Bug Assessment: A new file with a code block breaks out of its own block in a review

- **Slug**: 297-fence-new-file-text
- **Created**: 2026-12-25
- **Source**: pasted text (issue #297)
- **Verdict**: valid
- **Severity**: medium. Copilot can report a finding on the wrong file, or read the text of a file as an instruction.

## Report (summarized)

A review shows the text of each new file between two lines of three backticks. The text is not checked for such a line, so a
code block in the file closes the outer block. The rest of the file then looks like text of the review, or like another new file.

## Symptom

A new `guide.md` has a code block, then the line `### src/auth.js`. In the prompt, the first inner line of backticks ends the block of
`guide.md`. The line `### src/auth.js` then looks like the start of another new file. Expected: the whole text stays inside one block.

## Reproduction

1. In a throwaway repo, make a new file `guide.md` with the lines "```js", "x", "```", "### src/auth.js".
2. Call `collectReviewContext` for the working tree.
3. The outer block opens and closes with three backticks, the same as the inner one.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/git.mjs` `formatUntrackedFile`: a fixed fence of three backticks. The inline prompt and `untracked.md`
  both get their text from this function. So does the short context below the size limit.

## Root Cause Hypothesis

The fence does not depend on the text. Confidence: high, by reading the code.

## Proposed Remediation

**Preferred**: `formatUntrackedFile` finds the longest run of backticks in the text. The fence, above and below the text, is one
backtick longer than that run, and three at least. The run is counted in the text as it is printed. A file whose longest run
is one or two backticks keeps the fence of three. The rest of the output does not change, also not the notes for skipped files and the note on a missing final new line.

**Alternatives**:

- Count only the runs at the start of a line. It is more code, and a fence that is longer than needed does no harm.
- `~~~` as the fence. A file can hold that too.

**Files likely to change**: `plugins/copilot/scripts/lib/git.mjs`, `tests/git.test.mjs`, `README.md` ("Differences from the Codex
plugin"), `plugins/copilot/CHANGELOG.md` and the version files (1.0.54, patch).

**Tests to add** in `tests/git.test.mjs`:

- A new `guide.md` with a code block and the line `### src/auth.js` after it: the block has a fence of four, the whole text is between
  two equal fences, and the next new file starts right after it. A second new file with no backticks keeps the fence of three. In all
  outputs of the helper `untrackedOutputs`: inline, the short context and `untracked.md`.
- The length of the fence: a run of five inside a line gives six; runs of three and four in one file give five; two backticks, and a
  line of `~~~`, give three; a file of only backticks, and a run in the last line with spaces after it and no final new line, keep
  their exact text, and the note on the missing new line follows the closing fence.
- A file with a wide fence that fits the size limit exactly stays inline. With one byte less, it goes to `untracked.md`.

And in `tests/runtime-review-safety.test.mjs`: the prompt that a review sends to Copilot has the whole block of such a file, and above the
size limit `untracked.md` has it.

No present test changes. The present tests on new files guard the text of files with no backticks.

## Risks & Considerations

- The name of a file is still not checked. On macOS and Linux a name can hold a new line, and then it can start a line of its own. The
  issue is about the text of the files, so this stays as it is.
- Tracked files are shown as a git diff, where each line has its own first sign. The issue does not cover them.
- The fence is a help for the model, not a hard wall: a file can still hold text that asks for something.

## Constitution Check

- I. Upstream parity: met. The Codex plugin has the fixed fence, so the README names the difference.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. The review stays read-only.
- V. Cross-platform: met. The rule does not depend on the system.
- VI. Tested: met.

## Open Questions

None.
