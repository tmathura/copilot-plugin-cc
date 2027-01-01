# Operations

How to look after the plugin's jobs: their states, their files, their limits, cancel, clean-up, resume, and what
to do when something goes wrong. The
folders are listed in [configuration.md](configuration.md#folders).

## Job states

Each review and each task is a job. `/copilot:status` shows the jobs of the current Claude session.

```mermaid
stateDiagram-v2
  [*] --> queued: rescue --background
  [*] --> running: foreground review or task
  queued --> running: the worker starts the job
  running --> completed: Copilot reports success
  running --> failed: Copilot fails, stops early, starts a tool that the run does not allow, or cannot be stopped after its answer
  queued --> failed: the worker cannot start
  queued --> cancelled: /copilot:cancel or the Claude session ends
  running --> cancelled: /copilot:cancel, the Claude session ends, or the review gate's time limit
  failed --> cancelled: the review gate's stop, when the job failed while the gate stopped it
```

- A background task is written as `queued` before its worker starts. The worker then marks it
  `running`.
- A job that is cancelled, or whose Claude session has ended, never starts again.
- When Copilot has reported its result but still runs 5 seconds later, the plugin stops it. When it has
  reported success and cannot be stopped, the job is `failed` and keeps the answer.
  `/copilot:result` shows the answer and the error. `/copilot:status` names the process.
  Run `/copilot:cancel <job id>` to stop it. The answer stays.
- When a Claude session ends, the plugin stops that session's jobs and removes them
  ([End of a Claude session](#end-of-a-claude-session)).
- When Copilot is gone but another process still holds its output open, the plugin waits about 6 seconds
  for that output, and as long as a stop that is already at work needs. Then it ends the job. The other
  process can still run, and `/copilot:cancel` cannot stop it, because the job has ended.
- The review gate runs as a task job titled "Copilot Stop Gate Review". When its time
  limit ends or the hook is stopped, the gate marks it `cancelled` ([Review gate](#review-gate)), also when
  the job failed while the gate was stopping it. `/copilot:rescue --resume`
  never continues it.
- When the companion of the review gate ends and its job is `failed` or `cancelled` but still names a
  Copilot, the gate stops that Copilot. The job keeps its state and its error. When the review run
  failed, the block reason says that the process of the review no longer runs. When this stop fails
  too, the job keeps the process, so you can cancel it again.
- A task that fails after Copilot has answered, for example when a read-only task starts a write tool, shows
  the answer and then why the run failed, also in `/copilot:result`. Codex shows only the answer, which
  reads like a success.

## Status and result

- A job's summary in `/copilot:status` skips heading lines, bold labels, rules and code fences, such as
  `## Review`, `**Findings**` or `---`, and takes the first line that says something. A bold sentence is kept
  without its `**`. Copilot's `/review` changes its format from run to run and often starts with such a
  line. Codex's review starts with a plain sentence, so Codex takes the first line.
  The summary of a task that failed is `Task failed:` and the first line of the reason. A task or a review that
  ended with an error, for example because the Copilot CLI is too old, has the same form, and a review starts
  with `Review failed:`. When Copilot could not be stopped, the summary is that error alone. Codex shows the
  first line of the answer, which can read like a success, or the request.
  A `/copilot:review` that failed is different too: see [The answer](architecture.md#the-answer).
- The active jobs table in `/copilot:status` doubles the backslashes just before a `|` in a cell, then
  escapes the `|`, so a value that holds `\|` stays in its own cell. Codex escapes only the `|`, so `\|`
  ends the cell or loses its backslash, depending on the Markdown viewer.
- When the log of a job cannot be read, `/copilot:status` shows that job with no progress lines. In Codex,
  the read error ends the command, so it shows no job at all.
- `/copilot:status <job id> --wait --timeout-ms 0` looks once and does not wait. Codex takes 0 as no value
  and waits up to 4 minutes.
- `/copilot:cancel <job id>` with the full id of a finished job says that the job has finished. Codex can
  pick a different, running job whose id starts with the same text.
- `/copilot:result <job id>` matches the id against every job, as `/copilot:cancel` does, so the full id of
  a queued or running job says that the job is still queued or running. Codex matches only finished jobs, so
  it can show the result of a different job whose id starts with the same text, or say that no job was
  found. A short prefix that fits both a finished and a running job is ambiguous here.
- A run that fails because Copilot is not logged in adds "Run `/copilot:setup`" to Copilot's own error, in a
  task, a review, `/copilot:result` and the review gate. Setup knows more than Copilot's login steps, for
  example a token for a system with no credential store. The review gate's message gives a failed run's
  reason from the task's JSON output. The task's JSON output has a `failureMessage` field for this.

## Logs and state

Each workspace has one folder in the state folder, whatever name you open the workspace by. A version
before 1.0.40 could make a second one for a folder outside git that was opened by a link or a short
Windows name. The plugin then uses the one with the real name, also when it is empty. The other one stays
on disk, but its jobs are not listed and its review gate setting does not count. In the folder of a
workspace:

- `state.json` lists the jobs. Its `leftFiles` holds the ids of removed jobs that may still have a file
  here. Each change of the state tries to delete these files again, except when a Claude session ends.
- `jobs/<job id>.json` is the full record of a job, with its result.
- `jobs/<job id>.log` is the progress log of a job.
- `state.json.lock` is held for each change of the state. A process that is killed while it frees
  the lock of an ended process can leave `state.json.lock.reclaim` or
  `state.json.lock.reclaim.<id>`. These small files are not a stuck lock: the plugin goes past them.

The lock is a hard link, so the state folder must be on a volume that allows hard links. An exFAT disk
or a shared folder of a virtual machine may not. On Windows, the plugin then says `No hard link could
be made in the state folder`. Move the plugin data folder of Claude Code, or your home folder when
Claude Code gives none, to a volume that allows hard links. That corrects the hooks and the commands,
because the session start hook passes its folder to the commands. [Folders](configuration.md#folders)
says which folder is used.

`/copilot:status` shows the queued and running jobs of the session, its last finished job, and the other
finished ones among its 8 newest jobs. `--all` lists them all. `/copilot:status <job id>` also
shows up to 4 of the last progress lines of the log, for a queued, running or failed job.
`/copilot:result <job id>` shows the stored result. The plugin keeps all queued and running jobs and the 50 newest finished jobs. It
deletes the files of older jobs. It also keeps a cancelled or failed job whose processes could not
all be stopped, until a cancel stops them.

A review of a large change writes its diff to `jobs/<job id>.patches` and removes that folder after the
run. A cancel also removes it, when all the job's processes have stopped. If the review is killed in
another way, the folder stays until you cancel the job or the plugin removes the job. The folder holds
the whole diff. On Windows, the removal can fail when another program has a file there open. The review
still gives its result, and the job log names the folder that stays. A cancel still succeeds, but does
not name the folder. The plugin deletes the folder when it removes the job. When that fails too, a
later change of the state tries again. It does not try again when a version before 1.0.59 removed the
job, or when such a version changed the state after the failed delete. You can then delete the folder by
hand.
The folder of a review gate is `jobs/stop-gate-<process id>-<id>.patches`. The gate names it on stderr,
and a later gate tries again.

- A folder has one job list, also when you open it by a link or by a short Windows name. The name of its
  state folder comes from the real path and has a limit ([Folders](configuration.md#folders)). Codex takes the
  readable part of the name from the path as given, with no limit. So a folder outside git that is opened by a link gets
  a second job list there, and a folder with a very long name cannot save a job. The plugin still uses a
  state folder that an older version named after a link, when there is none with the real name.
- Two companion processes can save job state at the same time without losing a job. Each save holds a lock
  file, and pruning never removes a queued or running job. Codex can lose a job in that case, and cancel
  then cannot find the process to stop. When another program holds the lock file for a moment, which happens
  on Windows, the plugin tries again to delete it, also in the next save of the same process. The lock needs
  a volume with hard links. On Windows, a save on a volume without them ends at once with an error that says
  so.
- When a file of a removed job cannot be deleted, for example because another program has it open on
  Windows, later saves of the job state try again until the file is gone. Codex tries once, so the file
  stays for good. The files can hold prompts, answers and code.
- The plugin replaces the job state and job files through a temp file and a rename, so a reader never sees
  half a file. Codex writes over the file. On Windows a rename fails while another process reads the file,
  and a reader can miss the file during a rename, so the plugin retries both for up to 2 seconds. For
  correctness, the plugin saves the final status of a job in the job state also when the job file cannot be
  written. Otherwise a finished job would stay `running`. In that case a cancel also still stops the job's
  processes, and a background worker that stops early still marks its job `failed`. Also for correctness, a
  run goes on when its progress cannot be written to the log. A run that shows its progress on stderr shows
  the first such error there too.

### The files

```text
<plugin data>/state/                      (~/.copilot-companion/state without it)
  <folder name>-<16 hex characters>/      one for each workspace
    state.json                            the job list and the settings
    state.json.lock                       only while a process changes the state
    state.json.lock.reclaim[.<id>]        only while a process frees the lock of an ended one
    state.json.lock[.reclaim].<pid>.<id>.tmp   the owner file that becomes the lock
    jobs/
      <job id>.json                       the full record of a job
      <job id>.log                        its log
      <job id>.patches/                   the diff of a large review, while it runs
      stop-gate-<pid>-<id>.patches/       the same for the review gate
```

The hex characters come from the SHA-256 of the real path of the workspace (`resolveStateDir` in
`scripts/lib/state.mjs`). A `.tmp` file that stays after a killed process blocks nothing.

### Fields of `state.json`

`defaultState` and `updateState` in `scripts/lib/state.mjs` make them.

| Field | Content |
| --- | --- |
| `version` | the version of this form, `1` |
| `config.stopReviewGate` | whether the review gate is on |
| `jobs` | one entry for each job, with the fields below |
| `closedSessions` | the id of each closed Claude session, with its `closedAt`. An entry goes after 30 days |
| `leftFiles` | the ids of removed jobs that may still have a file |

A lock file holds the `pid` of its owner, a `token` and a `mark` (`makeOwner`).

### Fields of a job

`createJobRecord` and `runTrackedJob` in `scripts/lib/tracked-jobs.mjs` and `enqueueBackgroundTask` in
`scripts/copilot-companion.mjs` write them. A field that does not apply is `null` or absent.

| Field | Content |
| --- | --- |
| `id` | `review-…` or `task-…` |
| `kind`, `kindLabel`, `jobClass` | the sort of job. `jobClass` is `review` or `task` |
| `title`, `summary` | the texts that the status shows |
| `runSummary` | the earlier `summary`, while `summary` names a process that could not be stopped |
| `workspaceRoot` | the workspace of the job |
| `write` | whether the task may change files |
| `status`, `phase` | the [state](#job-states), and the step that Copilot is at |
| `createdAt`, `startedAt`, `updatedAt`, `completedAt`, `cancelledAt` | times, in UTC |
| `launchedAt` | when the companion that made the job started, in milliseconds since 1970 ([End of a Claude session](#end-of-a-claude-session)) |
| `sessionId` | the Claude session that started the job |
| `threadId`, `turnId` | the Copilot session and its turn |
| `pid`, `copilotPid` | the companion and the Copilot process, while they can still run |
| `pidMark`, `copilotPidMark` | how the plugin recognises these processes ([Cancel](#cancel)) |
| `logFile` | the path of the log |
| `errorMessage` | why the job was cancelled, stopped with an error, or could not save its result, or which process could not be stopped. When Copilot itself reports a failure, the reason is in `result` and in `rendered` |
| `request` | of a background task: what the worker runs, with the whole prompt |
| `stopGateRunId` | set for a job of the review gate, so a resume does not take it |

The job file `jobs/<job id>.json` also has `result` (the JSON output of the run) and `rendered` (the text that
the run printed). [companion-cli.md](companion-cli.md#result) says when a job has neither.

## Cancel

Run `/copilot:cancel <job id>`. Without a job id, the command cancels the only active job of the
current session.

Cancel first marks the job `cancelled`. Then it stops the job's companion process and the Copilot
process, with the children of each. A process that ignores the stop signal is killed after 5
seconds. If a process cannot be stopped, the job keeps its id, cancel says so, and you can run
`/copilot:cancel <job id>` again.

After a companion was killed, the system can give its process id to another program. Cancel does not
stop that program, and says so: `PID <n> now belongs to another program, so it was not stopped.` When
cancel cannot check who has the id, it stops nothing for that id, says why, and you can run it again.
For a job that version 1.0.28 or older had already cancelled, a new cancel can fail each time with
"an older version saved it". Then look at that process id. If it is a Copilot process, end it by hand.
If it is another program, leave it. The next cancel after the process has ended clears the id. A cancel
can also fail each time with "it started at about the time of the save". The same advice applies.

On macOS and Linux, a program that a `--write` task detaches on purpose (for example with `setsid`)
is not stopped.

- Cancel also stops a process that Claude's Bash tool started, which leads no process group. On macOS it
  accepts the error that macOS gives for a process group whose members have exited.
- Cancel cannot ask a running Copilot to stop its turn, because Copilot has no interrupt that another
  process can send. Cancel stops the process tree instead. So the plugin has no match for upstream
  `interruptAppServerTurn`. In the JSON output, `turnInterruptAttempted` and `turnInterrupted` stay, because
  scripts can read them. Both are always `false`.
- Cancel stops the companion and the Copilot process itself at the same time, so a Copilot process whose companion was killed is still stopped, and a
  process that ignores the stop signal costs one wait, not two. On Windows, Copilot's stop starts
  when the companion's stop has ended, or after 1 second at most. Codex stops the process first and marks
  the job after, so a job that starts between the two steps can keep running. A process
  that cannot be stopped at the end of a run also keeps its id in the job.
- Cancel and the end of a Claude session stop a saved process id only while it still belongs to the job.
  When a companion is killed outright, its job keeps the id, and the system can give that id to another
  program. So the plugin saves with each id how to recognise the process: on Windows a named pipe that ends
  with it, elsewhere its start time. Where that is not enough, it compares the start time with the time of
  the save, on Windows through PowerShell. When the id belongs to another program, that program is not
  stopped, and cancel says so. When the plugin cannot check it, nothing is stopped, cancel says why, and the
  job keeps the id. The owner of the state lock is checked in the same way, without PowerShell. Codex stops
  whatever process has the id.
- On Windows, when `taskkill` fails, the plugin checks whether the process and each process that `taskkill`
  could not stop are still alive, for up to 5 seconds (when a Claude session ends, until the
  time for the stops is over). Only one that is still alive counts as a failed stop. When a child that the job does not track
  is left after its parent exited, a new cancel cannot reach it, so cancel names it and says to end it in
  Task Manager if it is still a Copilot or gh process. The job then keeps no pid for that stop. When this
  happens as a Claude session ends, the job stays, and `/copilot:result` shows the same note. Copilot starts
  short-lived `gh.exe` children that exit while `taskkill` stops the tree, and Codex reports such a cancel
  as failed.
- On a Windows that is not in English, a process that had already ended counts as stopped. `taskkill`
  answers in the language of the system, so the plugin also looks at its exit code, at the numbers in its
  answer, and at whether the process still runs. Codex knows only English texts, so in another language it
  reports such a cancel as failed.
- On Windows, each `taskkill` has a time limit: the time for all the stops when a Claude session ends, and 12
  seconds for every other stop, such as cancel or the stop of Copilot after a run. A `taskkill` that does
  not end in time is stopped. When no time is left, no `taskkill` starts. If the process is still
  alive, the stop did not finish, so the job keeps its process id and you can run `/copilot:cancel <job id>`
  again. A process that has exited counts as stopped, but a child that `taskkill` named and that is still
  alive is named, as above. Codex waits for `taskkill` with no limit, so a `taskkill` that stalls holds
  cancel or the hook.

## End of a Claude session

- When a Claude session ends, the hook only starts the cleanup, as a process of its own, and does not wait for
  it. Claude Code gives all `SessionEnd` hooks together 1.5 seconds, and a `timeout` in the hooks of a plugin
  does not raise that. The stops can take longer, most of all on Windows. Codex does all the work in the hook.
- The end counts from the time of the hook, not from the later start of the cleanup. A job stays when its
  companion started at that time or later, for example after `claude --resume`. A job of a companion from
  before that time is stopped, also when the job itself was made later. For a job of a version before 1.0.65,
  the time when the job was made counts. A job of another session stays.
- The cleanup first marks the session closed and its active jobs cancelled, in
  one step. A companion that started before the session ended cannot start a job for it, and neither can a
  companion that a review gate hook from before that time starts later. A background worker does not claim a
  queued job when its session closed after the job was made. Such a job stays queued until it is cancelled,
  and its log says why. Codex does not record closed sessions, so it has no such check. Then the cleanup
  stops the jobs' processes by one shared deadline, which also bounds each `taskkill`
  on Windows, and removes the session's finished jobs and the jobs it stopped. A job whose processes could not
  be stopped keeps its record, so `/copilot:cancel` can try again. The cleanup has a time limit
  ([Limits](#limits)). In it, git gets 1 second to name the repository. If git gives no answer in that time,
  the cleanup uses the nearest folder that holds `.git`, upwards from the folder where it asked git, or that
  folder itself when there is none. So a git that blocks no longer loses the close. With `core.worktree` or
  `GIT_DIR`, the jobs can be saved under another folder than the one found this way, and then the cleanup
  misses both the close and the jobs there. Codex waits for git with no time limit. On macOS and Linux, a
  process that ignores the stop signal is killed after a shorter wait than for a cancel ([Limits](#limits)).
  On Windows, the `taskkill` calls for all the jobs run at the same time; each one takes about a second, and Codex runs them
  one after another. Codex removes the session's jobs from an earlier copy of the state, which can drop a
  job that was added in the meantime.
- The folder of the session can change right after the end. For example, a linked worktree is deleted, and
  Windows keeps its empty folder while a job works in it. Or a link to the folder is removed, or points to another
  folder. So the hook looks for the repository before it exits: the nearest folder that holds `.git`, or else the
  session's folder itself. The cleanup looks again in the same way. When it finds another folder, it uses the one
  that the hook found, and not the answer of git. So it still stops the jobs.
- An error of the cleanup is not shown anywhere, for example when another process holds the state lock for the
  whole time. The jobs then keep their records with their process ids, and their processes can still run. The
  same session shows these jobs again after `claude --resume`, and `/copilot:cancel <job id>` stops such a job
  from any session. When the cleanup cannot start at all, the hook ends with the error.

## Review gate

- The review gate stops its review 13 minutes and 40 seconds after the hook starts, so that the hook can still
  clean up and answer inside Claude Code's 15-minute hook timeout. On that limit, or when the hook itself is
  stopped, it stops the companion, the Copilot process and their children, and marks the job cancelled.
  Codex stops only the companion and leaves the job marked as running.
  When the companion cannot be stopped, the hook still ends right after its answer. On Linux and macOS the
  companion can then go on. The answer names the `/copilot:cancel` command for it, unless the companion has not
  saved its job yet or the job state cannot be read. On Windows it ends with the hook.
- If a review gate hook is killed outright, or cannot delete its patch folder, a later gate tries to
  delete the folder. A folder that cannot be deleted does not stop the gate.

## Clean up

- Finished jobs are removed by the plugin, as above. You do not need to delete them.
- Copilot keeps a session for every review and every task. Codex can run a review in a thread that it does
  not keep. Reviews and read-only tasks keep their
  sessions in the plugin's own Copilot folder (`copilot-home`), so they are not in your own session
  list. When no job runs, you can delete
  that whole folder. It holds no token: only the names of your logged-in accounts, which the
  plugin copies from your own Copilot folder again at the next run. Copilot reads the token from
  the credential store, the GitHub CLI or a token variable.
- Tasks with `--write` keep their sessions in your own Copilot folder (`~/.copilot`), with your
  other Copilot sessions.

## Limits

The code is under `plugins/copilot/scripts/`. A limit that has its own text elsewhere has a link.

| Limit | Value | Constant |
| --- | --- | --- |
| Diff and new files in the prompt | see [Large changes](architecture.md#large-changes) | `DEFAULT_INLINE_DIFF_MAX_BYTES` in `lib/git.mjs`. There is no limit on the number of files |
| One new file in a review | 24 KB. A larger file is named, without its text | `MAX_UNTRACKED_BYTES` in `lib/git.mjs` |
| One part of the text of new files | see [Large changes](architecture.md#large-changes) | `MAX_UNTRACKED_PART_BYTES` in `lib/git.mjs` |
| Wait for the state lock | 5 seconds, with a try every 25 ms | `DEFAULT_LOCK_TIMEOUT_MS`, `LOCK_RETRY_MS` in `lib/state.mjs` |
| Tries on a busy file on Windows | see [Logs and state](#logs-and-state) | `WINDOWS_RETRY_MS` in `lib/state.mjs` |
| Finished jobs that stay | see [Logs and state](#logs-and-state) | `MAX_JOBS` in `lib/state.mjs` |
| `status --wait` | 4 minutes, with a look every 2 seconds | `DEFAULT_STATUS_WAIT_TIMEOUT_MS`, `DEFAULT_STATUS_POLL_INTERVAL_MS` in `copilot-companion.mjs` |
| Jobs and log lines in the status | without `--all`, the finished jobs among the 8 newest jobs, with every active job and the last finished one; 4 log lines for each | `DEFAULT_MAX_STATUS_JOBS`, `DEFAULT_MAX_PROGRESS_LINES` in `lib/job-control.mjs` |
| Clean-up at the end of a Claude session | 12 seconds in all: at most 1 for git and 10 for the stops, with 0.5 kept for the last save. On macOS and Linux, a process that ignores the stop signal is killed after 2 | `SESSION_END_BUDGET_MS`, `GIT_TIMEOUT_MS`, `STOP_WAIT_MS`, `FORCE_KILL_AFTER_MS`, `FINAL_UPDATE_RESERVE_MS` in `session-lifecycle-hook.mjs` |
| Wait before a process is killed, and one `taskkill` | see [Cancel](#cancel) | `DEFAULT_FORCE_KILL_AFTER_MS`, `TASKKILL_TIMEOUT_MS` in `lib/process.mjs` |
| Wait for Copilot to exit after its result | see [Job states](#job-states) | `DEFAULT_RESULT_GRACE_MS` in `lib/prompt-mode.mjs` |
| Review gate | see [Review gate](#review-gate) | `STOP_REVIEW_TIMEOUT_MS` in `stop-review-gate-hook.mjs` |
| Version check and login check | see [Supported Copilot versions](configuration.md#supported-copilot-versions) and [Log in](configuration.md#log-in) | `VERSION_CHECK_TIMEOUT_MS`, `LOGIN_CHECK_TIMEOUT_MS` in `lib/copilot.mjs` |

## Troubleshooting

### A command does not see the jobs, or uses another folder

Start a new Claude Code session after you install or update the plugin, before the first `/copilot:*` command.
The plugin's session start hook tells the commands where the plugin keeps its state, and it runs only when a
session starts.

### A message about the state lock

A message that starts "Timed out after 5000 ms waiting for the state lock" names the lock file, and ends with
the reason. The state was not changed.

| The message ends with | What to do |
| --- | --- |
| `Process <n> holds the lock; retry when it finishes.` | Run the command again. When the message stays, look at process `<n>`. A companion can keep the lock until its run ends: wait for that, and run the command again. Only when the run does not end, or `<n>` is another program, do the check below, and then delete the lock file that the message names. |
| `Process <n> has ended; retry.` | Run the command again. |
| `Process <n> is freeing the lock of ended process <m>; retry when it finishes.` | As in the first row, but delete the files next to the lock whose names start with `state.json.lock.reclaim`, not the lock. |
| `The lock has no readable owner; if no Copilot companion is running, delete it and retry.` | Do the check below. Then delete the lock file that the message names. |
| `Process <n> has ended, but <file> blocks freeing its lock; if no Copilot companion is running, delete <file> and retry.` | Do the check below. Then delete the `.reclaim` file that the message names, not the lock. |

**The check before you delete a file.** While the lock is stuck or the state file is damaged, the plugin cannot
save the state. A job that ends can then still show `running`, and a session that closes does not stop its jobs.
So look at the processes, not at the status. First copy the `jobs` folder, which is next to the state file: when the
lock comes free, the end of a session can still remove its jobs. Then:

1. Let each `/copilot:*` command that Claude waits for come to its end, because an interrupt can stop it halfway.
   When one does not end, go on. Then interrupt Claude in each Claude Code session of this repository, and give it
   no new work and no `/copilot:*` command. With the review gate on, each stop of Claude can start a new hook. Do
   the same with each script of yours that uses the same state: let its call end, then stop the script.
2. Look for the processes of the jobs of this repository: `pid` (the companion) and `copilotPid` in
   `jobs/<job id>.json`, and each process id that an `errorMessage` there, an error of the plugin in a job log
   or the message of the failed command names. (An answer of Copilot in the log can name any process: leave those.)
   They can still change your files or the state. Wait until none runs. When one does not end, end it yourself with
   its child processes, the companion before its Copilot (on Windows, "End process tree" in the Details tab of Task
   Manager). First check that it is the right process: the system can use an id again, the name of Copilot can be
   `node`, and a companion that is not in these files can belong to another repository. When you are not sure, wait.
   Also wait for each hook, a `node` process with `session-lifecycle-hook.mjs` or `stop-review-gate-hook.mjs`. Do
   not end a hook: it can belong to another repository. It ends by itself, after 15 minutes at most. The cleanup
   of an ended session is also such a `session-lifecycle-hook.mjs` process.
3. Copy the `jobs` folder once more, and keep both copies. It holds the jobs of all sessions. The text of a
   result is in the field `rendered` of `jobs/<job id>.json`. When that field is not there, look in
   `jobs/<job id>.log` for "Final output", or else for the last "Assistant message", which can be only a part.
4. Close the Claude Code sessions of this repository, and do step 2 once more. When no process runs and the lock
   or `.reclaim` file is still there, nothing uses it, so delete it.

After that, open a new session. A job can still show `running` although its processes have ended. The new session
does not list it: take its id from the file names in the `jobs` folder, and run `/copilot:cancel <job id>`. Before
you start a `--write` task again, check what the old one did, in your files and with its shell commands.

"No hard link could be made in the state folder" means that the volume has no hard links: see
[Logs and state](#logs-and-state).

`Cannot read the job state <file>` comes with the reason in brackets. The file was not changed.

- When the file could not be opened, for example because another program uses it, solve that and run the
  command again. The file is good, so do not delete it. The message then says this too.
- When its text is damaged (a JSON error, or "not a JSON object"), `/copilot:status`, `/copilot:result` and
  `/copilot:cancel` give this message too. Do the check above. Then make a copy of the file, and repair
  it. When you cannot repair it, delete it. The plugin then starts with an empty job list, and the review gate is
  off: turn it on again with `/copilot:setup --enable-review-gate`.
- While the file cannot be read, the review gate reviews nothing and does not stop Claude. Its hook writes "The
  review gate did not run." with the reason to stderr. When the file is good again, run `/copilot:review` for the
  changes that Claude made in that time.

### A job stays `queued` or `running`

A job stays `queued` when its worker was stopped before it took the job, or when its Claude session has ended. A
worker that is only slow can still take the job. A job stays `running` when its companion was stopped from
outside: its Copilot can still work. `/copilot:status <job id>` shows the log, which can say more. For the job of
a script, use the subcommands `status`, `cancel` and `result` of the [companion](companion-cli.md) in place of the
`/copilot:*` commands, with the same working folder and the same [data folder](configuration.md#folders) as the script.
When the script got no job id, look in the `jobs` folder there ([Logs and state](#logs-and-state)): the id is the
file name without `.json`. In the file, `createdAt` (in UTC) must fit the time of the call, and `summary` says in
short what the job does. When no file fits, first check that it is the folder of the right repository. If it is, the
call ended before it made a job, or the job was removed later. Then there is nothing to cancel, but a removed job can
have changed files.

A run can also just take long, because a review and a task have no time limit. When you do not want to wait, run
`/copilot:cancel <job id>`, and read its answer before you start the task again:

- It says that the job is already `completed`, `failed` or `cancelled`, or that it stays so: read
  `/copilot:result <job id>` and the log.
- It finds no job: nothing was stopped, so the old task can still run. Check the job id, the working folder and the
  data folder, and run cancel again. When it still finds no job, the job was removed.
  Before you start the task again, look for the processes of this one job as step 2 of
  [the check](#a-message-about-the-state-lock) says, and leave all others.
- It says `Cannot read the job state`: do what [the part on this message](#a-message-about-the-state-lock) says.
- It says that a process could not be stopped: do what the message says, until none is left. The old task can
  still change files until then.
- It cancelled the job: open the log file that `/copilot:status <job id>` names after `Log:`. A line
  "Session ready" there means that Copilot had started.

In each case, check what a `--write` task did before you start it again, and ask only for the work that is left.

### Processes stay after a cancel

When cancel names a process id and says "a process could not be stopped", do what the message says. It asks
you to run cancel again, or to look for the process in Task Manager and end it there when it is still a
Copilot or `gh` process. Another program, or the Copilot of another job, can get the same id, so check the name
of the process before you end it. When you are not sure that it is of this job, do not end it, and do not start the
task again until it has ended. [Cancel](#cancel) says which processes the plugin can reach.

### "Windows sandboxing requires BaseContainer"

This message comes from Copilot, not from the plugin (seen with Copilot 1.0.94 on Windows 11 23H2). This
Windows cannot run Copilot's sandbox, so a `--write` task cannot run shell commands. It can still change files.
[Permission profiles](configuration.md#permission-profiles) says more about the sandbox.

## Resume a task

- In Claude Code, `/copilot:rescue --resume` continues the latest task of the same mode: a read-only task
  continues a read-only task, and a `--write` task a `--write` task. Use `--fresh` to start a new task instead. Each mode keeps its sessions in a different Copilot folder.
  If there is no such task, the error says to use `--fresh`. The rescue command tells the subagent the mode
  of the task it continues, so the subagent adds `--write` only for a `--write` task.
- A `--write` task runs with your own Copilot folder. `/copilot:result` shows a
  `copilot --resume=<session id>` command. Run it in a terminal to continue the session in the
  Copilot CLI.
- A read-only job shows only its session id, with no command.

**Warning:** never start Copilot by hand with `COPILOT_HOME` set to the plugin's Copilot folder. An
interactive Copilot asks whether to trust the working folder. The plugin's folder stays safe only
because nobody ever answers that question in it. Once a folder is trusted there, reviews and
read-only tasks could start that repository's hooks and MCP servers. Copilot does not document where
it keeps this answer, so the plugin cannot check for it.
