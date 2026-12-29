# Review rounds

## Rounds from the squash commit

### * [#45] Address Codex and Copilot review round 1

```text
* [#45] Address Codex and Copilot review round 1

- Codex (medium): `review --json` put raw stderr in copilot.stderr, so
  the setup hint was missing there. Confirmed; it now uses the same
  describeRunFailure text as the rendered output. Test added.
- Copilot (low): the protocol-error branch gets no hint (rejected: a
  missing login exits without a protocol error), and the payload's
  failureMessage had no test (added; the empty-stderr fallback mirrors
  the adversarial review's existing one).
```
