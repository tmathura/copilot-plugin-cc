# Review rounds

## Plan review rounds

### Plan review round 1 (2027-01-01): Codex needs-attention, 3 findings; Copilot CLI approve

```text
Plan review round 1 (2027-01-01): Codex needs-attention, 3 findings; Copilot CLI approve

fixed: Codex: `/copilot:rescue` has no rule for a helper that ends with an error

fixed: Codex: the described effect on `task --resume-last` is wrong, because a task already fails when it saves its job

fixed: Codex: principle VI does not say which proof is still to come, and does not name the present tests of the gate

loop ended: no finding changed a requirement or a contract
```

## Code review rounds

### Code review round 1 (2027-01-01, head 3288c8e7): code-review needs-attention, 1 finding; docs check approve; Codex needs-attention, 1 finding; Copilot CLI needs-attention, 2 findings

```text
Code review round 1 (2027-01-01, head 3288c8e7): code-review needs-attention, 1 finding; docs check approve; Codex needs-attention, 1 finding; Copilot CLI needs-attention, 2 findings

fixed: code-review: the message tells the user to delete the state file also when the file is good and only could not be opened

rejected: Codex: the gate blocks Claude when the state file becomes unreadable after its own read and before its review starts: by design: the gate is then known to be on, and a review that cannot start must block. `main` does this on purpose, as the comment before `runStopReview` says

rejected: Copilot CLI: the gate blocks Claude when the state file becomes unreadable after its own read and before its review starts: by design: the gate is then known to be on, and a review that cannot start must block. `main` does this on purpose, as the comment before `runStopReview` says

rejected: Copilot CLI: a file that is good JSON but whose `jobs` field is no list still gives an empty list: rare case: the plugin always writes a list and replaces the whole file at once, so only an edit by hand makes such a file. The issue is about a file that cannot be read

loop ended: no finding changed a requirement or a contract
```
