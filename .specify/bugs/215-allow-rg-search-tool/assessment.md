# Bug Assessment: a read-only Copilot run stops when Copilot searches text

- **Slug**: 215-allow-rg-search-tool
- **Created**: 2026-12-24
- **Source**: pasted text (issue #215, with probes of Copilot CLI 1.0.93 and 1.0.122 made on 2026-12-24)
- **Verdict**: valid
- **Severity**: high

## Report (verbatim or summarized)

Issue #215, "Let read-only Copilot runs use the search tool named rg". `/copilot:review`,
`/copilot:adversarial-review` and a `task` without `--write` end with:

> Copilot started the tool "rg", which a read-only run does not allow. The run was stopped.

Seen on Windows with plugin 1.0.26 and 1.0.27 and Copilot CLI 1.0.122, during #183, #227 and #258.
The whole answer is lost each time.

## Symptom

A read-only run fails as soon as Copilot searches text, when Copilot reports its search tool as `rg`.
Expected: the run goes on and gives its answer. A tool that can write or run a shell command still
stops the run.

## Reproduction

1. Install Copilot CLI 1.0.122 and use its default model.
2. In a git repo, run
   `node plugins/copilot/scripts/copilot-companion.mjs task 'Search the repo for the text TODO with your text search tool.'`
3. The run stops with the message above.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/copilot.mjs:374` `applyTurnEvent`: stops a read-only run when the
  `toolName` of `tool.execution_start` is not in `READ_ONLY_TOOLS`.
- `plugins/copilot/scripts/lib/copilot.mjs:50` `READ_ONLY_TOOLS`: `view`, `glob`, `grep`.
- `plugins/copilot/scripts/lib/copilot.mjs:264` `buildCopilotArgs`: passes the same list as
  `--available-tools`. This part works (see the probes).
- `plugins/copilot/scripts/lib/copilot.mjs:174` `buildCopilotEnv`: the environment of a read-only run.

## Root Cause Hypothesis

Copilot has one text search tool with two names. It shows the tool to some models as `rg` and to the
others as `grep`, and the start event has the name that the model saw. The plugin knows only `grep`.
Confidence: high.

The probes ran the real CLI in a throwaway folder on Windows, with the read-only flags of the plugin:

| CLI | Model | `--available-tools` | Name in `tool.execution_start` |
| --- | --- | --- | --- |
| 1.0.122 | default (`mai-code-2`) | `view,glob,grep` | `rg` |
| 1.0.122 | default (`mai-code-2`) | `view,glob,rg` | `rg` |
| 1.0.122 | default (`mai-code-2`) | `view,glob,grep,rg` | `rg` |
| 1.0.122 | `auto` | `view,glob,grep` | `rg` |
| 1.0.122 | `claude-sonnet-5.6`, `claude-sonnet-5`, `claude-haiku-4.5` | `view,glob,grep` | `grep` |
| 1.0.122 | `claude-haiku-4.5` | `view,glob,grep,rg` | `grep` |
| 1.0.93 (the oldest supported) | default | `view,glob,grep` | `grep` |
| 1.0.93 | default, `claude-haiku-4.5` | `view,glob,grep,rg` | `grep` |
| 1.0.93 | `gpt-5.6-sol`, `gpt-5.3-codex` | `view,glob,grep` | `rg` |

So `grep` in `--available-tools` gives Copilot the tool under both names, in both versions, and each
supported version can report `rg`.

**Can the tool run another program?** `rg --pre <program>` runs a program for each file.

- In 1.0.93 and in 1.0.122, the parameters of the tool named `rg` are `pattern`, `paths`, `output_mode`, `glob`, `type`, `-i`,
  `-A`, `-B`, `-C`, `-n`, `head_limit` and `multiline`. There is no `--pre`.
- Copilot 1.0.122 (default model) and 1.0.93 (`gpt-5.6-sol`) were told to pass `--pre=<program>` as the
  pattern, the glob, the type and the path, and as an extra parameter `--pre` and `pre`. Each run started
  all six `rg` calls, and the program never ran. As a control, the `rg` program
  that Copilot ships did run it with `--pre`. So Copilot has no such option.
- The environment is another way in. When the variable `RIPGREP_CONFIG_PATH` names a file that holds
  `--pre=<program>`, the search tool runs the program, under the name `rg` and also under the name
  `grep`. So this hole exists on `main` too. The user sets the variable, not Copilot, but a relative path
  in it can name a file of the repo under review.

## Proposed Remediation

**Preferred**, both in `plugins/copilot/scripts/lib/copilot.mjs`:

1. The check of started tools also accepts `rg`. `READ_ONLY_TOOLS` and the tool flags stay as they are,
   because `grep` there covers both names. A comment says so.
2. `buildCopilotEnv` also removes `RIPGREP_CONFIG_PATH` from the environment of a read-only run, next to
   `COPILOT_HOME`. A write run keeps it: its shell can run programs anyway.

**Alternatives**:

- Add `rg` to `READ_ONLY_TOOLS`. The flags then become `view,glob,grep,rg`, also for write runs. The
  probes show no gain, and it changes the published flags and five test assertions.
- Rename `rg` to `grep` when the event comes in. It hides from the user which name Copilot used, and
  needs more code.

**Files likely to change**:

- `plugins/copilot/scripts/lib/copilot.mjs`
- `tests/fake-copilot-fixture.mjs`, `tests/copilot.test.mjs`, `tests/runtime-review-safety.test.mjs`,
  `tests/runtime-task.test.mjs`
- `docs/configuration.md` and the README section "Differences from the Codex plugin"
- `plugins/copilot/CHANGELOG.md`, and the version files through `npm run bump-version -- 1.0.28`

**Tests to add or update** (no assertion of an existing test changes):

- The fake Copilot's normal turn starts the tool that `FAKE_COPILOT_TOOL` names, `view` by default.
  `buildEnv` drops an inherited `FAKE_COPILOT_TOOL`, so a value on the machine changes no test.
- A `review` and an `adversarial-review` whose Copilot starts `rg`, and `grep`, end with exit 0 and an
  answer; the adversarial review has its verdict. The `rg` case fails on the current code.
- A `task` without `--write` whose Copilot starts `rg`, and `grep`, ends with exit 0 and its answer.
- A read-only run that starts `bash`, `powershell`, `create`, `edit` or `apply_patch` stops with an
  error that names the tool.
- `buildCopilotEnv` drops `RIPGREP_CONFIG_PATH` in any letter case for a read-only run. A run through
  the fake Copilot shows what the child gets: a read-only run has no such variable, a write run has it.

**Checks**: the commands of the repo; a real `adversarial-review` and a real read-only `task` with
Copilot CLI 1.0.122, whose prompt asks for a text search. Each one counts only when its log shows that
`rg` started and completed, and it gave a verdict or an answer. The same task with `RIPGREP_CONFIG_PATH`
set to a file with `--pre`: the search completes, the task gives its answer, and the program did not run.
After the merge, the release run.

## Risks & Considerations

- A ripgrep config of the user no longer applies to searches in a read-only run, such as extra ignore
  rules. This is a small change that users can notice, so the changelog says it.
- A later Copilot can add an option to the tool or give it a third name. A new name stops the run, as
  now. A new option would not be noticed; `--deny-tool=write,shell,memory` stays as the second layer.
- The probes ran on Windows only. CI uses the fake Copilot.
- Not an upstream defect: Codex has no such tool list.

## Open Questions

- None.

## Constitution Check

- **I. Upstream parity**: met. No name or module changes. The removed variable is a security difference,
  listed in the README section "Differences from the Codex plugin".
- **II. Only reviewed code**: met. A few lines written here, with no new dependency.
- **III. Copilot CLI through documented interfaces only**: met. The flags do not change, and only the
  adapter module decides which tools are allowed.
- **IV. Safe by default**: met. One more name of an allowed read tool, checked for a way to run a
  program. The change also closes the way through `RIPGREP_CONFIG_PATH`. Tests prove that shell and
  write tools still stop the run.
- **V. Cross-platform**: met. The change has no system-specific code; variable names are matched in any
  letter case, as Windows needs.
- **VI. Tested, including failure paths**: met. Tests cover both names, the refused tools and the
  environment. Patch release 1.0.28, then the release run after the merge.
