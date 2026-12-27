# Review rounds

## Rounds from the squash commit

### * [#18] Address Codex and Copilot review round 1

```text
* [#18] Address Codex and Copilot review round 1

- Codex: approve. Its suggested test for a prefix that fits both a
  finished and a running job is added.
- Copilot (low): the unknown-reference message changed from "No
  finished job found". Rejected: that line could never run, because
  matchJobReference threw "No job found" first; the visible text is
  unchanged.
```

### * [#18] Address PR review round 1

```text
* [#18] Address PR review round 1

- Copilot (README): a queued job says "still queued", not "still
  running". Confirmed and fixed.
- Copilot (CHANGELOG): the same. Confirmed and fixed.
```
