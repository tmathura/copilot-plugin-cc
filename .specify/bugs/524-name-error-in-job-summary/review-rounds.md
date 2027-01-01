# Review rounds

## Plan review rounds

### Plan review round 1 (2027-01-01): Codex needs-attention, 2 findings; Copilot CLI approve

```text
Plan review round 1 (2027-01-01): Codex needs-attention, 2 findings; Copilot CLI approve

fixed: Codex: the plan says that the printed output stays, but `result` prints the saved summary, and no listed test guards what the failing command prints and its exit code

fixed: Codex: the root cause gives history in place of what the code shows

loop ended: no finding changed a requirement or a contract
```

## Code review rounds

### Code review round 1 (2027-01-01, head 621668b3): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding; code-review approve; docs check approve

```text
Code review round 1 (2027-01-01, head 621668b3): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding; code-review approve; docs check approve

rejected: Codex: when the job file cannot be written during a cancel that works, it keeps the stop error as its summary: rare case: the disk must refuse the write just then; status, result and cancel show the summary of the job list, which is right, and main leaves the old pid and error in the job file in the same case

rejected: Copilot CLI: a run that succeeded and whose Copilot cannot be stopped has the stop error only in the job list, and the request in the job file: out of scope: main does this for each run that returns a result, and the issue is about runs that end with an error; the commands show the summary of the job list

loop ended: no finding changed a requirement or a contract
```
