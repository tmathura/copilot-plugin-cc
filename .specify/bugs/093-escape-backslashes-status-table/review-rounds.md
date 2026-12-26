# Review rounds

## Rounds from the squash commit

### * [#93] Address review round 1

```text
* [#93] Address review round 1

Codex: approve. Copilot: approve.

Fixed (code-review):
- Doubling every backslash showed a backslash in a code span twice
  (CommonMark reads no escapes there), and changed every Windows path
  in the raw status text: only the backslashes just before a pipe are
  doubled now. The acceptance example gives the same text. The test
  has a code-span path and a trailing backslash that stay as written.
- README and CHANGELOG said the old code ends the cell; on GitHub it
  keeps the cell and loses the backslash: both now say it depends on
  the viewer.

rejected: code-review: a lone CR is not replaced, so the row can still
break: same on main, and the issue asks to keep the newline handling;
summaries come through shorten, which collapses white space.

rejected: code-review: the CHANGELOG does not say that every backslash
is now doubled in the raw output: moot after the narrower fix.

rejected: code-review: HTML in a cell passes through: same on main, and
the issue does not ask for it.

rejected: code-review: tableCells pairs a backslash with any next
character, not only ASCII punctuation, and no GFM split is tested: the
pairing only matters before a backslash or a pipe, both punctuation;
every pipe from a value gets a backslash, so a GFM split cannot break
a cell.
```

### * [#93] Address review round 2

```text
* [#93] Address review round 2

Copilot: approve.

Fixed (code-review):
- README and CHANGELOG said a value with \| shows "as written"; on
  GitHub a \| in a code span shows one extra backslash: the words "as
  written" are gone.
- The comment said other backslashes always show as written, and it
  described what the code does: it now gives only the reason.
- No test had a \| in a code span: the test adds one, so the escape
  there is pinned.
- The replace callback was not needed: the string "$1$1\\|" does the
  same.

rejected: Codex: a \| inside a code span gains one backslash on GitHub,
which showed it right before: GitHub needs \\| there, a viewer that
counts backslashes needs \\\| to keep the cell, so no text is right in
both; the issue sets \\\| for \|, and on main the cell broke in
counting viewers.

rejected: code-review: assessment.md still describes the first fix:
REFERENCE.md "Bug triage" allows hand edits to assessment.md only
before the first fix; the change is under Deviations in fix.md.
```

### * [#93] Address review round 3

```text
* [#93] Address review round 3

Codex: approve. Copilot: approve. code-review: no findings. Nothing
fixed.

rejected: code-review (round 2): a backslash before punctuation in
plain cell text, such as C:\_tmp, is lost: the same on main, and
outside the issue.

rejected: code-review: the comment says why other backslashes are not
doubled, not why the ones before a pipe are: wording only, from round
3 on (its fix changes no fact, rule or step).
```
