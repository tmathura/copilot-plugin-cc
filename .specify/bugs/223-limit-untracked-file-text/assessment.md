# Bug Assessment: The text of new files has no size limit in a review

- **Slug**: 223-limit-untracked-file-text
- **Created**: 2026-12-25
- **Source**: pasted text (issue #223)
- **Verdict**: valid
- **Severity**: medium. A folder with many small new files makes a prompt that is far too big, or fills the memory. Nothing
  is damaged.

## Report (summarized)

`collectReviewContext` compares only the diff of tracked files with the limit of 256 KB. The text of new (untracked) files is
not counted. Each new file up to 24 KB is read and put in the prompt, and the number of files has no limit.

## Symptom

A review of many small new files puts the text of all of them in the prompt. Expected: their text counts toward the 256 KB.
Above it, reading stops, the prompt only names the files, and Copilot reads their text from the patch folder.

## Reproduction

1. Make a repo with 300 new files of 2 KB, and no other change.
2. Call `collectReviewContext` for the working tree.
3. The mode is `inline-diff`, and the prompt has 615 KB with the text of all 300 files.

Reproduced on 2026-12-25.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/git.mjs:550` (`collectReviewContext`): the choice of the mode uses the size of the two diffs
  only.
- `collectWorkingTreeContext` in the same file: both modes read and join the text of all new files. So a review above the
  limit has the same fault.
- `writeReviewPatches` in the same file: it joins the text of all new files in memory before it writes `untracked.md`.

## Root Cause Hypothesis

The limit was made for the diff. The text of new files was added next to it with a limit for each file only. Confidence:
high, it was reproduced.

## Proposed Remediation

**Preferred**, all in `plugins/copilot/scripts/lib/git.mjs`:

1. A helper gets the number of bytes that the diff leaves of the 256 KB. This is 0 when the diff alone is at or over the limit.
   It reads the new files one after the other with `formatUntrackedFile`, and adds up the bytes of the formatted text, with
   the blank lines between the files. Before each file, it stops when no bytes are left, so it can stop before the first one.
   It also stops when a file goes over the number. When it stops, it drops the text and returns nothing. With no new files it
   returns an empty text, also when no bytes are left, so a diff of exactly the limit stays inline.
2. The review is inline only when the diff and the text of all new files fit. Otherwise it uses the patch folder. The two
   options that choose the mode, `maxInlineFiles` and `includeDiff`, work as before, with one exception: when the text was
   dropped, the review uses the patch folder also with `includeDiff: true`, because only then `untracked.md` is written. Only
   tests set these options.
3. The prompt has the text of the new files when the helper returned it. That can also be so in a review with the patch folder,
   when a caller sets a limit on the number of files. Otherwise the section "Untracked Files" says that the text is in the
   `untracked.md` patch file, and "Changed Files" names each new file, as now. The text is read once, and the same text goes
   into the prompt.
4. `writeReviewPatches` writes `untracked.md` one file at a time and counts the lines as it goes. The content, the line count,
   the file mode and the refusal to write over a file stay the same. The file is closed also after an error.
   Each part is written in full (`fs.writeFileSync` on the open file), because one `fs.writeSync` can write less.

Both review commands and the Stop gate use these functions, so all three get the limit. The field `diffBytes` is
still about the diff of tracked files only: its size, or a number above the limit when git was stopped there.

**Alternatives**:

- A limit on the number of files. It does not limit the bytes.
- Give the new files 256 KB of their own when the diff is not in the prompt. It keeps the text of a small new file next to a
  large diff in the prompt, as now. But the issue asks to count both together, and one rule for all cases is simpler. The
  text is still in `untracked.md`.
- Add up the file sizes before the first read. A file that is skipped as binary would count too, and the text could change
  between the two steps.

**Files likely to change**:

- `plugins/copilot/scripts/lib/git.mjs`
- `tests/git.test.mjs`, `tests/runtime-review-safety.test.mjs`
- `README.md` (the limits of a review, and "Differences from the Codex plugin"), `docs/architecture.md` (the diagram text)
- `plugins/copilot/CHANGELOG.md` and the version files (patch release 1.0.37)
- `fix.md`, `test.md` and the generated `review.html` in this folder

**Tests to add** (all new; the present tests stay as they are):

- In `tests/git.test.mjs`:
  - The diff and the new files together are exactly at the limit: inline. One byte less as the limit: patch files. The text has
    letters of more than one byte.
  - Many new files over the limit: the test records which files are read. No file after the one that crosses the limit is
    read, no text of them is in the context, and each name is.
  - A diff that leaves only a few bytes, with several new files: reading stops when these bytes are used.
  - A diff of exactly the limit, and one over it, each with one new file: the review uses the patch folder, names the file, and does
    not read it for the prompt.
  - `includeDiff: true` with new files over the limit: the review uses the patch folder.
  - A review that `maxInlineFiles: 0` forces to the patch folder, with new files over the limit: no text of them is in the
    context.
  - `untracked.md` of many files, also skipped ones, has the text of each file in order, and the line count of its entry is the
    number of lines in the file. A file `untracked.md` that exists already gives an error and keeps its content.
- In `tests/runtime-review-safety.test.mjs`: a review of many small new files, over 256 KB together, with no other change. The
  prompt names each file and has no text of them. Copilot can read `untracked.md`, and it has the text of each file.
  A second test lets the write of `untracked.md` fail after its first file: the review ends with that error, Copilot does not
  start, the file is closed, and the patch folder is gone.

**Checks**: the reproduction again, then `npm ci --include=dev`, all test files, `npm run build`, `npm run check-version` and
`claude plugin validate .`. `test.md` records them.

## Risks & Considerations

- A new file next to a diff over 256 KB was in the prompt until now. Copilot now reads it from `untracked.md`.
- A review that was inline with a diff and new files just over 256 KB together now uses the patch folder. That is what the
  issue asks for.
- `untracked.md` can be large. The prompt gives its line count, and tells Copilot to read each file to its last line.
- The names of the files have no limit. Git lists them in memory, and the issue asks to name each one.
- At most the 256 KB and one more file are in memory. A file that grows between its size check and its read is read whole, as
  now. The issue is about the number of files.
- The new files are read once more for the patch file, so a file can change in between. It is so now.

## Open Questions

None.

## Constitution Check

- **I. Upstream parity**: met. Upstream has the same fault. The file already differs from upstream in how it uses the limit, and
  the README section "Differences from the Codex plugin" gets the change.
- **II. Only reviewed code**: met. The code is written in this repo, with no new dependency.
- **III. Copilot CLI through documented interfaces only**: met. No call of the Copilot CLI changes.
- **IV. Safe by default**: met. The checks for links, folders outside the repo and `.git` run for each file as now, and the
  patch folder is removed after the run as now.
- **V. Cross-platform**: met. No platform-specific code. CI runs the tests on Windows and Linux.
- **VI. Tested, including failure paths**: met. The tests cover both sides of the limit.
