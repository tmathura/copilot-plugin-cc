# Architecture

How the plugin is built. Paths are relative to `plugins/copilot/`. The Copilot flags and folders are
in [configuration.md](configuration.md). The job states, files and cancel are in
[operations.md](operations.md).

## Overview

Claude Code reads the plugin's commands, agent, skills and hooks. The commands and the agent run one
Node script, the companion. The hooks run their own scripts: the session hook works on the job state
directly, the review gate hook starts the companion, and the typed text hook only checks text. The
companion keeps the job state and calls Copilot through one adapter module. The adapter starts one
`copilot` process for each run.

```mermaid
flowchart LR
  subgraph Claude Code
    CMD["commands/*.md"]
    AGENT["agents/copilot-rescue.md"]
    HOOKS["hooks/hooks.json"]
  end
  CMD --> COMP["scripts/copilot-companion.mjs"]
  AGENT --> COMP
  HOOKS --> LIFE["scripts/session-lifecycle-hook.mjs"]
  HOOKS --> GATE["scripts/stop-review-gate-hook.mjs"]
  HOOKS --> TYPED["scripts/typed-text-hook.mjs"]
  GATE --> COMP
  COMP --> ADAPTER["lib/copilot.mjs"]
  COMP --> STATE["lib/state.mjs"]
  LIFE --> STATE
  ADAPTER --> PM["lib/prompt-mode.mjs"]
  PM --> COPILOT(["copilot --output-format json"])
```

## Modules

| File | What it does |
| --- | --- |
| `scripts/copilot-companion.mjs` | The entry point for every command: `setup`, `review`, `adversarial-review`, `task`, `task-worker`, `task-resume-candidate`, `status`, `result` and `cancel`. It creates the job records, collects the review context and renders the output. |
| `scripts/lib/copilot.mjs` | The adapter. It is the only module that builds Copilot arguments and environments, and that decides permissions. It checks the version and the login, runs reviews and tasks, and turns Copilot's JSON events into a result. |
| `scripts/lib/prompt-mode.mjs` | The transport helper. It starts one `copilot` process without a shell, writes the prompt to stdin and reads one JSON event per line. Only the adapter imports it. |
| `scripts/lib/prompt-mode-protocol.d.ts` | Types for Copilot's JSON events, written by hand. `npm run build` checks them. |
| `scripts/lib/process.mjs` | Runs commands without a shell, finds the Windows `.cmd` launchers (`resolveLauncher`) and stops process trees (`terminateProcessTree`). Makes and checks the marks that tell whether a stored pid still belongs to its process. |
| `scripts/lib/git.mjs` | Finds the review target and collects the diff with safe `git` options. Writes the patch files for a large review. |
| `scripts/lib/state.mjs` | Job state and job files. Changes to `state.json` hold a lock. The state and the job files are each replaced through a temp file and a rename, so a reader never sees half a file. |
| `scripts/lib/tracked-jobs.mjs` | Runs a job: marks it `running`, writes progress to its log and saves the final status. |
| `scripts/lib/job-control.mjs` | Finds the jobs for `status`, `result` and `cancel`. |
| `scripts/lib/render.mjs` | Turns setup reports, reviews, task results and job lists into Markdown. |
| `scripts/lib/args.mjs`, `prompts.mjs`, `fs.mjs`, `workspace.mjs` | Argument parsing, prompt templates, file helpers and the workspace folder. |
| `scripts/session-lifecycle-hook.mjs` | `SessionStart` exports the Claude session id and the plugin data folder (`COPILOT_COMPANION_PLUGIN_DATA`) for the commands. `SessionEnd` cancels the session's jobs and removes them, except a job whose processes could not be stopped, which stays for `/copilot:cancel`. |
| `scripts/stop-review-gate-hook.mjs` | The `Stop` hook. When the review gate is on, it runs a read-only Copilot review of the last turn and can block the stop. |
| `scripts/typed-text-hook.mjs` | The `UserPromptExpansion` hook. It refuses typed text that would end a command's shell text early. |
| `prompts/*.md` | Prompt templates for the review, the adversarial review and the review gate. |
| `schemas/review-output.schema.json` | The answer format of the adversarial review. |

## One Copilot run

Every review, task and login check is one run. The adapter builds the arguments and the environment
from a permission profile, and the transport helper starts the process.

```mermaid
sequenceDiagram
  participant C as Companion
  participant A as Adapter (copilot.mjs)
  participant T as Transport (prompt-mode.mjs)
  participant P as copilot process
  C->>A: runPromptModeReview or runPromptModeTurn
  A->>A: buildCopilotArgs and buildCopilotEnv (read-only or write profile)
  A->>T: start(command, args, env, prompt)
  T->>P: spawn without a shell (its own process group on macOS and Linux)
  T->>P: prompt on stdin, then close stdin
  loop one JSON event per line
    P-->>T: event
    T-->>A: event
    A->>A: record answer, reasoning and tools; report progress
    A->>A: stop the run if a read-only run starts a tool that is not allowed
  end
  P-->>T: result event
  T->>P: stop the process tree if it is still alive 5 seconds later
  T-->>A: exit code, signal, stderr
  A-->>C: status, answer, session id, touched files
```

