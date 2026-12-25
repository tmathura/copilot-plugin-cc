# Feature Specification: Keep typed command text away from the shell

**Feature Branch**: `bugfix/115-stop-bash-expanding-arguments`

**Created**: 2026-12-25

**Status**: Draft

**Input**: GitHub issue #115, "Stop bash from expanding command arguments before they reach the companion".

## Clarifications

### Session 2026-12-25 (plan review, round 1)

- Q: Is a typed line that ends the heredoc or the command block an accepted limit? → A: no. A hook refuses
  such text before Claude Code builds the command (FR-005, research §5). The earlier answer was a limit
  stated in the README; it left a way to run pasted text when the permission checks are off.
- Q: Does "no character changed" hold for the rescue request? → A: for the text that the helper agent hands
  over, apart from white space at its start and end, which the plugin trims already (FR-003).

### Session 2026-12-25 (plan review, round 2)

- Q: Which text cuts the command block? → A: three backticks anywhere in the text, not only on a line of
  their own (tried, research §3).
- Q: Must the commands stop when the hook cannot run (hooks turned off, or an old Claude Code)? → A: no. This
  stays a stated limit (research §5).
- Q: What about the option values that Claude writes on a command line itself (`--model`, `--effort`,
  `--base`)? → A: single quotes; FR-009 says what happens to a value with a single quote in it.

### Session 2026-12-25 (plan review, round 3)

- Q: Must a base name with an apostrophe stop a review? → A: no. Git allows such a name, and the review gets it
  through the heredoc. Only the size check before the review is skipped (FR-009).

### Session 2026-12-25 (plan review, round 4)

- Q: What about a base that starts with `-`? → A: git would read it as an option, so the size check is skipped
  for it too (FR-009).
- Q: Which commands need Git Bash on Windows? → A: all of the seven, and the README says so (FR-007).

### Session 2026-12-25 (code review, round 1)

- Q: Must the three commands that Claude runs also say to take another end word? → A: yes, as rescue does,
  because Claude can call `setup` itself and the hook does not see that call (FR-005). Before, only the hook
  covered them.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Typed text runs nothing (Priority: P1)

A user types or pastes text after `/copilot:status`, `/copilot:result`, `/copilot:cancel`,
`/copilot:review`, `/copilot:adversarial-review` or `/copilot:setup`. Today the shell reads that text
as part of its own command line, so a `$(...)` in it runs. After this change the text is only text.

**Why this priority**: pasted text can run a command with the user's rights.

**Independent Test**: run `/copilot:status $(<a command that makes a file>)`. No file is made, and the
plugin says that it knows no job with that name.

**Acceptance Scenarios**:

1. **Given** a slash command of the plugin, **When** the user types text with `$(...)`, backticks or
   `$VAR` after it, **Then** nothing in the text runs and no variable is replaced.
2. **Given** `/copilot:setup`, **When** the user types more than one word after it, **Then** each word
   reaches the plugin and none of it runs.
3. **Given** a slash command, **When** the user pastes text with a line that would end the text early, and a
   command after it, **Then** the plugin refuses the text with a clear message, and nothing runs.

---

### User Story 2 - Typed text arrives as typed (Priority: P1)

A user gives a focus text with quotes, backslashes and several lines to `/copilot:adversarial-review`.
The plugin receives the same characters.

**Why this priority**: a changed focus text gives a wrong review, and the user does not see why.

**Independent Test**: give the plugin a text with each special character and compare what it reads.

**Acceptance Scenarios**:

1. **Given** a focus text with backticks, `$VAR`, `\n`, `'` and `"`, **When** the user runs
   `/copilot:adversarial-review`, **Then** the plugin reads the text with no character changed.
2. **Given** no text after the command, **When** the user runs it, **Then** it does what it does today.

---

### User Story 3 - A rescue request arrives as typed (Priority: P2)

A user runs `/copilot:rescue` with a request that holds shell characters, a Windows path or a list.
Copilot gets the request with these characters, and the shell runs nothing of it.

**Why this priority**: the request goes through a helper agent, which writes the shell command itself.

**Independent Test**: hand a request with each special character to the task command the way the helper
agent is told to, and compare the prompt that Copilot gets.

**Acceptance Scenarios**:

1. **Given** a request with `$(...)`, `C:\src\app.cs`, an apostrophe and line breaks, **When** the helper
   agent hands it over, **Then** Copilot's prompt holds it as FR-003 says.

### Edge Cases

- A line of the text is equal to the end word of the transport, or the text holds three backticks in a row:
  see FR-005.
- The text holds something that looks like a Claude Code command line or a Claude Code variable
  (research §3).
- The text ends with a backslash: it arrives with it.
- Claude Code on Windows without Git Bash: see FR-006. The commands that Claude runs, and rescue, need
  Claude's Bash tool, which needs Git Bash there (FR-007).
- The user types the name of the plugin's own internal option: it is text, not an option.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every command file MUST hand the typed text to the companion in a form in which the shell
  expands nothing and runs nothing.
- **FR-002**: The companion MUST read the typed text with no character changed, apart from what Claude Code
  itself changes before any shell (research §3). What the companion's own splitter then does
  to backslashes, quotes and white space is #111 and stays as it is.
- **FR-003**: The rescue agent and its runtime skill MUST hand over the request in the same form. The text that
  the agent hands over MUST reach Copilot with no character changed, apart from white space at its start and
  end. That the agent may tighten the request and strips the routing options stays.
- **FR-004**: A command with no typed text MUST do what it does today. Direct calls of the companion with
  arguments MUST work as today. The name of the new option, as the last word, is the one exception.
- **FR-005**: A hook MUST refuse the typed text of the six commands and of rescue, with a message that names
  the reason, before anything runs, when a line of it is the end word. For the three commands that Claude Code runs
  itself, it MUST also refuse text with three backticks in a row, anywhere. The hook does not see a call that
  Claude makes itself, so `review`, `adversarial-review`, `setup`, the rescue agent and the skill MUST also
  say to take another end word.
- **FR-006**: The three commands that Claude Code runs itself (`status`, `result`, `cancel`) MUST name bash
  as their shell, so that a system without it gives a clear message.
- **FR-007**: The README section "Differences from the Codex plugin" MUST state the difference and its
  reason (security), and that the commands need Git Bash on Windows.
- **FR-008**: The change MUST raise the plugin version by a patch and add a `CHANGELOG.md` entry.
- **FR-009**: Where a command file, the agent or the skill tells Claude to put a typed option value on a
  command line, it MUST say to put the value in single quotes, and what to do with a value that holds a
  single quote: for `--model` and `--effort`, stop with a message; for the size check of the two reviews,
  skip the check and take the size as unclear, also when the base starts with `-`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: No command file, agent or skill of the plugin puts typed text on a shell command line, but for
  the option values of FR-009.
- **SC-002**: In a test that runs the real command text of each of the six commands in bash, a marker
  command in the typed text runs zero times, and the hook refuses each text that would end early.
- **SC-003**: In Claude Code itself, `/copilot:status` with `$(>marker)` as its text makes no marker, and
  the plugin answers that it knows no job `$(>marker)`.

## Assumptions

- The text of a slash command is typed or pasted by the user. Only `setup` and `rescue` can also be called by
  Claude, which then writes the text itself, and the hook does not see that call. The plugin cannot change how Claude Code
  puts that text into a command file.
- `/copilot:rescue` passes the request to its agent as prompt text, not through a shell. This stays.
