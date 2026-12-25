---

description: "Tasks for #115: keep typed command text away from the shell"
---

# Tasks: Keep typed command text away from the shell

**Input**: Design documents from `.specify/specs/115-typed-text-stays-text/`

**Prerequisites**: plan.md, spec.md, research.md, contracts/typed-arguments.md

**Tests**: required by the constitution (Principle VI).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to

## Phase 1: User Stories 1 and 2 - Typed text runs nothing and arrives as typed (Priority: P1)

**Goal**: FR-001, FR-002, FR-004 to FR-006, and FR-009 for the reviews.

**Independent Test**: T004.

- [x] T001 [US1] In `plugins/copilot/scripts/copilot-companion.mjs`, make `normalizeArgv` read `--args-stdin` as the contract says, with `readStdinIfPiped` and `splitRawArgumentString`; `--args-stdin` after a `--`, and in a `task` call, stays text; and add it to the file's change notice
- [x] T002 [US1] In `plugins/copilot/commands/status.md`, `result.md` and `cancel.md`, replace the `!` line with a ` ```! ` block in the contract's form, and add `shell: bash` to the frontmatter
- [x] T003 [US1] In `plugins/copilot/commands/review.md`, `adversarial-review.md` (the foreground and the background call) and `setup.md` (both calls), use the contract's form; give FR-009's rule for the typed `--base` value in the two review files, and the rule on another end word (FR-005)
- [x] T003b [US1] Each refusal in this task ends with exit 2 and a message that names the end word or the three backticks. Add `plugins/copilot/scripts/typed-text-hook.mjs` and its `UserPromptExpansion` entry in `plugins/copilot/hooks/hooks.json`, as the contract says, with tests in the new file `tests/runtime-typed-arguments.test.mjs`: the end word on its own line, with spaces and with CRLF around it, is refused for all six commands; three backticks, on their own line and in the middle of a line, are refused for the three and pass for the others; `COPILOT_REQUEST` on its own line is refused for rescue; the end word inside a line passes; an unreadable input is refused; the matcher, used as a regular expression, matches exactly the seven commands and no longer name; update the `description` of the hooks file; the end word in the hook is the one in the command files
- [x] T004 [US2] In `tests/runtime-typed-arguments.test.mjs`, for each command text in each of the six command files (also the second `setup` call), put a typed text in place of `$ARGUMENTS` and run it in bash, on Windows the one of Git for Windows (found from `git --exec-path`, not a `bash` on the PATH, which can be WSL). With a stub in place of the companion that prints its arguments and stdin, the text arrives with no character changed, also `\n`, `'`, `"`, several lines and a backslash at the end. With the companion and the fake copilot CLI: A text with `$(...)`, backticks, `$VAR`, `\n`, `'` and `"` makes no marker file; the focus text of an adversarial review shows the `$(...)`, the backticks and `$VAR` in Copilot's prompt; an empty text works as no text; the word `--args-stdin` in the text is no option, and neither is it in a direct call after `--` or of `task`; `setup` still gets `--enable-review-gate`; a backslash at the end of the focus text arrives
- [x] T005 [US1] Update the assertions on the old form in `tests/commands.test.mjs` and `tests/runtime-setup.test.mjs`, check that no command file has `$ARGUMENTS` on a shell command line (SC-001), that the three files of FR-006 have `shell: bash`, that the two review files hold FR-009's rule, and that the three files that Claude runs hold the rule on another end word

## Phase 2: User Story 3 - A rescue request arrives as typed (Priority: P2)

- [x] T006 [US3] In `plugins/copilot/agents/copilot-rescue.md` and `plugins/copilot/skills/copilot-cli-runtime/SKILL.md`, give the contract's form for `task`, the rule on another end word, and FR-009's rule for `--model` and `--effort`; in the new test, run that form with `$(...)`, `C:\src\app.cs`, an apostrophe and line breaks, and compare Copilot's prompt with the request (FR-003). Change the assertion on the old skill line in `tests/commands.test.mjs`, check that the end word in the agent and the skill is the one that the hook refuses for rescue, check both files for SC-001 and for FR-009's rule, and run the form once with a single-quoted `--model '$(>marker)'`: no marker, and the companion gets the value as text

## Phase 3: Polish

- [x] T007 Add the difference to the README section "Differences from the Codex plugin", with what the hook refuses, the limit of research §5 and bash on Windows; add the hook to `docs/architecture.md`
- [x] T008 Run `npm run bump-version -- 1.0.32` and add the `### 1.0.32` entry to `plugins/copilot/CHANGELOG.md`
- [x] T009 Run the commands from "Commands" in `.claude/skills/workflow-common/REFERENCE.md`
- [x] T010 Run steps 2 to 5 of quickstart.md with the real Claude Code and Copilot CLI, and put the result in the PR body

## Dependencies

- T001 before T004. T002 and T003 before T003b, then T004 and T005. T006 after T004. T009 after T001 to T008.
  T010 after T001 to T006.
