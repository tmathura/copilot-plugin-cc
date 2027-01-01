# Review rounds

## Plan review rounds

### Plan review round 1 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI approve

```text
Plan review round 1 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI approve

fixed: Codex: the hook may not import the transport helper lib/prompt-mode.mjs, because Principle III lets only the adapter do that

fixed: Codex: on Windows no check shows that the companion is alive when the hook ends, and the Constitution Check does not name this difference

rejected: Codex: a companion that has not read its prompt keeps the hook alive on Windows, also after the pipes are closed: rare case: the companion reads its prompt right at its start; with a signal 0, 50 and 150 ms after the start, the hook ended 6 to 94 ms after its answer

rejected: Codex: the test lets the hook take up to 20 seconds, which is more than a few seconds: by design: without the fix the hook never ends by itself in the test, and a shorter limit would fail on a slow computer with no fault in the code
```

### Plan review round 2 (2027-01-01): Codex needs-attention, 2 findings; Copilot CLI approve

```text
Plan review round 2 (2027-01-01): Codex needs-attention, 2 findings; Copilot CLI approve

fixed: Codex: the plan does not change the row of README.md that lists how the gate differs from Codex

fixed: Codex: the Constitution Check does not say that macOS is not checked, because its CI job is paused

loop ended: no finding changed a requirement or a contract
```