- The `result` event decides the outcome. A run without one fails, and its error names the process
  exit code or signal.
- A line that is not JSON stops the run. The error quotes the line.
- When the companion gets `SIGTERM` or `SIGINT`, it stops its Copilot process tree first.

## Reviews

`review` and `adversarial-review` collect the diff themselves, because the read-only profile gives
Copilot no shell.

```mermaid
flowchart TD
  T["resolveReviewTarget: working tree or branch"] --> C["collectReviewContext"]
  C -->|diff and text of new files up to 256 KB together| I["diff and text of new files inline in the prompt"]
  C -->|above 256 KB together| W["withReviewPatches: one patch per changed file, and the text of new files in parts (untracked.md, untracked-002.md and so on), in jobs/&lt;id&gt;.patches"]
  W --> D["--add-dir=&lt;patch folder&gt;; Copilot reads it with view"]
  I --> R["read-only run"]
  D --> R
  R --> X["patch folder deleted; if that fails, it is reported and the result stays"]
```

- `review` sends Copilot's `/review` command with the context.
- `adversarial-review` puts the answer schema in the prompt. The adapter parses the answer, also
  inside exactly one code fence with or without text around it, and checks it against the schema. Only a message in Copilot's last turn
  counts as the answer. If a successful run has no answer in its last turn, the companion resumes the
  session once and asks for the answer again. The patch folder stays until that second run ends. An
  answer that does not match, or no answer in the second run either, fails the job.

## Tasks and background jobs

`/copilot:rescue` goes through the `copilot-rescue` subagent to the companion's `task` command.

```mermaid
sequenceDiagram
  participant S as copilot-rescue subagent
  participant C as Companion (task)
  participant St as State
  participant W as Worker (task-worker)
  participant P as copilot
  S->>C: task --background [--write] prompt
  C->>St: write the job as queued, with its request
  C->>W: start a detached worker (node, no shell)
  C-->>S: "started in the background as task-..."
  W->>St: claim the job if it is still queued (running, worker pid)
  W->>St: start Copilot inside the locked update, save its pid
  W->>P: one run (write or read-only profile)
  P-->>W: result
  W->>St: completed or failed, unless the job was cancelled
```

- A job that was cancelled, or whose Claude session has ended, is never claimed and never started.
- `--resume` continues the newest finished task of the same mode, with `--resume=<session id>`.
- `cancel` marks the job `cancelled` in one locked update, then stops the worker and the Copilot
  process: at the same time on macOS and Linux, the worker first on Windows. Each pid is saved with a
  mark that names its process, so a pid that now belongs to another program is not stopped. See [operations.md](operations.md#cancel).

## Hooks

```mermaid
sequenceDiagram
  participant CC as Claude Code
  participant L as session-lifecycle-hook
  participant T as typed-text-hook
  participant G as stop-review-gate-hook
  participant C as Companion (task, read-only)
  CC->>L: SessionStart
  L-->>CC: export COPILOT_COMPANION_SESSION_ID and COPILOT_COMPANION_PLUGIN_DATA
  CC->>T: UserPromptExpansion (command name and typed text)
  T-->>CC: let the command run, or refuse it with the reason
  CC->>G: Stop (last assistant message)
  alt gate off
    G-->>CC: let Claude stop (note about running jobs)
  else gate on
    G->>C: prompt on stdin, working-tree context or patch folder
    C-->>G: first line ALLOW: or BLOCK:
    G-->>CC: let Claude stop, or block with the reason
  end
  CC->>L: SessionEnd
  L->>L: close the session, cancel and stop its jobs, remove its finished and stopped jobs
```

- The command files give the typed text to the companion on stdin (`--args-stdin`), in a bash heredoc
  with a quoted end word, so bash expands nothing in it. The subagent gives the request to `task` in the
  same way. The typed text hook refuses text that would end the heredoc or the shell block early, and
  text that it cannot check. "Differences from the Codex plugin" in the [README](../README.md) says which
  text that is.
- The gate's run stops 14 minutes after the hook starts. Then the hook stops the companion's process
  tree and marks the job `cancelled`, inside Claude Code's 15-minute hook limit.
- When the gate is on and its review cannot run, for example because `git` fails, the hook blocks
  the stop and says why. A Copilot that setup would not accept (missing, an unsupported version, or
  a version check that fails) gives only a note, as in Codex. A job state that cannot be read lets
  Claude stop, with a note, because whether the gate is on is unknown.

## Job state

The states and the transitions are in [operations.md](operations.md#job-states). Every change goes
through `updateState`, which holds `state.json.lock` for the whole read, change and write. Pruning
never removes a queued or running job.
