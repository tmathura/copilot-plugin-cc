---
description: Show the stored final output for a finished Copilot job in this repository
argument-hint: '[job-id] [--json] [--cwd|-C <folder>]'
disable-model-invocation: true
allowed-tools: Bash(node:*)
shell: bash
---

```!
node "${CLAUDE_PLUGIN_ROOT}/scripts/copilot-companion.mjs" result --args-stdin <<'COPILOT_ARGUMENTS'
$ARGUMENTS
COPILOT_ARGUMENTS
```

Present the full command output to the user. Do not summarize or condense it. Preserve all details including:
- Job ID and status
- The complete result payload, including verdict, summary, findings, details, artifacts, and next steps
- File paths and line numbers exactly as reported
- Any error messages or parse errors
- Follow-up commands such as `/copilot:status <id>` and `/copilot:review`. With `--cwd` or `-C`, and no `--json`, add the same option to each `/copilot:` command, because the job belongs to that folder.
