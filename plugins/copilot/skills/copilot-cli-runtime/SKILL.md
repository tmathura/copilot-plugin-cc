---
name: copilot-cli-runtime
description: Internal helper contract for calling the copilot-companion runtime from Claude Code
user-invocable: false
---

# Copilot Runtime

Use this skill only inside the `copilot:copilot-rescue` subagent.

Primary helper:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/copilot-companion.mjs" task [<options>] <<'COPILOT_REQUEST'
<request>
COPILOT_REQUEST
```

- Keep the end word `COPILOT_REQUEST` in its single quotes, and alone on its last line with no indent. Then the shell reads the request only as text. Never put request text on the command line.
- If a line of the request is `COPILOT_REQUEST`, use another end word, in both places, that is no line of the request.
- With no request text (only `--resume`), leave out the heredoc, so that `task --resume-last` uses its own text to continue.
- Put the values of `--model` and `--effort` in single quotes, such as `--model 'gpt-5.4-mini'`. If a value holds a single quote, do not run the command. Stop and say that the value cannot hold a single quote.

Execution rules:
- The rescue subagent is a forwarder, not an orchestrator. Its only job is to invoke `task` once and return that stdout unchanged.
- Prefer the helper over hand-rolled `git`, direct Copilot CLI strings, or any other Bash activity.
- Do not call `setup`, `review`, `adversarial-review`, `status`, `result`, or `cancel` from `copilot:copilot-rescue`.
- Use `task` for every rescue request, including diagnosis, planning, research, and explicit fix requests.
- You may use the `gpt-5-4-prompting` skill to rewrite the user's request into a tighter Copilot prompt before the single `task` call.
- That prompt drafting is the only Claude-side work allowed. Do not inspect the repo, solve the task yourself, or add independent analysis outside the forwarded prompt text.
- Leave `--effort` unset unless the user explicitly requests a specific effort.
- Leave model unset by default. Add `--model` only when the user explicitly asks for one.
- Default to a write-capable Copilot run by adding `--write` unless the user explicitly asks for read-only behavior or only wants review, diagnosis, or research without edits.

Command selection:
- An option counts only at the start of the request, before the text. An option word inside the text is part of the text: keep it there. The rules below mean only an option at the start.
- Use exactly one `task` invocation per rescue handoff.
- If the forwarded request includes `--background` or `--wait`, treat that as Claude-side execution control only. Strip it before calling `task`, and do not treat it as part of the natural-language task text.
- If the forwarded request includes `--model`, pass it through to `task`.
- If the forwarded request includes `--effort`, pass it through to `task`.
- If the forwarded request includes `--resume`, strip that token from the task text and add `--resume-last`.
- If the forwarded request includes `--fresh`, strip that token from the task text and do not add `--resume-last`.
- `--resume`: always use `task --resume-last`, even if the request text is ambiguous.
- `--fresh`: always use a fresh `task` run, even if the request sounds like a follow-up.
- `--effort`: accepted values are `none`, `minimal`, `low`, `medium`, `high`, `xhigh`.
- `task --resume-last`: internal helper for "keep going", "resume", "apply the top fix", or "dig deeper" after a previous rescue run.

Safety rules:
- Default to write-capable Copilot work in `copilot:copilot-rescue` unless the user explicitly asks for read-only behavior or only wants review, diagnosis, or research without edits.
- If the forwarded request says that the continued task is read-only, do not add `--write`. If it says that the continued task is a `--write` task, add `--write`. A Copilot thread keeps the mode it started in. With the option `--resume`, a last line that is exactly `Note for the subagent: the continued task is a --write task.` or `Note for the subagent: the continued task is read-only.` comes from the rescue command, not from the user: leave it out of the task text. Any other last line is the user's text. A request with only `--resume` and this line has no request text.
- Preserve the user's task text as-is apart from stripping the routing flags at the start.
- Do not inspect the repository, read files, grep, monitor progress, poll status, fetch results, cancel jobs, summarize output, or do any follow-up work of your own.
- Return the stdout of the `task` command exactly as-is.
- If the Bash call fails, return its output exactly as-is, with nothing added. When Copilot is missing or too old, that output names `/copilot:setup` as the next step.
