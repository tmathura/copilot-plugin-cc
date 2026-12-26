# Feature Specification: Remove the patch folder of a cancelled job

**Feature Branch**: `feature/127-remove-patches-after-cancel`

**Created**: 2026-12-25

**Status**: Draft

**Input**: GitHub issue #127, "Remove the patch folder when cancel stops a job on Windows".

## Clarifications

### Session 2026-12-25 (plan review, round 1)

- Q: The stops succeed, but the save of the job record fails. Does the folder go? → A: yes. No process can use it any more (FR-001).
- Q: Does FR-002 also hold for the clean-up that the review itself does? → A: no. On macOS and Linux a review that gets the stop signal
  removes its own folder, as today. FR-002 is about the new removal in cancel.
- Q: The stop of the companion reports that Copilot still runs, and Copilot's own stop then works. Is that a failed stop? → A: no. The
  cancel succeeds today, so the folder goes (FR-001). Any other child that still runs is a failed stop (FR-002).
- Q: Is the folder gone in every case? → A: no. A locked folder can stay (FR-003).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - No diff stays behind after a cancel (Priority: P1)

A user cancels a review of a large diff on Windows. The plugin wrote the diff to a folder for Copilot to read.
Today that folder stays until 50 newer jobs have finished. After this change it is gone when the cancel ends.

**Why this priority**: the folder holds the user's code.

**Independent Test**: start a review with a diff above 256 KB, cancel it, and look for `jobs/<id>.patches`.

**Acceptance Scenarios**:

1. **Given** a running review with a patch folder, **When** the user cancels it and each process stops, **Then** the folder is gone.
2. **Given** a cancel that cannot stop a process, **When** it ends with its error, **Then** the folder and the kept pids are
   still there, and a second cancel that stops the process removes the folder.
3. **Given** a job with no patch folder, **When** the user cancels it, **Then** the cancel does what it does today.

### Edge Cases

- A file in the folder is locked: see FR-003.
- The processes stop, but the job record cannot be saved: the folder goes, and the cancel fails with today's error.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A cancel whose stops all succeeded MUST remove the job's patch folder, on every system, also when the job record cannot be
  saved after them.
- **FR-002**: A cancel with a failed stop MUST NOT remove the folder, because the review may still use it.
- **FR-003**: A folder that cannot be removed MUST NOT fail the cancel. The plugin tries it again with the job's other
  files, when the job leaves the list.
- **FR-004**: The README MUST no longer name the leftover folder as accepted.
- **FR-005**: The change MUST raise the plugin version by a patch and add a `CHANGELOG.md` entry.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After a cancel that succeeded, no patch folder of that job exists, on Windows and on Linux, unless a program holds it open.
- **SC-002**: The output of cancel and its exit code are the same as before.

## Assumptions

- A review gate is not a job that a user can cancel. Its folder is removed as today.
