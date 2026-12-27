# Feature Specification: Remove code that has no caller or runs twice

**Feature Branch**: `feature/124-remove-unused-and-repeated-code`

**Created**: 2026-12-26

**Status**: Draft

**Input**: GitHub issue #124, "Decide what to do with code that has no caller or runs twice".

## Clarifications

### Session 2026-12-25 (the owner's permission to take the recommendations)

- Q: Which code with no caller goes? → A: what only this plugin has. What upstream has too stays, with one comment line that says why.
- Q: Does the JSON of `cancel` lose the two fields on the interrupt? → A: no. They stay, both `false`, because scripts can read them.
- Q: What does `--timeout-ms 0` mean? → A: one look, with no wait. Today it becomes 240 seconds.
- Q: Who checks the Copilot version of a background task? → A: the launcher, in the folder in which the worker runs Copilot. A worker
  whose request has no mark of that check, or a mark for another folder, checks it itself, as today.

### Session 2026-12-26 (after the build)

- Q: The job state looks up the root of the root that it gets, once in each process. Does that call go too? → A: no. With
  `core.worktree` or `GIT_WORK_TREE` the two answers can differ, and then a review would use another job list than the hooks. So a
  command makes two calls in all: its own, and the one of the job state.

### Session 2026-12-26 (early review)

- Q: Can the worker find another Copilot than the one that the launcher checked? → A: yes, on Windows with a relative PATH entry. It is
  looked up from the folder of the process, and the worker starts in the folder of `--cwd`. So the launcher sets the mark only when it
  runs in that same folder.

### Session 2026-12-27 (before the review)

- Q: Do the rows of the call-site map in `005-copilot-plugin-port` that name the removed functions change? → A: no. That feature has
  merged, so its folder is history. The first plan was to change five rows (rejected).
- Q: Upstream has names like `MODEL_ALIASES` and `findLatestTaskThread`. Do these two go? → A: yes, although the first answer of
  2026-12-25 keeps what upstream has. Copilot has no short model names and no list of threads, so nothing can use them.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The same work is done once (Priority: P1)

A user starts a review, a background task or `/copilot:status --wait`. The plugin asks git and Copilot for the same fact only once.

**Why this priority**: each repeated call costs time on Windows, and two answers can differ.

**Independent Test**: count the git calls and the version calls of one command.

**Acceptance Scenarios**:

1. **Given** a repo, also from a subfolder, **When** the user starts a review, **Then** the command looks up the root and the target once.
2. **Given** a background task whose worker starts in the launcher's own folder, **When** its worker runs, **Then** Copilot is asked for its version once.
3. **Given** a running job, **When** the user waits for it, **Then** the command asks git for the root once, not at each look.

### User Story 2 - A wait of 0 does not wait (Priority: P2)

A script calls `status <job> --wait --timeout-ms 0` to look once.

**Independent Test**: run it on a running job. It comes back at once and says that the job still runs.

### User Story 3 - No dead code of our own (Priority: P3)

A person who reads the code finds no function of this plugin that nothing calls.

**Independent Test**: search for each removed name. Only the history, the port notes, this folder and the README (FR-008) hold it.

### Edge Cases

- A worker gets a request of an older version: it has no mark, so the worker checks the version.
- A task ends while a new one looks for a thread to resume, with no session id: see FR-004.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `interruptPromptModeTurn` and `MODEL_ALIASES` MUST go. The JSON of `cancel` MUST keep `turnInterruptAttempted` and
  `turnInterrupted`, both `false`. The model name of a task MUST still be trimmed, and a review MUST read its model name as today.
- **FR-002**: Functions that upstream has too, and that nothing calls or that only old or Codex data needs, MUST stay: `inferLegacyJobPhase`, `looksLikeVerificationCommand` and
  `isProgressBlockTitle` in `job-control.mjs`, and `createTempDir`, `writeJsonFile`, `safeReadFile` and `ensureAbsolutePath` in `fs.mjs`.
- **FR-003**: A review MUST look up the repository root and the target once, and MUST check the target once. The job state's own lookup stays (Clarifications).
- **FR-004**: Resume MUST look at the jobs once, with and without a session id. `findLatestTaskThread` and its test MUST go.
- **FR-005**: The launcher of a background task MUST check the Copilot version in the folder in which the worker runs Copilot. It MUST mark
  the request with that folder only when the worker starts in the launcher's own folder. The worker MUST NOT check again when the mark
  names its folder, and MUST check in every other case.
- **FR-006**: `status --wait` MUST ask git for the root once for each command. The job state's own lookup stays (Clarifications).
- **FR-007**: `--timeout-ms 0` MUST mean one look with no wait.
- **FR-008**: The README MUST name each removal of something that upstream has a like of, with its reason.
- **FR-009**: The change MUST raise the plugin version by a patch and add a `CHANGELOG.md` entry.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In one review of a clean branch, each git call for the target runs once, and the call for the root runs twice: once for the
  command and once for the job state.
- **SC-002**: In one background task Copilot is asked for its version once, or twice when `--cwd` names another folder than the current one.
- **SC-003**: The output of each command is the same as before, but for `--timeout-ms 0` and the mark of FR-005, which `result --json` and
  `status --json` show in the stored request.

## Assumptions

- `state.mjs` keeps its own copy of the job sort, because `job-control.mjs` imports it and a shared one would make a circle.
- `runShortCommand` keeps no time limit of its own: every caller gives one.
