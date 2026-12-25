# Implementation Plan: Keep typed command text away from the shell

**Branch**: `bugfix/115-stop-bash-expanding-arguments` | **Date**: 2026-12-25 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `.specify/specs/115-typed-text-stays-text/spec.md`

## Summary

The six command files hand the typed text over as the contract says ([contracts/typed-arguments.md](contracts/typed-arguments.md)),
and the companion reads it (research §1, §2). A hook refuses text that would end early (research §5). The rescue agent and the runtime skill use the same form for the
request (FR-003), and typed option values get single quotes (FR-009).

## Technical Context

**Language/Version**: Node.js 22 or later, ESM `.mjs`, no runtime dependencies

**Primary Dependencies**: Node built-ins; Claude Code's command files; bash

**Storage**: none

**Testing**: `node --test` with the fake copilot CLI; the command text itself runs in bash in a test

**Target Platform**: macOS, Linux, and Windows with Git Bash (research §4)

**Project Type**: Claude Code plugin

**Performance Goals**: none

**Constraints**: no change for direct calls of the companion (FR-004)

**Scale/Scope**: 2 plugin code files (1 new), the hooks file, 6 command files, 1 agent, 1 skill, 3 test files (1 new),
README, architecture doc (the hooks), CHANGELOG and version files

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Proof |
| --- | --- | --- |
| I. Upstream parity | Met, with a listed difference | File, command and function names stay. The transport differs for security. The README section "Differences from the Codex plugin" lists it (T007). |
| II. Only reviewed code | Met | Code written in this repo. |
| III. Copilot CLI through documented interfaces | Not relevant | No Copilot argument changes. |
| IV. Safe by default | Met | Typed text does not reach a shell as code (T004, T005, T006, T010), and the hook refuses text that would (T003b). No permission changes. |
| V. Cross-platform | Met | The heredoc is in command text, not in the runtime, which only reads stdin. `status`, `result` and `cancel` allowed only the Bash tool before, so they lose nothing (research §4). The other three and rescue need Git Bash on Windows, which the README says (FR-007). The companion reads stdin with Node. CI runs the bash test on Linux and Windows. |
| VI. Tested, including failure paths | Met | Tests run the real command text with a marker command in the typed text, an empty text, the option name as text, and each text that the hook refuses (T003b, T004, T005, T006). |

No principle is "not met". Re-check after Phase 1: unchanged.

## Project Structure

### Documentation (this feature)

```text
.specify/specs/115-typed-text-stays-text/
├── plan.md
├── research.md
├── quickstart.md
├── contracts/typed-arguments.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
plugins/copilot/scripts/copilot-companion.mjs            # normalizeArgv reads --args-stdin
plugins/copilot/scripts/typed-text-hook.mjs              # new: refuses text that would end early
plugins/copilot/hooks/hooks.json                         # UserPromptExpansion
plugins/copilot/commands/*.md                            # six files; rescue.md passes no text to a shell
plugins/copilot/agents/copilot-rescue.md                 # request as a heredoc
plugins/copilot/skills/copilot-cli-runtime/SKILL.md      # request as a heredoc
tests/commands.test.mjs, tests/runtime-setup.test.mjs    # the text of the command files
tests/runtime-typed-arguments.test.mjs                   # new: the command text in bash, end to end
README.md, docs/architecture.md, plugins/copilot/CHANGELOG.md, version files
```

**Structure Decision**: the existing layout, with one new hook script.

## Complexity Tracking

None.
