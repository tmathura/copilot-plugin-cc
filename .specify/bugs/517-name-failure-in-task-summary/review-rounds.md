# Review rounds

## Plan review rounds

### Plan review round 1 (2027-01-01): Codex needs-attention, 3 findings; Copilot CLI needs-attention, 2 findings

```text
Plan review round 1 (2027-01-01): Codex needs-attention, 3 findings; Copilot CLI needs-attention, 2 findings

fixed: Codex: the plan for a task that succeeded drops the use of a warning on stderr as the summary

fixed: Codex: the assessment does not say that `status --json` shows the corrected summary

fixed: Codex: the reason for principle IV is wrong, because the first line of the reason now also goes to the job list

fixed: Copilot CLI: the reason for principle IV is wrong, because the saved and shown summary changes

rejected: Copilot CLI: the summary of a failed task must start with `Review failed:` and not with `Task failed:`: wrong: the issue takes the form of that text, and asks for a summary that says that the task failed

loop ended: no finding changed a requirement or a contract
```

## Code review rounds
