---
description: Cancel an active background Copilot job in this repository
argument-hint: '[job-id] [--json] [--cwd|-C <folder>]'
disable-model-invocation: true
allowed-tools: Bash(node:*)
shell: bash
---

```!
node "${CLAUDE_PLUGIN_ROOT}/scripts/copilot-companion.mjs" cancel --args-stdin <<'COPILOT_ARGUMENTS'
$ARGUMENTS
COPILOT_ARGUMENTS
```
