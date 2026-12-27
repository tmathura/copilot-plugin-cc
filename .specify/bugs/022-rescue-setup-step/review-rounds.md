# Review rounds

## Rounds from the squash commit

### * [#22] Address Codex and Copilot review rounds 1 and 2

```text
* [#22] Address Codex and Copilot review rounds 1 and 2

- Codex: approve (round 1).
- Copilot round 1 (medium): a failing task could print output on
  stdout and its reason on stderr. Rejected: the companion appends
  "The Copilot run failed: <reason>" to stdout (tested), and only
  pre-start errors go to stderr, with stdout empty.
- Copilot round 2 (medium): the Bash tool merges stdout and stderr on a
  failure, so "stdout, or stderr when stdout is empty" cannot be
  followed. Confirmed; the rule now says "return its output exactly
  as-is, with nothing added".
```

### * [#22] Address Codex and Copilot review round 3

```text
* [#22] Address Codex and Copilot review round 3

- Codex: approve.
- Copilot (medium): rescue.md promised a "not logged in" error for
  every run, but a background run starts and fails later. Confirmed;
  the rule now names a foreground run's failure and says a background
  failure shows in /copilot:status, and a test records the background
  case. The --resume-last path is rejected: it uses the same task start
  and the same output rule.
```

### * [#22] Address Codex and Copilot review round 4

```text
* [#22] Address Codex and Copilot review round 4

- Codex: approve; suggested checking the background failure.
- Copilot (medium): the background failure in /copilot:status was not
  tested. Confirmed; the test now waits for the job to fail, checks
  that status shows it failed and that /copilot:result gives the login
  steps. rescue.md now says the reason is in /copilot:result.
```
