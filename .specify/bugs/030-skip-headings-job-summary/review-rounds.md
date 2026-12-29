# Review rounds

## Rounds from the squash commit

### * [#30] Address Codex and Copilot review round 1

```text
* [#30] Address Codex and Copilot review round 1

- Codex (medium) and Copilot (low): bold text with "_" inside, such as
  **review_findings**, was not matched, so the label stayed the
  summary. Confirmed; the bold text now excludes only its own
  delimiter. Tests added for "_" and "*" inside, a "?" sentence, and a
  line with two bold parts.
```

### * [#30] Address Codex and Copilot review round 2

```text
* [#30] Address Codex and Copilot review round 2

- Codex (medium): "~~~" code fences were not skipped. Confirmed and
  fixed, with tests for a fence before text and fences only.
- Copilot (low): bold-italic labels such as ***Findings*** were not
  skipped. Confirmed and fixed, with a CRLF test case.
```

### * [#30] Address PR review round 1

```text
* [#30] Address PR review round 1

- Copilot: spaced rules such as "* * *" or "-  -  -" were not skipped.
  Confirmed and fixed, with a test.
```
