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

## Code review rounds

### Code review round 1 (2027-01-01, head 765ce28f): Codex needs-attention, 1 findings; Copilot CLI needs-attention, 1 findings; code-review approve; docs check approve

```text
Code review round 1 (2027-01-01, head 765ce28f): Codex needs-attention, 1 findings; Copilot CLI needs-attention, 1 findings; code-review approve; docs check approve

rejected: Codex: the cleanup of the new test can stop another program that got the process id of a companion that had ended, and it does not check that each process is gone: rare case: the test looks if the process is alive right before each stop, as the other tests do with their leftovers, and on Linux no process was left after the run

rejected: Copilot CLI: the new test lets the hook take up to 20 seconds and does not check that it ends within a few seconds: by design: without the fix the hook never ends by itself in the test, and a shorter limit would fail on a slow computer with no fault in the code

loop ended: no finding changed a requirement or a contract
```

### PR review round 1 (2027-01-01, head 6d9dc496): Copilot (GitHub) changes recommended, 2 findings (review 6585960547); CodeRabbit not available, review limit reached (no review id)

```text
PR review round 1 (2027-01-01, head 6d9dc496): Copilot (GitHub) changes recommended, 2 findings (review 6585960547); CodeRabbit not available, review limit reached (no review id)

fixed: Copilot (GitHub): on Windows the new test passed also when the companion outlived the hook, although the operations guide says that it ends with the hook

fixed: Copilot (GitHub): when the gate's Copilot did not start in time and the hook hung in its start, the cleanup of the new test waited with no end
```

### PR review round 2 (2027-01-01, head 943695c1): Codex needs-attention, 1 findings; Copilot CLI approve

```text
PR review round 2 (2027-01-01, head 943695c1): Codex needs-attention, 1 findings; Copilot CLI approve

rejected: Codex: when the hook hangs before its companion has saved its job, the cleanup of the new test finds no process id, and the companion can outlive the failed test: rare case: it needs a hook that hangs in the short time between the start of the companion and its first save, in a test that has failed already, and no product code depends on it

loop ended: no finding changed a requirement or a contract
```

### PR review round 3 (2027-01-01, head 2f873bb5): code-review approve; docs check approve

```text
PR review round 3 (2027-01-01, head 2f873bb5): code-review approve; docs check approve
```

### PR review round 4 (2027-01-01, head 336d9f35): Copilot (GitHub) no open issues, 1 findings (review 6586092306); CodeRabbit comments, 2 findings (review 6586100267)

```text
PR review round 4 (2027-01-01, head 336d9f35): Copilot (GitHub) no open issues, 1 findings (review 6586092306); CodeRabbit comments, 2 findings (review 6586100267)

fixed: Copilot (GitHub): a check is needed if the documented retry guidance matches the hook when the job state is not available

fixed: CodeRabbit: the operations guide says that the answer always names the cancel command, but it does not when the job state cannot be read or no job has been saved yet

fixed: CodeRabbit: the assessment says that the job of a companion that goes on is always cancelled and keeps its process id, also when no job was saved
```

### PR review round 5 (2027-01-01, head bc348535): Codex needs-attention, 1 findings; Copilot CLI approve

```text
PR review round 5 (2027-01-01, head bc348535): Codex needs-attention, 1 findings; Copilot CLI approve

fixed: Codex: the answer names no cancel command either when the saved job can be read but not updated, and the operations guide does not name that case
```

### PR review round 6 (2027-01-01, head 934199d0): Codex needs-attention, 1 findings; Copilot CLI approve

```text
PR review round 6 (2027-01-01, head 934199d0): Codex needs-attention, 1 findings; Copilot CLI approve

rejected: Codex: the guide still promises the cancel command on a path where the answer can omit it, and a failed job can keep its status and still get the command: wrong: the guide speaks of a companion that goes on, on Linux and macOS. The path without the command (orphans in lib/process.mjs) is only on Windows and only for a companion that has ended. The named test covers a companion that ended by itself, and the hook releases nothing there

loop ended: no finding changed a requirement or a contract
```

### PR review round 7 (2027-01-01, head ea696a2f): code-review approve; docs check approve

```text
PR review round 7 (2027-01-01, head ea696a2f): code-review approve; docs check approve
```

### PR review round 8 (2027-01-01, head 3c407102): Copilot (GitHub) no open issues, 1 findings (review 6586295644); CodeRabbit: not available for 3c407102 (review limit reached)

```text
PR review round 8 (2027-01-01, head 3c407102): Copilot (GitHub) no open issues, 1 findings (review 6586295644); CodeRabbit: not available for 3c407102 (review limit reached)

repeat: Copilot (GitHub): the cleanup of the new test depends on timing and can leave a process running after a failed test: same reason as round 2: rare case: it needs a hook that hangs in the short time between the start of the companion and its first save, in a test that has failed already
```

### PR review round 9 (2027-01-02, head a0e00fd8): unknown needs-attention, 1 findings

```text
PR review round 9 (2027-01-02, head a0e00fd8): unknown needs-attention, 1 findings

fixed: unknown: on Windows the cleanup of the new test ends processes by their number and can stop another program (rejected in code review round 1 as a rare case, now with new evidence, found while looking for the cause of two failed Windows CI jobs, which is still not known. Windows gave the same number to two processes 15 to 24 times in a run of four test files)
```

### PR review round 10 (2027-01-02, head 901aa19f): Codex needs-attention, 1 findings; Copilot CLI approve

```text
PR review round 10 (2027-01-02, head 901aa19f): Codex needs-attention, 1 findings; Copilot CLI approve

rejected: Codex: on Windows Node can start a child without putting it in its job object, so a process of the new test can survive when the cleanup ends nothing there: rare case: it needs a system that runs the tests in a job with UI limits. On Windows no process was left, also after the forced kill of a hook that hangs. A fake process that stays does less harm than a kill of a wrong process

loop ended: no finding changed a requirement or a contract
```

### PR review round 11 (2027-01-02, head decf65bc): code-review approve; docs check approve

```text
PR review round 11 (2027-01-02, head decf65bc): code-review approve; docs check approve
```
