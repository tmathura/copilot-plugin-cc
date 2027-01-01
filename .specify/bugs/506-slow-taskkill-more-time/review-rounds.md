# Review rounds

## Plan review rounds

### Plan review round 1 (2027-01-01): Codex needs-attention, 2 findings; Copilot CLI needs-attention, 3 findings

```text
Plan review round 1 (2027-01-01): Codex needs-attention, 2 findings; Copilot CLI needs-attention, 3 findings

fixed: Codex: with each wait at its full time, the review gate can pass the 900 seconds of its hook

fixed: Copilot CLI: the assessment accepts a cleanup of 68.5 seconds after a review of 840 seconds, which breaks the limit of the issue

fixed: Codex: the sums of cancel and setup leave out the file tries, and do not say which waits have no limit

fixed: Copilot CLI: the sum leaves out the node and npm checks of setup, which have no limit

rejected: Codex: the sum of 68.5 seconds leaves out the 8 seconds of the job file tries (part of the finding above): wrong: 50 + 8 + 10 + 0.5 is 68.5

rejected: Copilot CLI: setup adds the version check and the login check, although the login check does not run after a version check that was stopped: wrong: a version check that ends just before its limit and works is followed by the login check; the text now says so
```

### Plan review round 2 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI approve

```text
Plan review round 2 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI approve

fixed: Codex: the sum of setup leaves out the wait of up to 7 seconds for the last output after a stop

fixed: Codex: the Constitution Check does not say that the review of the gate ends earlier on macOS and Linux too

rejected: Codex: a preparation of the gate that takes longer than its whole review limit uses up the time for the stops: rare case: it needs over 13 minutes of git work before the review starts, and main has the same order

rejected: Codex: the message still says 14 minutes, although the review ends after 13 minutes and 40 seconds: wording only: the number is rounded, and the docs get the exact time

loop ended: no finding changed a requirement or a contract
```

## Code review rounds

### Code review round 1 (2027-01-01, head d0f255a3): code-review needs-attention, 1 finding; docs check approve; Codex needs-attention, 1 finding; Copilot CLI approve

```text
Code review round 1 (2027-01-01, head d0f255a3): code-review needs-attention, 1 finding; docs check approve; Codex needs-attention, 1 finding; Copilot CLI approve

rejected: code-review: with each wait at its full time, setup can pass the 120 seconds that a command gets in Claude Code: rare case: the plan names it and accepts it; it needs a version check, a login check and a stop that each use their whole limit, and the issue sets a limit for the gate only

rejected: Codex: when neither the stop nor the cancel can end the companion, the gate's hook keeps its process and pipes open and stays alive until Claude Code ends it: out of scope: `main` does the same, and the change does not touch it; it gets a ticket of its own

loop ended: no finding changed a requirement or a contract
```

### PR review round 1 (2027-01-01, head c594c2e4): Copilot (GitHub) no open issues (review 6582790833); CodeRabbit commented, 1 finding (review 6582793506)

```text
PR review round 1 (2027-01-01, head c594c2e4): Copilot (GitHub) no open issues (review 6582790833); CodeRabbit commented, 1 finding (review 6582793506)

fixed: CodeRabbit: the changelog said that each slow stop now gets 12 seconds, but the clean-up at the end of a session keeps its own limit
```

### PR review round 2 (2027-01-01, head bc218d76): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding

```text
PR review round 2 (2027-01-01, head bc218d76): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding

fixed: Codex: the changelog gave the 12 seconds as the limit of the whole stop, but they are the limit of `taskkill` alone; test.md did not say that the caller gives no deadline

fixed: Copilot CLI: test.md did not say that the 12 seconds are for a caller with no deadline, and that the clean-up at the end of a session keeps its shorter limit

loop ended: no finding changed a requirement or a contract
```

### PR review round 3 (2027-01-01, head 6ad4ce9b): code-review approve; docs check approve

```text
PR review round 3 (2027-01-01, head 6ad4ce9b): code-review approve; docs check approve
```
