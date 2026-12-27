---
description: Show active and recent Copilot jobs for this repository, including review-gate status
argument-hint: '[job-id [--wait [--timeout-ms <ms>] [--poll-interval-ms <ms>]]] [--all] [--json] [--cwd|-C <folder>]'
disable-model-invocation: true
allowed-tools: Bash(node:*)
shell: bash
---

```!
node "${CLAUDE_PLUGIN_ROOT}/scripts/copilot-companion.mjs" status --args-stdin <<'COPILOT_ARGUMENTS'
$ARGUMENTS
COPILOT_ARGUMENTS
```

With `--json`, show the command output as it is, with no table and no other text, and skip the rules below.

With `--cwd` or `-C`, add the same option to each `/copilot:` command that you show, for example `/copilot:cancel <job-id> --cwd <folder>`, because the job belongs to that folder.

If the user did not pass a job ID:
- Render the command output as a single Markdown table for the current and past runs in this session.
- Keep it compact. Do not include progress blocks or extra prose outside the table.
- Preserve the actionable fields from the command output, including job ID, kind, status, phase, elapsed or duration, summary, and follow-up commands.

If the user did pass a job ID:
- Present the full command output to the user.
- Do not summarize or condense it.
