# Review rounds

## Rounds from the squash commit

### * [#149] Address review round 1

```text
* [#149] Address review round 1

Codex: approve, no findings.

code-review:
- The link test missed a bare name in Changed Files: it now checks the
  names anywhere in the output.
- A test name promised a Git Status line that Windows does not show:
  renamed.
- The CHANGELOG said the output matches macOS and Linux: it now says a
  junction has no Git Status line on Windows.
- The mocked-folder test did not check linkFolders: added.
- The mocked-folder test's root differs from the assessment: recorded
  as a deviation in fix.md, with the folder-check change and the
  between-calls limit.
- The folder check built every parent path up front and searched a
  list: it builds the path step by step and stops at the first link,
  with a Set.
- Comments said what, not why: rewritten.
- The ?? [] fallback was dead code, and a header line was too long:
  removed and rewrapped.

rejected: copilot: a junction made between the ls-files and the status call reaches Git Status unfiltered: the window is between two git calls in one function, the text stays guarded by formatUntrackedFile, and the next review collapses the link; fix.md records it

rejected: code-review: pass the state to writeReviewPatches so getWorkingTreeState runs fewer times per review: it changes the call structure outside the issue; the folder checks are cached per call

rejected: code-review: unquoteGitPath and dropLinkedStatusLines are exported only for their tests: plan review asked for direct deterministic tests of them, and a file that appears between the two git calls cannot be reached through collectReviewContext
```

### * [#149] Address review round 2

```text
* [#149] Address review round 2

Copilot: approve, no material findings.

Codex: with color.status=always or color.ui=always, git put a colour
code before "??", so the link filter kept the lines behind a junction:
the Git Status call passes -c color.status=false, with a test (it
fails without the fix).

code-review:
- The same colour leak: fixed as above.
- fix.md named a renamed test and an older check: updated, with the
  colour test and a deviation entry.
- The link test lost its per-link check: both checks now run.
- The header comment kept a long line: rewrapped.
- A comment restated split/slice: it now says why.

rejected: code-review: turn colour off for every git call in SAFE_GIT_OPTIONS, as the diffs are coloured too: colour in the diffs and the patch split is item 3 of #61; this ticket needs only the Git Status call

rejected: code-review: go back to the one-line parts.map(...).find(isLinkFolder): review round 1 confirmed the step-by-step walk that stops at the first link and builds no prefix list up front
```

### * [#149] Address review round 3

```text
* [#149] Address review round 3

Codex: approve, no findings.

Copilot: approve, no findings.

code-review: the comment said a link to a nested repo is listed as
"nested/"; only a Windows junction is, git lists a folder symlink
elsewhere as one entry: the comment says so.
```
