---
description: Run a Copilot review that challenges the implementation approach and design choices
argument-hint: '[--wait|--background] [--json] [--model|-m <model>] [--cwd|-C <folder>] [--base <ref>] [--scope auto|working-tree|branch] [focus ...]'
disable-model-invocation: true
allowed-tools: Read, Glob, Grep, Bash(node:*), Bash(git:*), AskUserQuestion
---

Run an adversarial Copilot review through the shared plugin runtime.
Position it as a challenge review that questions the chosen implementation, design choices, tradeoffs, and assumptions.
It is not just a stricter pass over implementation defects.

Raw slash-command arguments:
`$ARGUMENTS`

Core constraint:
- This command is review-only.
- Do not fix issues, apply patches, or suggest that you are about to make changes.
- Your only job is to run the review and return Copilot's output verbatim to the user.
- Keep the framing focused on whether the current approach is the right one, what assumptions it depends on, and where the design could fail under real-world conditions.

Execution mode rules:
- An option counts only at the start of the raw arguments, before the text. An option word inside the text is part of the text: keep it there. The rules below mean only an option at the start, also for `--base` and `--scope` in the size estimate. The options of this command are `--wait`, `--background` and `--json`, and with a value `--base`, `--scope`, `--model` (`-m`) and `--cwd` (`-C`). The first word that is not an option of this command starts the text, so options after it are text too.
- If the raw arguments include `--wait`, do not ask. Run in the foreground.
- If the raw arguments include `--background`, do not ask. Run in a Claude background task.
- Otherwise, estimate the review size before asking:
  - With `--cwd` or `-C`, run none of the git commands below: they look only at the current folder. Skip the size check and take the size as unclear.
  - For working-tree review, start with `git --no-optional-locks --no-lazy-fetch -c core.fsmonitor=false -c diff.autoRefreshIndex=false status --short --untracked-files=all`.
  - For working-tree review, also inspect both `git --no-optional-locks --no-lazy-fetch -c core.fsmonitor=false -c diff.autoRefreshIndex=false diff --shortstat --no-textconv --cached` and `git --no-optional-locks --no-lazy-fetch -c core.fsmonitor=false -c diff.autoRefreshIndex=false diff --shortstat --no-textconv`.
  - For base-branch review, use `git --no-optional-locks --no-lazy-fetch -c core.fsmonitor=false -c diff.autoRefreshIndex=false diff --shortstat --no-textconv '<base>...HEAD'`. With no `--base`, use the full name of the default branch as the base: `refs/heads/<name>`, or `refs/remotes/origin/<name>` when there is no local branch of that name. A tag can have the same short name, and git takes the tag first. Keep the single quotes. If the base holds a single quote or starts with `-`, do not run this command: skip the size check and take the size as unclear. The review itself still gets the base.
  - Use these git options as written. They stop git from writing `.git/index`, from starting a `core.fsmonitor` hook or a `textconv` program, and from fetching missing objects, which can start a program too. Clean filters, such as Git LFS, still run. When git refuses an option or one of these commands fails, take the size as unclear and run no other git command for it.
  - Treat untracked files or directories as reviewable work for auto or working-tree review even when the `--shortstat` output is empty.
  - With scope `auto` (the default), an untracked folder that is a git repo of its own does not count as a change. The status shows its name with `/` at the end, also inside the quotes that git puts around some names. When the status shows only such folders, the review can take the branch: size the base-branch review too, and use the larger size.
  - Only conclude there is nothing to review when the relevant scope is actually empty.
  - Recommend waiting only when the scoped review is clearly tiny, roughly 1-2 files total and no sign of a broader directory-sized change.
  - In every other case, including unclear size, recommend background.
  - When in doubt, run the review instead of declaring that there is nothing to review.
- Then use `AskUserQuestion` exactly once with two options, putting the recommended option first and suffixing its label with `(Recommended)`:
  - `Wait for results`
  - `Run in background`

Argument handling:
- Preserve the user's arguments exactly.
- Keep the command in the form below, with `COPILOT_ARGUMENTS` in its quotes and alone on its last line. Then the shell reads the arguments only as text. If a line of the arguments is `COPILOT_ARGUMENTS`, use another end word, in both places, that is no line of the arguments.
- Do not strip `--wait` or `--background` yourself.
- Do not weaken the adversarial framing or rewrite the user's focus text.
- The companion script parses `--wait` and `--background`, but Claude Code's `Bash(..., run_in_background: true)` is what actually detaches the run.
- `/copilot:adversarial-review` uses the same review target selection as `/copilot:review`.
- It supports working-tree review, branch review, and `--base <ref>`.
- It does not support `--scope staged` or `--scope unstaged`.
- Unlike `/copilot:review`, it can still take extra focus text after the flags.

Foreground flow:
- Run:
```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/copilot-companion.mjs" adversarial-review --args-stdin <<'COPILOT_ARGUMENTS'
$ARGUMENTS
COPILOT_ARGUMENTS
```
- Return the command stdout verbatim, exactly as-is.
- If the command fails with no stdout, return its error text from stderr verbatim, and say that there is no review result.
- Do not paraphrase, summarize, or add commentary before or after it.
- Do not fix any issues mentioned in the review output.

Background flow:
- Launch the review with `Bash` in the background. The command is the same as in the foreground flow, with `run_in_background: true`:
```typescript
Bash({
  command: <the command of the foreground flow>,
  description: "Copilot adversarial review",
  run_in_background: true
})
```
- Do not call `BashOutput` or wait for completion in this turn.
- After launching the command, tell the user: "Copilot adversarial review started in the background. Check `/copilot:status` for progress."
- With `--cwd` or `-C`, name the same folder in that message, for example `/copilot:status --cwd <folder>`, because the job belongs to that folder.
- When the background command later fails with no stdout, return its error text from stderr verbatim, and say that there is no review result.
