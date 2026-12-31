# Review rounds

## Plan review rounds

### Plan review round 1 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI needs-attention, 2 findings

```text
Plan review round 1 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI needs-attention, 2 findings

fixed: Codex: the plan does not say that the hook lets go of the started process with unref

fixed: Codex: the limit between old and new jobs must be the same rule as in assertSessionOpen, and the cancelled jobs need the real time of the cancel

rejected: Codex: the claim of a worker compares with createdAt: wrong: the cleanup cancels the old jobs in the same locked update that saves the close, so a worker finds them cancelled (part of the finding above)

fixed: Codex: the tests must hold the real cleanup process until the hook has exited, compare the saved close with the time of the hook, and cover a failed stop through the program

rejected: Codex: no test covers a last save that fails after the stops: out of scope: this ticket does not change that save; it leaves a cancelled record with its pids and marks, the same as a failed stop, which is tested (part of the finding above)

fixed: Codex: the Constitution Check says too much on reused pids, and the plan names no test with spaces and shell characters

fixed: Copilot CLI: a cleanup that starts and then fails is not named under Principle VI, and the plan names no test for it

fixed: Copilot CLI: a test must compare the saved close with the time that the hook noted
```

### Plan review round 2 (2027-01-01): Codex needs-attention, 3 findings; Copilot CLI approve

```text
Plan review round 2 (2027-01-01): Codex needs-attention, 3 findings; Copilot CLI approve

rejected: Codex: a job of the ended session whose own stop failed just before the cleanup gets no new stop: by design: main leaves such a job alone too and keeps its record and pids for a cancel, as the issue asks; its companion already tried to stop Copilot for 5 seconds

rejected: Codex: the longer wait on Linux and macOS makes it more likely that the final SIGKILL hits a reused pid: wrong: the wait looks at the pid every 50 ms and ends when it is gone, so only a reuse between two looks matters, and that gap does not grow with the limit

fixed: Codex: no test proves that a real companion saves its start time

loop ended: no finding changed a requirement or a contract
```
