# Review rounds

## Plan review rounds

### Plan review round 1 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI approve

```text
Plan review round 1 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI approve

fixed: Codex: the block with the reason keeps a fence of three backticks, and a code block in the error text can break the block after it

fixed: Codex: the renderer does not know Copilot's exit code, and no test has a failed run with no error text

fixed: Codex: the notes do not say that the summary stays the stop error when Copilot cannot be stopped, and no test checks that report

fixed: Codex: the notes do not say that the case with no text has an error text

loop ended: no finding changed a requirement or a contract
```

## Code review rounds

### Code review round 1 (2027-01-01, head 6f61c83e): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding; code-review approve; docs check needs-attention, 1 finding

```text
Code review round 1 (2027-01-01, head 6f61c83e): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding; code-review approve; docs check needs-attention, 1 finding

rejected: Codex: a run that fails and whose Copilot cannot be stopped does not use the new report, and the job keeps its first summary: by design: a run of this case gives only the stop error, never the text as a review, and the job is failed; main does this on purpose since #120

rejected: Copilot CLI: a run that fails and whose Copilot cannot be stopped does not use the new report, and the job keeps its first summary: by design: a run of this case gives only the stop error, never the text as a review, and the job is failed; main does this on purpose since #120

fixed: docs check: docs/operations.md says that the summary of each job is the first line of its text

loop ended: no finding changed a requirement or a contract
```
