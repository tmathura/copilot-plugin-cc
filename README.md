# Copilot plugin for Claude Code

Use the GitHub Copilot CLI from Claude Code to review code or to hand off coding tasks.

This plugin is a port of OpenAI's [codex-plugin-cc](https://github.com/openai/codex-plugin-cc). It
keeps the same commands and layout, and calls the Copilot CLI instead of Codex.

[![CI](https://github.com/tmathura/copilot-plugin-cc/actions/workflows/pull-request-ci.yml/badge.svg?branch=main)](https://github.com/tmathura/copilot-plugin-cc/actions/workflows/pull-request-ci.yml?query=branch%3Amain)
[![Release](https://img.shields.io/github/v/release/tmathura/copilot-plugin-cc)](https://github.com/tmathura/copilot-plugin-cc/releases)
[![License](https://img.shields.io/github/license/tmathura/copilot-plugin-cc)](LICENSE)
[![Node](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Ftmathura%2Fcopilot-plugin-cc%2Fmain%2Fpackage.json&query=%24.engines.node&label=node)](#requirements)

> Claude Code writes the code. Other AI reviewers (as a rule Codex and Copilot) read each change, and CI runs
> the tests on Ubuntu and Windows. The owner approves each merge, or starts a run that merges by the project's
> rules: [how the work is done](docs/development.md).

## What you get

- `/copilot:review` for a normal read-only Copilot review.
- `/copilot:adversarial-review` for a review that you can steer, and that questions the design.
- `/copilot:rescue`, `/copilot:status`, `/copilot:result` and `/copilot:cancel` to hand work to
  Copilot and to look after background jobs.
- `/copilot:setup` to check the Copilot CLI and to turn the optional review gate on or off.
- The `copilot:copilot-rescue` subagent, so Claude can hand work to Copilot by itself.

## Requirements

- Claude Code. On Windows, also Git Bash, because the commands use it.
- A GitHub Copilot plan that includes the Copilot CLI, or your own model provider (BYOK, see the
  FAQ). Each run counts toward your Copilot usage, or toward your provider's usage with BYOK, which
  needs no GitHub login.
- Node.js 22 or later. The Copilot CLI needs it.
- The GitHub Copilot CLI 1.0.93 or later, logged in or set up for your own provider. See
  [docs/configuration.md](docs/configuration.md).

## Install

Add the marketplace and install the plugin:

```bash
claude plugin marketplace add tmathura/copilot-plugin-cc
claude plugin install copilot@tmathura-copilot
```

Inside Claude Code you can use `/plugin marketplace add tmathura/copilot-plugin-cc` and
`/plugin install copilot@tmathura-copilot` instead, then `/reload-plugins`. Then start a new
session before you run any `/copilot:*` command ([why](docs/operations.md#a-command-does-not-see-the-jobs-or-uses-another-folder)).

Then run:

```bash
/copilot:setup
```

`/copilot:setup` tells you whether Copilot is ready. If Copilot is missing and npm is available, it
offers to install it. To install it yourself:

```bash
npm install -g @github/copilot
```

If Copilot is installed but not logged in, run:

```bash
!copilot login
```

After install, you see the commands below, and the `copilot:copilot-rescue` subagent in `/agents`.

A simple first run:

```bash
/copilot:review --background
/copilot:status
/copilot:result
```

`/copilot:status` returns at once. Run `/copilot:result` when the status shows the job finished.

## Usage

Each command except `/copilot:rescue` also takes `--json`, which gives the result as JSON, and
`--cwd <folder>` (or `-C <folder>`), which works on that folder and not on the current one. The folder must
exist, or the command stops with an error.
A job belongs to the folder that its command worked on, so `/copilot:status`, `/copilot:result` and
`/copilot:cancel` need the same `--cwd` for it. When that was a subfolder of a repo and it is deleted, give the
root of the repo. For a deleted folder that was in no other repo, these three still take its real path.

### `/copilot:review`

Runs a normal Copilot review of your current work. It reviews your uncommitted changes, or your
branch against a base branch such as `main`.

| Flag | What it does |
| --- | --- |
| `--base <ref>` | Review the branch against `<ref>`. |
| `--scope auto\|working-tree\|branch` | Choose the target. `auto` (the default) reviews the working tree when it has changes, and the branch otherwise. An untracked folder that is a git repo of its own does not count as a change. |
| `--wait` | Run in the foreground. |
| `--background` | Run as a Claude background task. Without `--wait` or `--background`, Claude estimates the size and asks. |
| `--model <model>`, `-m <model>` | A model name that your Copilot CLI accepts. Without it, Copilot uses its default. |

It takes no focus text. Use `/copilot:adversarial-review` to steer the review.

```bash
/copilot:review
/copilot:review --base main
/copilot:review --background
```

The review is read-only. It does not change files. A review of many files can take a while, so run
it in the background and check it with `/copilot:status`.

### `/copilot:adversarial-review`

Runs a review that questions the chosen approach: its assumptions, trade-offs and failure modes, and
whether a different approach would be safer or simpler. It takes the same flags as
`/copilot:review`, and focus text after the flags.

```bash
/copilot:adversarial-review
/copilot:adversarial-review --base main challenge whether this was the right caching and retry design
/copilot:adversarial-review --background look for race conditions and question the chosen approach
```

The answer has a verdict, findings with file and lines, and next steps. The review is read-only. It
does not fix code.

Sometimes Copilot ends its last turn without an answer. The review then asks once more in the same
session, and the output says so.

### `/copilot:rescue`

Hands a task to Copilot through the `copilot:copilot-rescue` subagent. Use it to investigate a bug,
try a fix, continue an earlier Copilot task, or take a pass with a different model. Put the flags
before the request.

| Flag | What it does |
| --- | --- |
| `--background` | Run the subagent in the background. |
| `--wait` | Run the subagent in the foreground (the default). |
| `--resume` | Continue the latest Copilot task of the same mode from this Claude session. |
| `--fresh` | Start a new task. Without `--resume` or `--fresh`, the command offers to continue the latest task. |
| `--model <model>` | A model name that your Copilot CLI accepts. Without it, Copilot uses its default. |
| `--effort <level>` | Reasoning effort: `none`, `minimal`, `low`, `medium`, `high` or `xhigh`. |

```bash
/copilot:rescue investigate why the tests started failing
/copilot:rescue fix the failing test with the smallest safe patch
/copilot:rescue --resume apply the top fix from the last run
/copilot:rescue --effort medium investigate the flaky integration test
/copilot:rescue --background investigate the regression
```

You can also ask Claude in your own words, for example "Ask Copilot to make the database connection
more resilient."

As in the Codex plugin, the subagent lets Copilot change files (`--write`) unless you ask only for a
review, a diagnosis or research. What a write task may do is in
[docs/configuration.md](docs/configuration.md#permission-profiles).

### `/copilot:status`

Shows the running and recent Copilot jobs of this Claude session.

```bash
/copilot:status
/copilot:status task-abc123
```

Without a job id, it shows the queued and running jobs of the session, the last finished one, and the other finished
ones among the 8 newest jobs. `--all` lists every job of the session. With a job id, a queued, running or failed
job also shows up to 4 of its last progress lines, and `--wait` waits for the job to finish, up to
`--timeout-ms <ms>` (4 minutes by default). It looks at the job every `--poll-interval-ms <ms>` (2 seconds by default).
With `--timeout-ms 0` it looks once and does not wait.

### `/copilot:result`

Shows the stored output of a finished job. For a `--write` task, it also shows a
`copilot --resume=<session id>` command, so you can continue the session in the Copilot CLI.

```bash
/copilot:result
/copilot:result task-abc123
```

### `/copilot:cancel`

Stops an active background job.

```bash
/copilot:cancel
/copilot:cancel task-abc123
```

### `/copilot:setup`

Checks that the Copilot CLI is installed, is a supported version and is logged in. The login check
sends one small prompt, so it counts as one request toward your Copilot usage. With your own model provider, setup skips
the login check.

It also turns the optional review gate on or off:

```bash
/copilot:setup --enable-review-gate
/copilot:setup --disable-review-gate
```

When the review gate is on, a `Stop` hook runs a read-only Copilot review of Claude's last turn. If
the review finds a problem, the stop is blocked so that Claude can fix it first.

> [!WARNING]
> The review gate can start a long loop between Claude and Copilot, and can use up your Copilot
> usage quickly. Turn it on only when you watch the session.

## Typical flows

Review before you ship:

```bash
/copilot:review
```

Hand a problem to Copilot:

```bash
/copilot:rescue investigate why the build is failing in CI
```

Start something long:

```bash
/copilot:adversarial-review --background
/copilot:rescue --background investigate the flaky test
```

Then check in with `/copilot:status`, and collect the output with `/copilot:result` when the job has
finished:

```bash
/copilot:status
/copilot:result
```

## How it uses Copilot

The plugin starts `copilot --output-format json` once for each run, with the prompt on stdin and
never through a shell. It uses the `copilot` that is installed on your machine.

- Reviews, the review gate and read-only tasks run with only Copilot's read tools, in the plugin's
  own Copilot folder. Your own Copilot settings, hooks and MCP servers do not apply to them.
- `--write` tasks run in your own Copilot folder, with Copilot's sandbox. Your Copilot settings
  apply to them.

[docs/configuration.md](docs/configuration.md) gives the exact flags, the folders and the login
options. [docs/operations.md](docs/operations.md) says how to look after jobs.
[docs/architecture.md](docs/architecture.md) describes the code.
[docs/companion-cli.md](docs/companion-cli.md) gives the flags and the `--json` output for scripts.

## FAQ

### Do I need a separate Copilot account?

No. The plugin uses the login of your Copilot CLI: `copilot login`, the GitHub CLI login or a token
variable. Run `/copilot:setup` to check it.

### Can I continue a task in the Copilot CLI?

Yes, for a `--write` task. Run the `copilot --resume=<session id>` command that `/copilot:result`
shows. Read-only jobs show only their session id. See
[docs/operations.md](docs/operations.md#resume-a-task).

### Can I use my own model provider?

Yes. Set `COPILOT_PROVIDER_BASE_URL` and the other `COPILOT_PROVIDER_*` variables in the
environment that starts Claude Code. See [docs/configuration.md](docs/configuration.md).

## Differences from the Codex plugin

Each row is one difference. The reason "Copilot" means that the Copilot CLI cannot do it in the way of Codex.
A row is short. The section behind its link has the details and all the limits.

| Difference | Reason | Details |
| --- | --- | --- |
| There is no `/copilot:transfer` | Copilot: it cannot import a Claude Code session | [Hooks](docs/architecture.md#hooks) |
| Copilot's own controls keep a review read-only: only its read tools, in a folder of the plugin | Copilot: these take the place of the read-only sandbox mode of Codex | [Permission profiles](docs/configuration.md#permission-profiles) |
| Node.js 22 is needed, not 18.18 | Copilot: its CLI needs it | [Install](docs/configuration.md#install) |
| `copilot` runs once for each job, with no long-lived server | Security: Copilot's other interface runs the hooks of the repo | [One Copilot run](docs/architecture.md#one-copilot-run) |
| The types of Copilot's output are written by hand | Copilot: it publishes no schema | [One Copilot run](docs/architecture.md#one-copilot-run) |
| Copilot's output is split into events only at a line feed | Correctness | [One Copilot run](docs/architecture.md#one-copilot-run) |
| Copilot starts no subagents | Copilot: its `task` tool is in no permission profile | [Permission profiles](docs/configuration.md#permission-profiles) |
| There is no shared broker process | Copilot: each run stands alone | [One Copilot run](docs/architecture.md#one-copilot-run) |
| CI also runs on Windows | Platform | [CI](docs/development.md#ci) |
| CI also runs on each push to `main` | Correctness: the commit of a release tag is tested | [CI](docs/development.md#ci) |
| The checkout in CI keeps no GitHub token | Security | [CI](docs/development.md#ci) |
| No command starts through a shell | Security | [Starting and stopping programs](docs/architecture.md#starting-and-stopping-programs) |
| On Windows, `git` and `taskkill` never come from the working folder | Security | [Starting and stopping programs](docs/architecture.md#starting-and-stopping-programs) |
| A review's `git` commands write no index | Security: a review must leave the repo as it was | [What a review reads](docs/architecture.md#what-a-review-reads) |
| A review's `git` commands start no hook, `textconv`, signature or diff program from the repo's git config. Clean filters, such as Git LFS, still run | Security | [What a review reads](docs/architecture.md#what-a-review-reads) |
| A review fetches no object that a partial clone lacks. When it needs one, it stops with an error. Use a full clone, or the other steps behind the link. When only a submodule lacks its commits, the review says so and goes on | Security: the fetch can start a program from the repo's git config | [What a review reads](docs/architecture.md#what-a-review-reads) |
| A review shows the commits of a changed submodule, not the file changes in it | Security: those can start a program from the submodule's git config | [What a review reads](docs/architecture.md#what-a-review-reads) |
| The size of a review is estimated with `git` options that start no such program and ask for no fetch. Git 2.45.0 can still fetch there | Security | [What a review reads](docs/architecture.md#what-a-review-reads) |
| In the prompt of a review and of the review gate, the text of the repo stands between tags with a random name, and the prompt calls it data. A model can still follow text in it | Security | [Reviews](docs/architecture.md#reviews) |
| A file with only a new timestamp is not listed | Correctness: a review does not refresh the index | [What a review reads](docs/architecture.md#what-a-review-reads) |
| A default branch with no local copy is compared through `origin/<name>` | Correctness | [Review target](docs/architecture.md#review-target) |
| A tag with the name of the default branch is not taken for the branch, but with `--base main` git still takes the tag | Correctness | [Review target](docs/architecture.md#review-target) |
| With `--scope auto`, a review from a subfolder sees new files of the whole repo | Correctness | [Review target](docs/architecture.md#review-target) |
| A review from a subfolder works with a relative `GIT_WORK_TREE` | Correctness | [Environment variables](docs/configuration.md#environment-variables) |
| With `--scope auto`, an untracked git repo inside the repo is no change | Correctness | [Review target](docs/architecture.md#review-target) |
| `--base` and `--scope branch` do not read the working tree first | Correctness | [Review target](docs/architecture.md#review-target) |
| A review with no changes stops with an error and starts no Copilot | Correctness | [Review target](docs/architecture.md#review-target) |
| On macOS and Linux, a workspace's state folder and new job files are readable only by you. Links, and what the plugin cannot change, stay as they are | Security: they hold prompts and answers | [Folders](docs/configuration.md#folders) |
| A task's session name has no double quotes or control characters | Copilot: it refuses such a name | [One Copilot run](docs/architecture.md#one-copilot-run) |
| The plugin puts no untracked file in a review that is really outside the repo or in `.git` | Security | [What a review reads](docs/architecture.md#what-a-review-reads) |
| An untracked folder link or junction is shown once, with no files behind it. Copilot's own `view` tool can still open a file through it | Security | [What a review reads](docs/architecture.md#what-a-review-reads) |
| A review shows non-ASCII letters in file names as they are | Correctness | [What a review reads](docs/architecture.md#what-a-review-reads) |
| Non-ASCII letters, a tab or a newline in a name are no reason to skip an untracked file | Correctness | [What a review reads](docs/architecture.md#what-a-review-reads) |
| The status lines keep their leading and trailing white space | Correctness | [What a review reads](docs/architecture.md#what-a-review-reads) |
| The first line of the diff stat keeps its leading space | Correctness | [What a review reads](docs/architecture.md#what-a-review-reads) |
| The text of a new file that a review shows keeps the white space at its end | Correctness | [What a review reads](docs/architecture.md#what-a-review-reads) |
| A code block in a new file does not end the block around that file | Correctness | [What a review reads](docs/architecture.md#what-a-review-reads) |
| A review's `git` output has no colour codes | Correctness | [What a review reads](docs/architecture.md#what-a-review-reads) |
| The diff and the text of new files are in the prompt up to a limit on their size together, not on the number of files | Copilot: a review has no shell to run `git` | [Large changes](docs/architecture.md#large-changes) |
| Above that limit, both go to a folder of patches that Copilot reads | Copilot: a review has no shell to run `git` | [Large changes](docs/architecture.md#large-changes) |
| There, the text of new files is in parts that Copilot can read in one step, unless one file is too large for that | Copilot: it cuts or refuses a read of a large file | [Large changes](docs/architecture.md#large-changes) |
| Cancel also tries to delete that folder, once the job's processes have stopped | Security: it holds the diff | [Logs and state](docs/operations.md#logs-and-state) |
| A review keeps its result when that folder cannot be deleted | Correctness | [Logs and state](docs/operations.md#logs-and-state) |
| `/copilot:review` sends the diff with Copilot's `/review` | Copilot: a review has no shell to run `git` | [The answer](docs/architecture.md#the-answer) |
| When `/copilot:review` fails, its report and its summary say so first. The text that Copilot sent before is marked as raw | Correctness | [The answer](docs/architecture.md#the-answer) |
| A job's summary skips headings, labels and rules | Correctness | [Status and result](docs/operations.md#status-and-result) |
| The summary of a task that failed, or of a job that ended with an error, says so and gives the reason | Correctness | [Status and result](docs/operations.md#status-and-result) |
| A `\` before a `\|` stays right in the table of active jobs | Correctness | [Status and result](docs/operations.md#status-and-result) |
| When the job state cannot be read, `/copilot:status`, `/copilot:result`, `/copilot:cancel` and `/copilot:rescue` say so and give the reason | Correctness | [A message about the state lock](docs/operations.md#a-message-about-the-state-lock) |
| One job log that cannot be read does not end `/copilot:status` | Correctness | [Status and result](docs/operations.md#status-and-result) |
| In `/copilot:adversarial-review`, the answer schema is in the prompt | Copilot: it has no setting for an output schema | [The answer](docs/architecture.md#the-answer) |
| The plugin checks that answer against the schema | Copilot: it has no setting for an output schema | [The answer](docs/architecture.md#the-answer) |
| It asks once more when that answer is missing | Correctness | [The answer](docs/architecture.md#the-answer) |
| The JSON of that answer can stand inside one code fence with text around it | Copilot: it has no setting for an output schema | [The answer](docs/architecture.md#the-answer) |
| In `/copilot:adversarial-review`, only an answer in Copilot's last turn counts | Correctness | [The answer](docs/architecture.md#the-answer) |
| Without such an answer, that review fails and shows no earlier message as the result | Correctness | [The answer](docs/architecture.md#the-answer) |
| Each review leaves a session, in the plugin's own Copilot folder | Copilot: it keeps every session | [Clean up](docs/operations.md#clean-up) |
| With no plugin data folder, the state is in your home folder, not in the shared temp folder | Security: another user could make that folder first | [Folders](docs/configuration.md#folders) |
| A folder has one job list, whatever name you open it by | Correctness | [Logs and state](docs/operations.md#logs-and-state) |
| Two processes can save the job state at the same time | Correctness | [Logs and state](docs/operations.md#logs-and-state) |
| The state needs a volume with hard links, and on Windows a save on a volume without them ends with a clear error | Correctness, platform | [Logs and state](docs/operations.md#logs-and-state) |
| Files of a removed job that cannot be deleted are tried again later | Security: they can hold prompts, answers and code | [Logs and state](docs/operations.md#logs-and-state) |
| Cancel ends a process that ignores the stop signal | Correctness | [Cancel](docs/operations.md#cancel) |
| Cancel ends a process that leads no process group | Correctness, platform | [Cancel](docs/operations.md#cancel) |
| A cancelled job, or one of a closed session, never starts again | Correctness | [Job states](docs/operations.md#job-states) |
| Only a `--write` task shows a `copilot --resume` command | Copilot: read-only sessions are in the plugin's own Copilot folder | [Resume a task](docs/operations.md#resume-a-task) |
| Setup refuses a Copilot CLI that is too old | Copilot: with no schema, only tested versions are safe | [Supported Copilot versions](docs/configuration.md#supported-copilot-versions) |
| Your own model provider comes from environment variables | Copilot: it reads its provider from there | [Your own model provider (BYOK)](docs/configuration.md#your-own-model-provider-byok) |
| Setup also gives the login steps for a blocked browser and for a system with no credential store | Platform | [Log in](docs/configuration.md#log-in) |
| Setup checks the login with one small prompt | Copilot: it has no other way to report a login | [Log in](docs/configuration.md#log-in) |
| Read-only runs use the plugin's own Copilot folder, with no hooks, MCP servers or approvals of yours or of the repo | Security | [Permission profiles](docs/configuration.md#permission-profiles) |
| A read-only run that starts any other tool is stopped | Security | [Permission profiles](docs/configuration.md#permission-profiles) |
| `COPILOT_ALLOW_ALL` never reaches Copilot, and `RIPGREP_CONFIG_PATH` does not reach a read-only run | Security | [Permission profiles](docs/configuration.md#permission-profiles) |
| The names of your logged-in accounts, never a token, are copied into the plugin's own Copilot folder | Copilot: some versions find a login only through them | [Permission profiles](docs/configuration.md#permission-profiles) |
| Read-only runs cannot open a folder named `.git`. A git folder with another name is not covered | Security: `.git/config` can hold a token | [Permission profiles](docs/configuration.md#permission-profiles) |
| A helper command that a signal stops counts as failed | Correctness | [Starting and stopping programs](docs/architecture.md#starting-and-stopping-programs) |
| A companion that is stopped first stops its Copilot | Correctness | [Starting and stopping programs](docs/architecture.md#starting-and-stopping-programs) |
| There is no `spark` model name | Copilot: it has no such model | [Tasks and background jobs](docs/architecture.md#tasks-and-background-jobs) |
| The argument hints name every option that you can use | Correctness | [Tasks and background jobs](docs/architecture.md#tasks-and-background-jobs) |
| `--resume` continues only a task of the same mode | Copilot: each mode has its sessions in another folder | [Resume a task](docs/operations.md#resume-a-task) |
| `--resume` looks in the plugin's own job records | Copilot: it has no list of sessions to ask for | [Tasks and background jobs](docs/architecture.md#tasks-and-background-jobs) |
| A `--write` task runs in Copilot's sandbox, which is wider than that of Codex. **Where your system cannot run the sandbox, its shell commands can run with your full rights** | Copilot | [Permission profiles](docs/configuration.md#permission-profiles) |
| Cancel cannot interrupt a turn, so it stops the processes | Copilot: it has no interrupt for another process | [Cancel](docs/operations.md#cancel) |
| `turnInterruptAttempted` and `turnInterrupted` in the JSON output are always `false` | Copilot: it has no interrupt for another process | [Cancel](docs/operations.md#cancel) |
| A `--cwd` folder that does not exist is an error | Correctness: a task could run in the repo around it | [Subcommands and flags](docs/companion-cli.md#subcommands-and-flags) |
| `--timeout-ms 0` looks once and does not wait | Correctness | [Status and result](docs/operations.md#status-and-result) |
| Cancel marks the job first and then stops its processes | Correctness | [Cancel](docs/operations.md#cancel) |
| Cancel stops Copilot itself too, not only the companion, so it also stops a Copilot whose companion was killed | Correctness | [Cancel](docs/operations.md#cancel) |
| When a job's own companion or Copilot could not be stopped, the job keeps its process id, so you can cancel again | Correctness | [Cancel](docs/operations.md#cancel) |
| On Windows, a child process can be left that no cancel can reach. Cancel names it, and you end it by hand | Correctness, platform | [Cancel](docs/operations.md#cancel) |
| Cancel stops the processes also when the job file cannot be written | Correctness | [Logs and state](docs/operations.md#logs-and-state) |
| A process id that now belongs to another program is not stopped | Correctness | [Cancel](docs/operations.md#cancel) |
| After a failed `taskkill`, only a process that still runs counts as a failed stop | Correctness, platform | [Cancel](docs/operations.md#cancel) |
| Cancel works on a Windows in any language | Correctness, platform | [Cancel](docs/operations.md#cancel) |
| Each `taskkill` has a time limit | Correctness, platform | [Cancel](docs/operations.md#cancel) |
| A background job is recorded before its worker starts | Correctness | [Tasks and background jobs](docs/architecture.md#tasks-and-background-jobs) |
| A worker that cannot start, or that stops early, marks its job failed | Correctness | [Tasks and background jobs](docs/architecture.md#tasks-and-background-jobs) |
| A launch that fails before the job is in the list removes its files, except one that cannot be deleted | Security: the job file holds the request | [Tasks and background jobs](docs/architecture.md#tasks-and-background-jobs) |
| A task that fails after its answer shows the answer and the reason | Correctness | [Job states](docs/operations.md#job-states) |
| `/copilot:cancel` with the id of a finished job says so | Correctness | [Status and result](docs/operations.md#status-and-result) |
| `/copilot:result` matches an id against every job | Correctness | [Status and result](docs/operations.md#status-and-result) |
| Every rule of the rescue skill runs a new review, diagnosis or research without edits read-only | Correctness | [Tasks and background jobs](docs/architecture.md#tasks-and-background-jobs) |
| The rescue subagent returns the error of a failed call | Correctness | [Tasks and background jobs](docs/architecture.md#tasks-and-background-jobs) |
| A run that fails for a missing login names `/copilot:setup` | Correctness | [Status and result](docs/operations.md#status-and-result) |
| The review gate gives the reason of a failed run, from `failureMessage` in the JSON output of a task | Correctness | [Status and result](docs/operations.md#status-and-result) |
| State and job files are replaced in one step | Correctness | [Logs and state](docs/operations.md#logs-and-state) |
| A rename or read of these files that fails on Windows is tried again | Correctness, platform | [Logs and state](docs/operations.md#logs-and-state) |
| A run goes on when its progress cannot be written to the log | Correctness | [Logs and state](docs/operations.md#logs-and-state) |
| A finished job gets its final status, also when its job file cannot be written | Correctness | [Logs and state](docs/operations.md#logs-and-state) |
| The review gate's prompt holds the diff, or names the folder of patches | Copilot: a review has no shell to run `git` | [Hooks](docs/architecture.md#hooks) |
| The review gate sends its prompt on stdin | Platform: a Windows command line has a length limit | [Hooks](docs/architecture.md#hooks) |
| The review gate stops its review before the hook's own time limit, and the job is marked cancelled. The hook also ends when the review cannot be stopped | Correctness | [Review gate](docs/operations.md#review-gate) |
| When the gate is on and its review cannot run, the stop is blocked. A Copilot that is missing, too old or cannot be checked gives only a note, as in Codex | Correctness | [Hooks](docs/architecture.md#hooks) |
| When `git` fails, the nearest folder with `.git` is the workspace | Correctness | [Hooks](docs/architecture.md#hooks) |
| `--resume` never continues the review gate's session | Correctness | [Job states](docs/operations.md#job-states) |
| A later gate tries to delete the patch folder that a killed gate left | Security: it holds the diff | [Review gate](docs/operations.md#review-gate) |
| The hook at the end of a Claude session only starts the cleanup, which goes on after the hook | Correctness: Claude Code gives these hooks 1.5 seconds | [End of a Claude session](docs/operations.md#end-of-a-claude-session) |
| The end of a Claude session first closes the session, so no job starts for it later | Correctness | [End of a Claude session](docs/operations.md#end-of-a-claude-session) |
| The stops of all its jobs share one time limit | Correctness | [End of a Claude session](docs/operations.md#end-of-a-claude-session) |
| On Windows, these stops run at the same time | Platform: each one takes about a second | [End of a Claude session](docs/operations.md#end-of-a-claude-session) |
| A job that starts in the meantime stays | Correctness | [End of a Claude session](docs/operations.md#end-of-a-claude-session) |
| A job that could not be stopped stays | Correctness | [End of a Claude session](docs/operations.md#end-of-a-claude-session) |
| A `git` that does not answer does not stop the end of a session. With `core.worktree` or `GIT_DIR`, the jobs can then be missed | Correctness | [End of a Claude session](docs/operations.md#end-of-a-claude-session) |
| Stdin is read in a way that waits for more data | Correctness, platform | [Starting and stopping programs](docs/architecture.md#starting-and-stopping-programs) |
| When the job state cannot be read at a stop, the gate gives a note and lets Claude stop | Correctness | [Hooks](docs/architecture.md#hooks) |
| The session start hook exports no transcript path | Copilot: there is no `/copilot:transfer` | [Hooks](docs/architecture.md#hooks) |
| The session start hook writes each variable once to the env file | Correctness | [Hooks](docs/architecture.md#hooks) |
| The plugin data folder is exported under a name of its own | Correctness: both plugins can be installed | [Folders](docs/configuration.md#folders) |
| `--name=value` keeps every `=` in the value | Correctness | [Command text](docs/architecture.md#command-text) |
| The request keeps its backslashes and quotes | Correctness | [Command text](docs/architecture.md#command-text) |
| Options count only before the request | Correctness | [Command text](docs/architecture.md#command-text) |
| The typed text goes to the plugin on stdin | Security: the shell cannot run a part of it | [Command text](docs/architecture.md#command-text) |
| A hook refuses typed text that would end that input early. When the hook does not run, only the permission check of Claude Code is left | Security | [Command text](docs/architecture.md#command-text) |

## Development

Start with [CONTRIBUTING.md](CONTRIBUTING.md). See [docs/development.md](docs/development.md) for the workflow,
[docs/conventions.md](docs/conventions.md) for the rules and
[docs/architecture.md](docs/architecture.md) for the code. The project rules are in the
[constitution](.specify/memory/constitution.md).

## License

Apache-2.0. The plugin is based on codex-plugin-cc by OpenAI, also Apache-2.0. See
[LICENSE](LICENSE) and [NOTICE](NOTICE). [UPSTREAM.md](UPSTREAM.md) records the upstream commit that
was last checked.
