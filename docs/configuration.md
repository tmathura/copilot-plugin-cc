# Configuration

How to install and log in to the Copilot CLI for this plugin, and what the plugin sets when it runs
Copilot. Run `/copilot:setup` to check your setup.

## Supported Copilot versions

- [Requirements](../README.md#requirements) in the README gives the oldest version that the plugin supports.
  Copilot publishes no schema for its JSON output, so the plugin supports only versions that it was tested
  with, and later ones. The first tests ran on that version and on the one after it.
- Setup reads the version with `copilot --no-auto-update --version`. Every run also passes
  `--no-auto-update`, so the version that setup checked is the version that runs. A bare
  `copilot --version` can report a newer build from Copilot's update cache.
- Setup refuses an older version and tells you to update. It stops the version check after 30
  seconds.

## Install

```bash
npm install -g @github/copilot
```

The Copilot CLI needs Node.js 22 or later. A WinGet install also works: the plugin finds
`copilot.exe` on the `PATH`.

`/copilot:setup` offers to run the npm command for you when Copilot is missing and npm is available.

## Log in

Copilot finds a login in one of these places:

- A login from `copilot login` (or `/login` in an interactive session). The token is kept in the
  system credential store. Copilot also writes the names of the logged-in accounts (`host` and
  `login`) in `config.json` in your own Copilot folder (`~/.copilot`, or `$COPILOT_HOME`), and some
  Copilot versions find the token only through these names. So before each review, read-only task
  and login check, the plugin copies these names into its own Copilot folder (see "Permission
  profiles"). It copies only the `host` and `login` of each account, never a token or another
  field. When your file has no names, the plugin removes them from its copy, so a logout or an
  account switch counts at the next run.
- The GitHub CLI login from `gh auth login`.
- A token variable. Copilot reads `COPILOT_GITHUB_TOKEN`, then `GH_TOKEN`, then `GITHUB_TOKEN`. Use a
  fine-grained token with the "Copilot Requests" permission. Classic `ghp_` tokens do not work.

Setup checks the login with one small read-only prompt. Each `/copilot:setup` therefore counts as
one request toward your Copilot usage, unless you use your own model provider (see below), which
skips the check. Copilot has no other way to report a login. Codex reads the account from its app server.
The check stops after 60 seconds. When a token variable is set, the report names
the variable, never its value. It cannot tell you that Copilot used the token: Copilot uses a stored
login instead when the token is not valid.

If setup says "not logged in", run `!copilot login` in Claude Code. If the browser flow is blocked,
use `!copilot login --device-code`.

### Systems without a credential store

When `copilot login` finds no credential store, it asks "System keychain unavailable. Store token
in plaintext config file? (y/N)". On yes, it saves the token in `config.json` in your own Copilot
folder (`~/.copilot`). Reviews and read-only tasks run with the plugin's own Copilot folder (see
"Permission profiles"), and the plugin never copies a token there, so they cannot use that login.
If `copilot login` asked you this, set `COPILOT_GITHUB_TOKEN` in the environment that starts Claude
Code instead. The plugin cannot see where Copilot kept the token, so setup gives this step with
every "not logged in".

### Your own model provider (BYOK)

When `COPILOT_PROVIDER_BASE_URL` is set, Copilot uses that provider and needs no GitHub login.
`COPILOT_PROVIDER_TYPE` names the provider type: `openai` (the default), `azure` or `anthropic`.
Setup then counts Copilot as ready without a login check. See `copilot help providers` for the
other `COPILOT_PROVIDER_*` variables. Codex reads its provider from its config file.

## Permission profiles

The plugin starts `copilot --output-format json` once for each run, with the prompt on stdin and
never through a shell. Each run passes `--no-ask-user`, `--no-auto-update` and
`--secret-env-vars=GH_TOKEN,COPILOT_PROVIDER_API_KEY,COPILOT_PROVIDER_BEARER_TOKEN`. The plugin
removes `COPILOT_ALLOW_ALL`, `GITHUB_COPILOT_PROMPT_MODE_REPO_HOOKS`,
`GITHUB_COPILOT_PROMPT_MODE_WORKSPACE_MCP` and `GITHUB_COPILOT_PROMPT_MODE_EXTENSIONS` from Copilot's
environment. For a read-only run it also removes `RIPGREP_CONFIG_PATH`, because a ripgrep config file
can make a text search run a program.

| Profile | Used by | Copilot tools | Copilot folder (`COPILOT_HOME`) |
| --- | --- | --- | --- |
| Read-only | reviews, the review gate, the login check, tasks without `--write` | `view`, `glob` and `grep` (`rg` for some models) only, and `--deny-tool=write,shell,memory`, `--deny-tool=read(.[gG][iI][tT])` and `--deny-tool=read(.[gG][iI][tT]/**)` | the plugin's own folder |
| Write | tasks with `--write` | the read-only tools, `create`, `edit`, `apply_patch` and the shell (`bash`, or `powershell` on Windows); `--allow-tool=write,shell`, `--deny-tool=shell(git push)` and `--sandbox` | your own folder |

- The plugin's own Copilot folder has no trusted folders, hooks, saved approvals or MCP servers of
  yours. So the hooks and MCP servers of the repo under review do not start. Codex uses its read-only
  sandbox mode for a review.
- From your own Copilot folder, the plugin copies only the names of the logged-in accounts into
  its `config.json` (see "Log in"), and keeps the other keys that Copilot wrote there. On macOS and
  Linux the plugin writes that file readable only by you. A write run does not change it.
- Copilot has one text search tool, which it shows to some models as `grep` and to others as `rg`. The
  plugin passes `grep` in `--available-tools`, which covers both names, and accepts both.
- If Copilot starts any other tool in a read-only run, the plugin stops the run and reports the tool.
- The two `read` rules keep Copilot's read tools out of each folder or file named `.git`, because
  `.git/config` can hold a token in a remote URL. The brackets cover other spellings, such as `.GIT`,
  which open the same folder on a disk that ignores case. Copilot refuses the call and the run goes on.
  That was checked with the real Copilot CLI on Windows only. Codex has no such rule in its plugin, because
  its reviews run in Codex's own sandbox. These limits stay:
  - A `--write` task can still read `.git`. It has a shell, so the rules would not stop it.
  - The rules go by the name `.git`. They do not cover a bare repo, or a git folder with another name
    (`git init --separate-git-dir`).
  - The rules stop new reads only. If a read-only session from a plugin version before 1.0.31 has
    already read `.git`, it can still quote it when you resume it. Start a new task instead.
  - Copilot's read tools cannot read a repo that itself lies below a folder named `.git`.
- Copilot cannot start its own subagents in a run, because its `task` tool is not in any permission profile.
  Codex can, and the plugin reports their progress.
- A `--write` task runs shell commands in Copilot's sandbox (`--sandbox`). The sandbox lets commands write
  in the working folder, the temp folder and your user folder, so it is wider than Codex's
  `workspace-write`. Where your system cannot run the sandbox, Copilot either refuses shell commands
  (Copilot 1.0.94 on Windows 11 23H2: "Windows sandboxing requires BaseContainer") or, as its docs say, runs
  them with your full rights. The plugin cannot detect which.
- The plugin never passes `--allow-all-tools`, `--allow-all`, `--yolo` or `--allow-all-paths`.

## Folders

| What | Where |
| --- | --- |
| Job state and logs | `<plugin data>/state`, or `~/.copilot-companion/state` without it |
| The plugin's Copilot folder | `<plugin data>/copilot-home`, or `~/.copilot-companion/copilot-home` without it |
| The working folder of the login check | `<plugin data>`, or `~/.copilot-companion` without it |

`<plugin data>` is the folder that Claude Code gives the plugin in `CLAUDE_PLUGIN_DATA`. The hooks
read it from there. The plugin's session start hook passes it to the commands as
`COPILOT_COMPANION_PLUGIN_DATA`, which the commands read first, because other plugins, such as the
Codex plugin, export their own `CLAUDE_PLUGIN_DATA` to the same shell. So in a shell inside Claude
Code, `$CLAUDE_PLUGIN_DATA` can name another plugin's folder. Without a name of its own, one plugin's
commands would use the other plugin's jobs and review gate setting.

The fallback folders are in your home folder, never in the shared temp folder. Codex uses that one, where
another user on the same computer could create the folder first and plant job records. On macOS and Linux,
`~/.copilot-companion` is readable only by you.

On macOS and Linux, with or without `CLAUDE_PLUGIN_DATA`, each workspace's state folder
(`state/<name>-<hash>`, named after the real name of the workspace folder, cut at 64 characters) and
its `jobs` folder are readable only by you, also when an older version made them; new job and log
files are too. The `state` folder above them is readable
only by you when the plugin creates it; the plugin does not change an existing one, nor
`<plugin data>` itself. A folder or log that the plugin cannot change, or that is a link, stays as
it is. When the workspace's state folder is a link or cannot be checked, its `jobs` folder stays as
it is too. The job files hold your prompts and Copilot's answers. Codex makes them with the default mode, so
other users on a shared computer may read them, depending on the data folder.

## Environment variables

This is every variable that the plugin reads, sets or removes. The code is under `plugins/copilot/scripts/`.

| Variable | What the plugin does with it | Code |
| --- | --- | --- |
| `CLAUDE_PLUGIN_ROOT` | Claude Code sets it. The commands and hooks find the plugin's scripts with it | the files in `commands/`, `agents/` and `hooks/` |
| `CLAUDE_PLUGIN_DATA` | reads it as the plugin's data folder ([Folders](#folders)) | `resolvePluginDataDir` in `lib/state.mjs` |
| `COPILOT_COMPANION_PLUGIN_DATA` | the session start hook sets it, and the commands read it first ([Folders](#folders)) | `handleSessionStart` in `session-lifecycle-hook.mjs`, `resolvePluginDataDir` in `lib/state.mjs` |
| `CLAUDE_ENV_FILE` | the session start hook writes the two `COPILOT_COMPANION_*` exports for the commands in this file | `appendEnvVar` in `session-lifecycle-hook.mjs` |
| `COPILOT_COMPANION_SESSION_ID` | the session start hook sets it to the Claude session id, so each job belongs to a session | `handleSessionStart` in `session-lifecycle-hook.mjs`, `createJobRecord` in `lib/tracked-jobs.mjs` |
| `COPILOT_COMPANION_LAUNCHED_AT` | the review gate hook sets it for its companion: the time that counts as the companion's start | `runStopReview` in `stop-review-gate-hook.mjs`, `processStartedAtMs` in `lib/state.mjs` |
| `COPILOT_COMPANION_STOP_GATE_RUN_ID` | the review gate hook sets it, to find the job of its own run | `runStopReview` in `stop-review-gate-hook.mjs`, `createJobRecord` in `lib/tracked-jobs.mjs` |
| `CLAUDE_PROJECT_DIR` | the folder of the review gate when the hook input names none | `main` in `stop-review-gate-hook.mjs` |
| `GIT_DIR`, `GIT_WORK_TREE` | git reads them. The plugin looks whether they are set, because the nearest `.git` folder can then be the wrong one. A review gives git a relative `GIT_WORK_TREE` as the absolute path of the repo's root, because its git calls run there | `resolveWorkspaceRootWithin` in `lib/workspace.mjs`; `isOutsideGit` in `stop-review-gate-hook.mjs` (`GIT_DIR` only); `workTreeEnv` in `lib/git.mjs` (`GIT_WORK_TREE` only) |
| `GIT_NO_LAZY_FETCH`, `GIT_ALLOW_PROTOCOL` | sets them for each git call, so that git fetches nothing ([What a review reads](architecture.md#what-a-review-reads)) | `gitEnv` in `lib/git.mjs` |
| `GIT_LITERAL_PATHSPECS`, `GIT_GLOB_PATHSPECS`, `GIT_NOGLOB_PATHSPECS` | sets them to `0` for git when it lists the new files of the whole repo, because a value of yours can change what `:/` means | `getWorkingTreeState` in `lib/git.mjs` |
| `NoDefaultCurrentDirectoryInExePath` | sets it on Windows, so that no program of the working folder starts in place of `git` or `taskkill` | `lib/process.mjs` |
| `SystemRoot`, `PSModulePath`, `LC_ALL`, `TZ` | for the check of a process id. On Windows it finds PowerShell with `SystemRoot` and sets `PSModulePath` for it. On macOS it sets `LC_ALL` and `TZ` for `ps` | `startTimeCommand` in `lib/process.mjs` |
| `PATH` | finds `copilot` | `resolveLauncher` in `lib/process.mjs` |
| `COPILOT_HOME` | reads your own Copilot folder from it, and sets it to the plugin's folder for a read-only run ([Permission profiles](#permission-profiles)) | `buildCopilotEnv`, `copyLoggedInAccounts` in `lib/copilot.mjs` |
| `COPILOT_GITHUB_TOKEN`, `GH_TOKEN`, `GITHUB_TOKEN` | Copilot reads them. Setup names the one that is set ([Log in](#log-in)) | `getCopilotAuthStatus` in `lib/copilot.mjs` |
| `COPILOT_PROVIDER_BASE_URL`, `COPILOT_PROVIDER_TYPE` | your own model provider ([BYOK](#your-own-model-provider-byok)) | `getCopilotAuthStatus` in `lib/copilot.mjs` |
| `COPILOT_PROVIDER_API_KEY`, `COPILOT_PROVIDER_BEARER_TOKEN` | names them, and `GH_TOKEN`, to Copilot as secrets ([Permission profiles](#permission-profiles)) | `SECRET_ENV_VARS` in `lib/copilot.mjs` |
| `COPILOT_ALLOW_ALL`, `GITHUB_COPILOT_PROMPT_MODE_EXTENSIONS`, `GITHUB_COPILOT_PROMPT_MODE_REPO_HOOKS`, `GITHUB_COPILOT_PROMPT_MODE_WORKSPACE_MCP` | removes them for each run ([Permission profiles](#permission-profiles)) | `SCRUBBED_ENV_VARS` in `lib/copilot.mjs` |
| `RIPGREP_CONFIG_PATH` | removes it for a read-only run ([Permission profiles](#permission-profiles)) | `buildCopilotEnv` in `lib/copilot.mjs` |

## Model and effort

`/copilot:rescue` accepts `--model <model>` and `--effort <level>`. `/copilot:review` and
`/copilot:adversarial-review` accept `--model <model>` only. The plugin passes them to
Copilot as `--model=<model>` and `--reasoning-effort=<level>`. The levels are `none`, `minimal`,
`low`, `medium`, `high` and `xhigh`. Without them, Copilot uses its own default.
