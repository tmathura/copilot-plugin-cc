# Bug Assessment: The text of all new files is in one file that Copilot cannot read in one step

- **Slug**: 298-split-new-file-text
- **Created**: 2026-12-25
- **Source**: pasted text (issue #298)
- **Verdict**: valid
- **Severity**: medium. A review can approve new files that Copilot did not read.

## Report (summarized)

Above 256 KB, a review writes one patch file for each changed file, because Copilot's `view` tool cuts a read at about 40 KB. The text
of all new (untracked) files goes to one file, `untracked.md`. Since #223, the prompt above the limit has only the names of the new files.
So Copilot must read all of `untracked.md` in many steps.

## Symptom

300 new files of 2 KB give one `untracked.md` of about 615 KB, which needs about 16 reads. When Copilot stops after the first one, it has
seen about 20 of the 300 files. Expected: each file of the patch folder can be read in one step.

## Reproduction

1. In a throwaway repo, make 300 new files of 2 KB.
2. Call `collectReviewContext`, then `writeReviewPatches` with an empty folder.
3. The folder holds one file, `untracked.md`, of about 615 KB.

That Copilot really stops early was not seen in a run.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/git.mjs` `writeUntrackedFile`: writes the text of every new file to one file.
- `collectWorkingTreeContext` in the same file: its text names only `untracked.md`.

## Root Cause Hypothesis

#108 kept one file because the prompt had the same text. #223 ended that. Confidence: high, by reading the code.

## Proposed Remediation

**Preferred**:

1. The function that writes `untracked.md` collects the text of the new files, one after the other, and writes a part when it is full. A part
   holds 20 KB at most (a named constant), counted in the bytes that are written. The two line feeds between two new files belong to
   the end of the text before them, and count there. The text of one new file is never divided. When one text alone is larger than 20 KB
   (a new file is shown up to 24 KB), it gets a part of its own. No part is empty, but for the one file of a review with
   no new files, as now.
2. The limit is 20 KB because Copilot CLI 1.0.129 refuses to open a larger file with no line range (see the check below).
3. The first part keeps the name `untracked.md`. The next ones are `untracked-002.md`, `untracked-003.md` and so on, with more digits from 1000 on.
   With little text, the folder looks as it does now.
4. The parts, joined in order, are byte for byte the `untracked.md` of now.
5. Each part is written whole, with the flags of now (`wx`, owner only), as the patches are. So at most one part is in memory, and no open file
   is left after an error. Its line count comes from the bytes of the part.
6. Each part is an entry, and the prompt lists it with its line count. All have the label `untracked files`, as now.
7. The sentence of the prompt that names `untracked.md` says that the text is there and in the `untracked-NNN.md` files after it. What it says on
   skipped files and on links stays, and holds for all parts. The guidance on the patch folder says what these files hold. The notice at the top of `git.mjs`
   names the parts.

**Alternatives**:

- One file for each new file: 300 small files need 300 reads.
- The name `untracked-001.md` for the first part (Codex, Copilot): it changes many present tests and texts, and gives Copilot nothing.

**Files likely to change**: `plugins/copilot/scripts/lib/git.mjs`, `tests/git.test.mjs`, `tests/runtime-review-safety.test.mjs`, `README.md`,
`docs/architecture.md`, `plugins/copilot/CHANGELOG.md` and the version files (1.0.55, patch).

**Tests to add**:

- `tests/git.test.mjs`: many small new files, also skipped ones and one with letters of more than one byte. There is more than one part, no part
  is larger than 20 KB, no new file is divided, the line counts are right, and the joined parts are the text that one file had.
- The limit: a part of exactly 20 KB with a new file after it, and the same with one byte more. A first text that alone is larger than 20 KB
  is in `untracked.md`, and there is no empty part.
- New files with less text than one part give only `untracked.md`. A second part that exists already gives an error and keeps its content.
- `tests/runtime-review-safety.test.mjs`: a review of many small new files. The prompt lists each part with its line count, names the parts, and
  still tells Copilot not to open a new file by its own name. When the write of the second part fails, the review ends with that
  error, Copilot does not start, and the folder is removed.

**Present tests that change**, because the parts need it: "a review of many small new files names them in the prompt and gives Copilot
their text in untracked.md" expects one file. "a write of untracked.md that fails after its first file stops the review before Copilot
starts" counts the writes to one open file; it then fails the second part.

**A check with the real Copilot CLI** (done on 2026-12-25, on Windows, with Copilot CLI 1.0.129): Copilot opened files of several sizes once
each, with no line range. It got the last line of the files of 12, 16, 19 and 20 KB. It got no text at all from the files of 21, 24, 28, 30, 31
and 32 KB: "File too large to read at once". With a line range it read the file of 31 KB in two steps. The first plan had a limit of 32 KB, so the
limit went down to 20 KB, and `README.md` names this refusal next to the cut at about 40 KB.

## Risks & Considerations

- A review of very many new files gives a longer list of files in the prompt: one line for each 20 KB.
- A new file with more than 20 KB of text still needs two reads, with a line range. The prompt already asks for ranges where they are needed.
- A later Copilot CLI can have another limit. Then a part needs more than one read, as before this fix.
- Copilot can still leave out a part. The prompt tells it to read every listed file.
- The patch of one large tracked file is still one file, as #108 decided.

## Constitution Check

- I. Upstream parity: met. The Codex plugin has no patch folder. The README text on the folder changes.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: met. Copilot reads the parts with its `view` tool, as it does the patches.
- IV. Safe by default: met. The parts are only for the owner of the computer account, and are removed with the folder.
- V. Cross-platform: met. The rule works on bytes.
- VI. Tested: met.

## Open Questions

None.
