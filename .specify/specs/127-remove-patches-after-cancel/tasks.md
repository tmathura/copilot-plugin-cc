# Tasks: Remove the patch folder of a cancelled job

**Input**: Design documents from `.specify/specs/127-remove-patches-after-cancel/`

**Prerequisites**: plan.md, spec.md

**Tests**: required by the constitution (Principle VI).

## Phase 1: User Story 1 - No diff stays behind after a cancel (Priority: P1)

- [X] T001 [US1] In `tests/runtime-task.test.mjs`, give the test of a cancelled review a diff above 256 KB; the patch folder exists before the cancel and is gone after it (SC-001). It fails first on Windows
- [X] T002 [US1] In `tests/runtime-jobs.test.mjs`, extend the test of a cancel whose signal fails: the folder stays after the failed cancel and is gone after the second one (FR-002). Extend the test of a record that cannot be cleared: the folder is gone (FR-001). Add a case where the removal throws: the cancel still succeeds (FR-003). Add a case where Copilot outlives the companion's stop but not its own: the folder is gone (FR-001)
- [X] T003 [US1] In `plugins/copilot/scripts/copilot-companion.mjs`, remove the folder in `cancelJob` right after the stops, when each stop succeeded, and ignore an error of the removal (FR-001, FR-003)

- [X] T007 [US1] In `tests/runtime-jobs.test.mjs`, add a cancel of a job whose id is a path: nothing outside the job folder is deleted (FR-006). It fails first. Then share the id check of `plugins/copilot/scripts/lib/state.mjs` with `cancelJob`

## Phase 2: Polish

- [X] T004 Update the bullet on large diffs in the README section "Differences from the Codex plugin", and the text on the patch folder in `docs/operations.md` (FR-004)
- [X] T005 Run `npm run bump-version` for the next patch and add its entry to `plugins/copilot/CHANGELOG.md` (FR-005)
- [X] T006 Run `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .`, each to exit 0. The tests of cancel in `main` also prove SC-002

## Dependencies

- T001 and T002 before T003. T006 last.
- The merge also needs the CI job on Windows, by the rules of the repo.
