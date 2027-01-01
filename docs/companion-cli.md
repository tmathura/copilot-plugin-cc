# Companion CLI

`plugins/copilot/scripts/copilot-companion.mjs` does the work of the `/copilot:*` commands. This page gives
its subcommands, its flags and its `--json` output, for a person who calls it from a script or changes it.
The [README](../README.md#usage) says how to use the commands in Claude Code.

```bash
node plugins/copilot/scripts/copilot-companion.mjs <subcommand> [flags]
```

Outside Claude Code, it keeps its jobs and the review gate setting in `~/.copilot-companion`, so it does not see
the jobs of your Claude sessions, and a gate that you turn on there does not run. To use the same state, set
`COPILOT_COMPANION_PLUGIN_DATA` to the plugin's data folder ([Folders](configuration.md#folders)).

The exit code is 0 for a success and 1 for an error. A run that is stopped from outside can end with 130 (SIGINT),
143 (SIGTERM), another code or only a signal, with no JSON and often no error text. So take each end but exit
code 0 as a failure. Such an end does not prove that the task has ended: it can still run, or can have changed
files. So a script must not start a `--write` task again by itself. [A job stays queued or running](operations.md#a-job-stays-queued-or-running)
says what to do first.

An error text goes to stderr, and then there is no JSON, except where this page says so. When Copilot ran and
reported a failure, `review`, `adversarial-review` and `task` still print their JSON, with exit code 1. An error
can also stop a run after its start, for example a cancel between the first and the second try of an adversarial
review. Then there is no JSON, so look at stdout before you parse it.

When there is nothing to review, `review` and `adversarial-review` stop with an error, such as
`Nothing to review: the working tree diff is empty.` The exit code is 1, the text is on stderr, and there is no JSON.
They start no Copilot and save no job. [Review target](architecture.md#review-target) says what counts as a change.

## Subcommands and flags

Every subcommand here takes `--json` and `--cwd <folder>` (`-C <folder>`). `COMMAND_FLAGS` in the script holds
the flags of each one.

A relative `--cwd` starts at the current folder, and `~` is not expanded. When the path does not exist or is not
a folder, the command stops with an error that names the full path. It starts no Copilot and saves nothing. Codex
does not check the folder, so a task can run in the repo around a missing one. For the jobs of a deleted
subfolder, give `status`, `result` and `cancel` the root of the repo. These three still accept a deleted folder
that has jobs of its own and lies in no other repo, such as a worktree next to the repo or a folder outside git.
They find the jobs of a deleted folder only by its real path: with no link in it and, on Windows, with the letter
case of the disk.

| Subcommand | Other flags | Text after the flags |
| --- | --- | --- |
| `setup` | `--enable-review-gate`, `--disable-review-gate` | none |
| `review` | `--base <ref>`, `--scope <auto\|working-tree\|branch>`, `--model <model>` (`-m`), `--wait`, `--background` | none |
| `adversarial-review` | the flags of `review` | focus text |
| `task` | `--write`, `--background`, `--resume-last` or `--resume`, `--fresh`, `--model <model>` (`-m`), `--effort <level>`, `--prompt-file <file>` | the prompt |
| `status` | `--all`; with a job id also `--wait`, `--timeout-ms <ms>`, `--poll-interval-ms <ms>` | a job id |
| `result` | none | a job id |
| `cancel` | none | a job id |

- For a review, the companion accepts `--wait` and `--background` and does nothing with them. Claude Code
  reads them, and runs the command in the background itself.
- `--args-stdin`, as the last argument, reads more arguments from stdin. The slash commands use it
  ([Command text](architecture.md#command-text)). `task` does not have it.
- Give a prompt or a focus text as one quoted argument after `--`, for example `task --json -- "<text>"`. Without
  the `--`, a flag in the text can count: at its start when the text is the only argument, and anywhere in it when
  it is several arguments. A `--write` in the text then lets the task change files.
- `help`, `--help` or no subcommand prints the usage text.

These parts are for the plugin itself. They can change without notice:

- `task --context-dir <folder>`: the review gate names its patch folder with it.
- `task-worker`: runs a queued background task.
- `task-resume-candidate --json`: gives the task that `/copilot:rescue` can continue: `available`,
  `sessionId` and `candidate` (`id`, `status`, `title`, `summary`, `threadId`, `write`, `completedAt`,
  `updatedAt`, or `null`).

## JSON output

### `setup`

| Field | Content |
| --- | --- |
| `ready` | `true` when `node` and `copilot` can be used and Copilot has a login or a provider of your own |
| `node`, `npm` | `available` and `detail` (the version, or why it cannot be used). Setup looks for `npm` only to offer the install of Copilot, so a missing `npm` does not change `ready` |
| `copilot` | `available`, `detail`, `version`, `missing` |
| `auth` | `available`, `loggedIn`, `detail`, `source`, `authMethod`, `verified`, `requiresGithubAuth`, `provider` |
| `sessionRuntime` | `mode`, `label`, `detail`, `endpoint` |
| `reviewGateEnabled` | whether the review gate is on for this workspace |
| `actionsTaken`, `nextSteps` | lists of texts |

The exit code is 0 also when Copilot is not ready, so a script must look at `ready`.

### `review`

| Field | Content |
| --- | --- |
| `review` | the name of the review, `Review` |
| `target` | `mode` (`working-tree` or `branch`), `label`, `explicit`; for a branch also `baseRef` |
| `threadId`, `sourceThreadId` | the Copilot session, the same id in both |
| `copilot` | `status` (0 for a success), `stdout` (the review), `stderr`, `reasoning` (a list) |

### `adversarial-review`

`target`, `threadId` and `copilot` as above, `review` with the name `Adversarial Review`, and:

| Field | Content |
| --- | --- |
| `context` | `repoRoot`, `branch`, `summary` |
| `result` | the answer as [review-output.schema.json](../plugins/copilot/schemas/review-output.schema.json) gives it, or `null` when the review has no verdict: the run failed, there is no answer, or the answer does not fit the schema |
| `rawOutput` | Copilot's answer as text |
| `parseError` | why there is no `result`, or `null` |
| `reasoningSummary` | a list of texts |
| `secondTry` | `true` when Copilot gave no answer and the review asked once more. Otherwise the field is not there |

`copilot.status` is only about the Copilot run. It can be 0 when the review has no verdict; the exit code is then
1. So a script must look at the exit code or at `parseError`.

### `task`

In the foreground: `status` (0 for a success), `threadId`, `rawOutput` (the answer), `failureMessage` (or
`null`), `touchedFiles` and `reasoningSummary`.

With `--background`, it returns at once: `jobId`, `status` (`queued`), `title`, `summary` and `logFile`.

### `status`

With no job id: `workspaceRoot`, `config` (`stopReviewGate`), `sessionRuntime`, `running` (the `queued` and
`running` jobs), `latestFinished` (a job or `null`), `recent` (the other finished jobs) and `needsReview`
(whether the review gate is on; it says nothing about your changes).

When `COPILOT_COMPANION_SESSION_ID` is set, these lists hold only the jobs of that session, also with `--all`. So
an empty list does not mean that no job runs in the workspace. Without `--all`, `recent` comes from the 8 newest
jobs.

With a job id: `workspaceRoot` and `job`. With `--wait` also `waitTimedOut` and `timeoutMs`.
The exit code is 0 also when the wait ends and the job still runs. `waitTimedOut` is then `true`, so look at it
and at `job.status`.

Each job has the [fields of a job](operations.md#fields-of-a-job), and these:

- `progressPreview`: the last lines of its log, for a `queued`, `running` or `failed` job. For any other job, the
  list is empty.
- `elapsed`: the time since its start, or from its start to its end.
- `duration`: the time from its start to its end, or `null` while it is active.

### `result`

`job` is the entry of the job in `state.json`. `storedJob` is its job file, or `null` when there is none.
`storedJob.result` holds the JSON output of the run: the one of `review`, `adversarial-review` or `task`,
above. `storedJob.rendered` is the text that the run itself printed. `/copilot:result` prints that text for an
adversarial review and for a failed job, and Copilot's own answer for every other one. A job that was cancelled, or
that stopped with an error, before it had a result has neither field: `errorMessage` gives the reason. A cancelled
job can have both, when the review gate stopped it after it had saved a failed run. The exit code is 0 also for a
job that failed.

A job can also be `completed` with no saved result, when its job file could not be written. `storedJob` is then
`null` or has no `result`, and `job.errorMessage` says so. The answer can still be in the log (`job.logFile`). So
look for `storedJob.result` before you use it, and do not run a `--write` task again only because it is missing.

When the job file is there but cannot be read, for example because its text is damaged, there is no JSON and the
exit code is 1; stderr has the reason. `status <job id> --json` still gives the status and `logFile` of the job, and
`errorMessage` when the job has one.

### `cancel`

`jobId`, `status`, `title`, `turnInterruptAttempted` and `turnInterrupted`. The last two are always `false`
([Cancel](operations.md#cancel)).
