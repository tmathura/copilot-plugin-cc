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

### Code review round 1 (2027-01-01, head e76d0542): code-review approve; docs check needs-attention, 2 findings; Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding

```text
Code review round 1 (2027-01-01, head e76d0542): code-review approve; docs check needs-attention, 2 findings; Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding

fixed: docs check: the file header of `copilot-companion.mjs` does not name the summary of a failed task

fixed: docs check: `docs/operations.md` does not say what the summary is when only the stop of Copilot failed

rejected: Codex: when a failed run ends with a thrown error, the summary stays the text of the request: out of scope: `main` does the same for tasks and reviews in code that they share, the issue names only the summary in `executeTaskRun`, and the text of the request does not read like a success; it gets its own ticket

rejected: Copilot CLI: when a failed run ends with a thrown error, the summary stays the text of the request: out of scope: `main` does the same for tasks and reviews in code that they share, the issue names only the summary in `executeTaskRun`, and the text of the request does not read like a success; it gets its own ticket

loop ended: no finding changed a requirement or a contract
```
