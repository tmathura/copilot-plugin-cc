# Review rounds

## Rounds from the squash commit

### * [#28] Address PR review round 1

```text
* [#28] Address PR review round 1

- Copilot: withReviewPatches still trimEnd()s the content, so the last
  file name of a large branch review loses a trailing no-break space.
  Confirmed; the fix is in copilot-companion.mjs, outside this ticket,
  so it is left for #40. The README names the exception with #40, and
  the CHANGELOG no longer claims every section keeps it.
- CodeRabbit pre-merge "Docstring Coverage": rejected; the repo asks
  for why-comments only (docs/conventions.md).
```
