# Review rounds

## Rounds from the squash commit

### * [#108] Address review round 1

```text
* [#108] Address review round 1

Codex: approve. Copilot and code-review: findings below.

Fixed:
- Copilot, code-review: one changed file above about 40 KB is still one
  patch, and the list gave no hint that a read was cut. Each entry now
  shows its size, and the guidance asks Copilot to read each file to its
  end, in line ranges where needed (research section 3).
- code-review: startsPatch made two strings per diff line; it now
  compares the header bytes in place.
- code-review: the new test helpers copied gitBytes and the git helper;
  gitBytes and DIFF_ARGS now live in tests/runtime-helpers.mjs.

rejected: code-review: readFileSync of the whole diff (memory, 2 GB): rejected in plan review round 3 with the same evidence; a read above 2 GB throws before Copilot starts and the folder is removed, and Copilot could not read such a patch before either (research section 2).

rejected: code-review: git stderr warnings (LF will be replaced by CRLF) count toward the byte limit: not a regression; such a diff goes to the patch folder, as every diff of 3 or more files does on main, and the measure is unchanged. Listed to watch.

rejected: code-review, Copilot: group small patches into parts of about 40 KB, or split one file's patch: rejected in plan review round 4; the issue asks for one patch per changed file.

rejected: code-review: color.diff=always puts colour codes in the headers, so the split finds none: main's behaviour; the inline diff and the patches on main hold the colour codes too. A real problem, so it gets its own ticket.

rejected: code-review: non-UTF-8 bytes are replaced in the inline prompt: the prompt is text, and Copilot's view tool decodes a patch file as text too.

rejected: code-review: untracked text is not counted toward the 256 KB limit: rejected in plan review round 1; the untracked text is in the prompt in both modes on main.

rejected: code-review: the file limit is dead code with an extra git diff --name-only: main runs the same call, and the maxInlineFiles option stays for upstream parity (research section 1).
```

### * [#108] Address review round 2

```text
* [#108] Address review round 2

Codex: approve. Copilot: approve. code-review: findings below.

Fixed:
- code-review: the view tool reads by line number, so a size in bytes
  did not say where a file ends. The list now gives each file's line
  count, and the guidance asks Copilot to read each file to its last
  line (research section 3).
- code-review: research section 3 pointed at an edge case that covered
  only one file above 256 KB; the edge case now covers any patch above
  about 40 KB.
- code-review: the guidance said each listed file holds a diff, but
  untracked.md does not; it now says each patch file does.
- code-review: T004b named splitPatch; the change is in startsPatch.
- code-review: the gate test now checks the new guidance line.
- code-review: git, gitBytes, DIFF_ARGS and countLines moved to
  tests/helpers.mjs, so the git unit tests do not load the fake Copilot
  fixture; patchListEntry in tests/runtime-helpers.mjs replaces the
  copies of the list line in the tests.
- code-review: the edited README line is wrapped again.

rejected: code-review: one patch line above about 40 KB (a minified file) cannot be read past the view cut: not a regression; on main the same line sits in branch.patch, and how view handles one very long line is not shown. Listed to watch.
```

### * [#108] Address review round 3

```text
* [#108] Address review round 3

Codex: approve. Copilot: approve. code-review: findings below.

Fixed:
- code-review: data-model.md still said the guidance names patch files
  only; it now covers untracked.md too, as the code does.
- code-review: the countLines comment in tests/helpers.mjs claimed the
  count matches the view tool, which nothing shows; the claim is gone.
- code-review: tests/runtime-helpers.mjs re-exported git; the tests now
  import it from tests/helpers.mjs.

rejected: code-review: countLines counts only LF, and view may also break a line at a lone CR: git's diff lines end at LF, and nothing shows that view breaks at a lone CR.
```

### * [#108] Address review round 4

```text
* [#108] Address review round 4

Codex: approve. Copilot: approve. code-review: one finding.

Fixed:
- code-review: the data-model.md guidance row read as if a branch
  review also lists untracked.md; it now says untracked.md is for the
  working tree only, as git.mjs and the contract say.
```

### * [#108] Address review round 5

```text
* [#108] Address review round 5

Codex: approve. Copilot: approve. code-review: one finding.

Fixed:
- code-review: spec.md Key Entities said the patch folder always holds
  untracked.md; a branch review writes none. It now says untracked.md
  is for the working tree and the gate, as data-model.md does. No other
  file in the spec folder names untracked.md for a branch review.
```

### * [#108] Split conflicted files into their own patches

```text
* [#108] Split conflicted files into their own patches

PR review round 1.

Fixed:
- Copilot (PR thread): an unresolved merge gives "diff --cc" headers,
  and the split did not know them, so conflicted files shared a patch.
  The split now also starts a patch at "diff --cc " and at git's
  "* Unmerged path " note, in the staged and the unstaged diff. A test
  covers a merge with both-changed files and an edited file that the
  other side deleted (a note patch, then a diff patch).
- code-review: the guidance said each patch holds a diff; it now also
  names git's one-line note on a merge conflict (code, contract, data
  model, FR-002).
- code-review: the conflict rule is stated once, in research section 2,
  in general terms; the spec edge case links to it. The comment in
  git.mjs, SC-002, the data model rows, the rationale, the plan row VI,
  the quickstart and tasks T004e follow it.
- code-review: the merge test passes --no-ff, so a global merge.ff=only
  cannot stop it, and checks git ls-files -u, not git's translated
  "CONFLICT" text.

Codex and Copilot on the fix (working tree): approve, approve.

Rejected:
- code-review: a file that our side deleted shows only git's note, with
  no diff of the user's edit: main's behaviour; git prints the same
  inline.
- code-review: git prints the name in the note unquoted, so a name with
  a new line can add a split with a wrong label: the joined bytes stay
  exact; accepted in research section 2.
```
