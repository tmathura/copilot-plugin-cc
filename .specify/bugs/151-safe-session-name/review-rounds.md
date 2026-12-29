# Review rounds

## Rounds from the squash commit

### * [#151] Address review round 1

```text
* [#151] Address review round 1

Codex: approve, no findings.

Copilot: approve, no findings.

code-review:
- The assessment's reproduction and symptom do not show the bug for a
  one-string prompt (#111 drops its quotes first): recorded as a
  deviation in fix.md.
- The copilot.mjs header said the name drops the characters; it gets a
  space in their place: fixed, also in fix.md.
- The CHANGELOG said control character for ASCII ones only: fixed.
- The fake CLI's header comment had a long line and a misplaced
  sentence: rewrapped.
- The refusal-loop assertions did not name the input: labelled.

rejected: code-review: move the filter into buildCopilotArgs so every future --name caller is covered: the only name comes from buildTaskThreadName, the filter must run before shorten folds the spaces, and a future caller is outside the issue

rejected: code-review: the fake CLI refuses the name only after reading stdin, so the early-exit path is untested: the fake's reject-flags mode already exits before it reads the prompt, and the real CLI run in test.md gave a clean error
```

### * [#151] Address review round 2

```text
* [#151] Address review round 2

Codex: approve, no findings.

Copilot: approve, no findings.

code-review:
- fix.md said a one-string prompt never reached the name with its
  quotes; an apostrophe or a backslash keeps them through the split:
  the deviations are corrected, test.md's residual risk too.
- No test ran a one-string prompt whose quotes survive the split:
  added (Don't add "x" here).
- test.md's Tested field held free text: a plain date again, the rerun
  is in the Summary.
- The CHANGELOG and README said a space takes each character's place,
  but shorten folds the spaces: they now say the name leaves them out.

rejected: code-review: the copilot.mjs header comment describes what the code does and repeats the function comment: the header lists each difference from upstream, which Principle I asks for
```

### * [#151] Address review round 3

```text
* [#151] Address review round 3

Codex: approve, no findings.

Copilot: approve, no findings.

code-review:
- The README and CHANGELOG said the name leaves out each refused
  character, but each becomes a space (and runs of spaces fold): both
  now say so.
- fix.md counted three tests that fail on the old code; the one-string
  test makes four: fixed, and that test was run on main's copilot.mjs,
  where it fails.
```
