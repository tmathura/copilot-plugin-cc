# Operations

How to look after the plugin's jobs: their states, their files, cancel, clean-up and resume. The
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
- When Copilot has reported success but still runs and cannot be stopped, the job is `failed` and keeps
  the answer. `/copilot:result` shows the answer and the error. `/copilot:status` names the process.
  Run `/copilot:cancel <job id>` to stop it. The answer stays.
- When a Claude session ends, the plugin stops that session's jobs and removes them. A job whose
  processes could not be stopped stays, so you can cancel it again.
- When Copilot is gone but another process still holds its output open, the plugin waits about 6 seconds
  for that output, and as long as a stop that is already at work needs. Then it ends the job. The other
  process can still run, and `/copilot:cancel` cannot stop it, because the job has ended.
- The review gate runs as a task job titled "Copilot Stop Gate Review". If it is still running 14
  minutes after the hook started, or the hook is stopped, the gate stops it and marks it
  `cancelled`, also when the job failed while the gate was stopping it. `/copilot:rescue --resume`
  never continues it.
- When the companion of the review gate ends and its job is `failed` or `cancelled` but still names a
  Copilot, the gate stops that Copilot. The job keeps its state and its error. When the review run
  failed, the block reason says that the process of the review no longer runs. When this stop fails
  too, the job keeps the process, so you can cancel it again.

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

`/copilot:status <job id>` shows the last lines of the log. `/copilot:result <job id>` shows the
stored result. The plugin keeps all queued and running jobs and the 50 newest finished jobs. It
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

## Cancel

Run `/copilot:cancel <job id>`. Without a job id, the command cancels the only active job of the
current session.

Cancel first marks the job `cancelled`. Then it stops the job's companion process and the Copilot
process, with the children of each. A process that does not stop in 5 seconds is killed. If a
process cannot be stopped, cancel says so, and you can run `/copilot:cancel <job id>` again.

After a companion was killed, the system can give its process id to another program. Cancel does not
stop that program, and says so: `PID <n> now belongs to another program, so it was not stopped.` When
cancel cannot check who has the id, it stops nothing for that id, says why, and you can run it again.
For a job that version 1.0.28 or older had already cancelled, a new cancel can fail each time with
"an older version saved it". Then look at that process id. If it is a Copilot process, end it by hand.
If it is another program, leave it. The next cancel after the process has ended clears the id. A cancel
can also fail each time with "it started at about the time of the save". The same advice applies.

On macOS and Linux, a program that a `--write` task detaches on purpose (for example with `setsid`)
is not stopped.

## Clean up

- Finished jobs are removed by the plugin, as above. You do not need to delete them.
- Copilot keeps a session for every review and every task. Reviews and read-only tasks keep their
  sessions in the plugin's own Copilot folder (`copilot-home`). When no job runs, you can delete
  that whole folder. It holds no token: only the names of your logged-in accounts, which the
  plugin copies from your own Copilot folder again at the next run. Copilot reads the token from
  the credential store, the GitHub CLI or a token variable.
- Tasks with `--write` keep their sessions in your own Copilot folder (`~/.copilot`), with your
  other Copilot sessions.

## Resume a task

- In Claude Code, `/copilot:rescue --resume` continues the latest task of the same mode. A
  read-only task continues only a read-only task, and a `--write` task only a `--write` task. Use
  `--fresh` to start a new task instead.
- A `--write` task runs with your own Copilot folder. `/copilot:result` shows a
  `copilot --resume=<session id>` command. Run it in a terminal to continue the session in the
  Copilot CLI.
- A read-only job shows only its session id, with no command.

**Warning:** never start Copilot by hand with `COPILOT_HOME` set to the plugin's Copilot folder. An
interactive Copilot asks whether to trust the working folder. The plugin's folder stays safe only
because nobody ever answers that question in it. Once a folder is trusted there, reviews and
read-only tasks could start that repository's hooks and MCP servers. Copilot does not document where
it keeps this answer, so the plugin cannot check for it.
