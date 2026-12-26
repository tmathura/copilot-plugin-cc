# Tasks: Remove code that has no caller or runs twice

**Input**: Design documents from `.specify/specs/124-remove-unused-and-repeated-code/`

**Prerequisites**: plan.md, spec.md

**Tests**: required by the constitution (Principle VI).

## Phase 1: Tests

- [X] T001 [US1] A review looks up the root and the target once, also from a subfolder, counted in a log of the git calls (FR-003, SC-001). It fails first
- [X] T002 [US1] Give the fake copilot CLI a count of its version calls. A background task asks once, and twice when `--cwd` names another folder (FR-005, SC-002). Each fails first. A worker whose request has no mark, or a mark for another folder, still refuses an old Copilot
- [X] T003 [US1] `status --wait` finds a job that ends after a few looks, with one git call for the root (FR-006). It fails first
- [X] T004 [US2] `--timeout-ms 0` comes back at once (FR-007). It fails first

## Phase 2: Code

- [X] T005 [US1] Make the changes of FR-003, FR-005 and FR-006 in `plugins/copilot/scripts/copilot-companion.mjs` and `plugins/copilot/scripts/lib/git.mjs`
- [X] T006 [US2] Make a limit of 0 one look (FR-007), and say it where the option is described
- [X] T007 [US3] Remove `interruptPromptModeTurn`, `MODEL_ALIASES`, `findLatestTaskThread` with its test and its copy of the job sort (FR-001, FR-004). Add one comment line at each place that stays (FR-002, Assumptions)

## Phase 3: Polish

- [X] T008 Update the README section "Differences from the Codex plugin" (FR-008), and the four rows of the call-site map in `.specify/specs/005-copilot-plugin-port/` that name the removed code (`interruptAppServerTurn`, `findLatestTaskThread`, `MODEL_ALIASES`, `handleCancel`), and the row on the status wait
- [X] T009 Run `npm run bump-version` for the next patch and add its entry to `plugins/copilot/CHANGELOG.md` (FR-009)
- [ ] T010 Run `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .`, each to exit 0

## Dependencies

- T001 to T004 before T005 to T007. T010 last.
