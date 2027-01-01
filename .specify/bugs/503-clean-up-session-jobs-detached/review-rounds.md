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

## Code review rounds

### Code review round 1 (2027-01-01, head 63130ab3): Codex needs-attention, 3 findings; Copilot CLI needs-attention, 1 finding; code-review needs-attention, 2 findings; docs check approve

```text
Code review round 1 (2027-01-01, head 63130ab3): Codex needs-attention, 3 findings; Copilot CLI needs-attention, 1 finding; code-review needs-attention, 2 findings; docs check approve

fixed: code-review: the cleanup looks in the wrong workspace when the folder of the session is deleted right after Claude exits, so a job keeps running

fixed: code-review: on macOS and Linux, a Copilot that ignores SIGTERM can go on for 10 seconds after the end of the session, where it was 2 seconds before

fixed: Codex: the 1.5 second check also measures the setup of the test

rejected: Codex: the 1.5 second check also measures the start of Node and the load of the computer: by design: the issue asks for a test that the hook returns within 1.5 seconds, and Claude Code counts the start of Node too; that the hook does not wait is also proven with a held cleanup (part of the finding above)

rejected: Copilot CLI: the checks of 1.5 and 12 seconds can fail on a slow computer: by design: the issue asks for the 1.5 seconds, a held cleanup proves the order without a clock, and the 12 seconds leave 2 seconds after the last stop, more than main had

rejected: Codex: a relative preload in NODE_OPTIONS makes the cleanup fail, because it starts in another folder: rare case: such a preload already breaks each hook and command of the plugin as soon as Claude works in a subfolder

rejected: Codex: the end of the resume test can kill a process that got the pid of an ended one: rare case: it uses the shared test helper that other tests on main use in the same way, a moment after the exit
```

### Code review round 2 (2027-01-01, head 33cf9068): Codex needs-attention, 3 findings; Copilot CLI needs-attention, 3 findings; code-review needs-attention, 2 findings; docs check needs-attention, 1 finding

```text
Code review round 2 (2027-01-01, head 33cf9068): Codex needs-attention, 3 findings; Copilot CLI needs-attention, 3 findings; code-review needs-attention, 2 findings; docs check needs-attention, 1 finding

fixed: code-review: on Windows, a job that works in a deleted linked worktree keeps the empty folder there, so the cleanup takes the outer repository and the job runs on

fixed: Codex: when only the link to the folder of the session is removed or changed, the cleanup looks in the wrong workspace

fixed: Codex: the test with three jobs leaves processes running when it fails early

fixed: docs check: the diagram of the hooks does not name the repository folder that the hook now passes to the cleanup

rejected: code-review: with GIT_DIR and GIT_WORK_TREE set, the cleanup can miss the jobs when a nested repository is deleted at once: rare case: it needs both variables, a repository inside another one and a delete within a second; the docs already say that the cleanup can miss jobs with GIT_DIR

rejected: Codex: the lookup of the folder before the start of the cleanup can use up the 1.5 seconds on a slow network drive: rare case: it is a few reads in a folder where Claude Code itself works; the hook on main started git there, which reads more, and a later lookup is the fault that round 1 fixed

rejected: Copilot CLI: the lookup of the folder before the start of the cleanup can use up the 1.5 seconds on a slow network drive: rare case: the same reason as for the finding of Codex in this round

repeat: Copilot CLI: a relative preload in NODE_OPTIONS makes the cleanup fail: same reason as round 1: rare case: such a preload already breaks each hook and command of the plugin as soon as Claude works in a subfolder

repeat: Copilot CLI: the checks of 1.5 and 12 seconds can fail on a slow computer: same reason as round 1: by design: the issue asks for the 1.5 seconds, and a held cleanup proves the order without a clock
```

### Code review round 3 (2027-01-01, head 91c03ea4): Codex needs-attention, 3 findings; Copilot CLI needs-attention, 2 findings; code-review approve; docs check approve

```text
Code review round 3 (2027-01-01, head 91c03ea4): Codex needs-attention, 3 findings; Copilot CLI needs-attention, 2 findings; code-review approve; docs check approve

repeat: Codex: the lookup of the folder before the start of the cleanup can use up the 1.5 seconds on a slow network drive: same reason as round 2: rare case: it is a few reads in a folder where Claude Code itself works, and the hook on main started git there

rejected: Codex: the cleanup takes the wrong workspace when the folder of the session is moved and a link takes its old path before the cleanup runs: rare case: it needs a move and a new link at the same path within about a second of the end

rejected: Codex: the helper that starts a process for a test waits with no limit when that process ends before its first line: rare case: the process is Node with one line of code; when it cannot start, the test fails anyway

repeat: Copilot CLI: the lookup of the folder before the start of the cleanup can use up the 1.5 seconds on a slow network drive: same reason as round 2: rare case: it is a few reads in a folder where Claude Code itself works, and the hook on main started git there

repeat: Copilot CLI: the checks of 1.5 and 12 seconds can fail on a slow computer: same reason as round 1: by design: the issue asks for the 1.5 seconds, and a held cleanup proves the order without a clock

loop ended: no finding changed a requirement or a contract
```
