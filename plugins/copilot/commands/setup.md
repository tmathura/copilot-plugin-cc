---
description: Check whether the local Copilot CLI is ready and optionally toggle the stop-time review gate
argument-hint: '[--enable-review-gate|--disable-review-gate] [--json] [--cwd|-C <folder>]'
allowed-tools: Bash(node:*), Bash(npm:*), AskUserQuestion
---

Raw slash-command arguments:
`$ARGUMENTS`

Run:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/copilot-companion.mjs" setup --json --args-stdin <<'COPILOT_ARGUMENTS'
$ARGUMENTS
COPILOT_ARGUMENTS
```

Keep both `setup` commands of this file in this form, with `COPILOT_ARGUMENTS` in its quotes and alone on its last line. Then the shell reads the arguments only as text. If a line of the arguments is `COPILOT_ARGUMENTS`, use another end word, in both places, that is no line of the arguments.

If the result says Copilot is missing (`copilot.missing` is `true`) and npm is available:
- Use `AskUserQuestion` exactly once to ask whether Claude should install Copilot now.
- Put the install option first and suffix it with `(Recommended)`.
- Use these two options:
  - `Install Copilot (Recommended)`
  - `Skip for now`
- If the user chooses install, run:

```bash
npm install -g @github/copilot
```

- Then rerun:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/copilot-companion.mjs" setup --json --args-stdin <<'COPILOT_ARGUMENTS'
$ARGUMENTS
COPILOT_ARGUMENTS
```

If Copilot is already installed, even in an unsupported version, or npm is unavailable:
- Do not ask about installation. The setup output gives the next step.

Output rules:
- With `--json` in the raw arguments, show the final setup output as it is.
- With `--cwd` or `-C`, and no `--json`, add the same option to each `/copilot:setup` command that you show, because the review gate setting belongs to that folder.
- Present the final setup output to the user.
- If installation was skipped, present the original setup output.
- If Copilot is installed but not authenticated, preserve the guidance to run `!copilot login` and to set `COPILOT_GITHUB_TOKEN` when `copilot login` stored the token in a plaintext config file.
