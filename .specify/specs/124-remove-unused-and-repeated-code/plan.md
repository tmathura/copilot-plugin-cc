# Implementation Plan: Remove code that has no caller or runs twice

**Branch**: `feature/124-remove-unused-and-repeated-code` | **Date**: 2026-12-26 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `.specify/specs/124-remove-unused-and-repeated-code/spec.md`

## Summary

Code with no caller goes when only this plugin has it (FR-001, FR-004) and stays when upstream has it (FR-002). `handleReviewCommand`
gives its root and its target to the run, and `resolveReviewTarget` takes a root that was found already (FR-003). The launcher checks
the version in the folder in which the worker runs Copilot. When the worker starts in the launcher's own folder, the launcher puts a mark
with the folder of the check into the request (FR-005). `status --wait` keeps its root
(FR-006), and a limit of 0 is one look (FR-007).

## Technical Context

**Language/Version**: Node.js 22 or later, ESM `.mjs`, no runtime dependencies

**Storage**: the job storage of the plugin. The request of a job gets one optional field, the mark of FR-005

**Testing**: `node --test` with the fake copilot CLI, which gets a count of its version calls, and a log of the git calls

**Target Platform**: macOS, Linux and Windows

**Constraints**: no change of the output but what SC-003 names

**Scale/Scope**: the companion, the modules in `scripts/lib`, their tests, README, the port spec, CHANGELOG and version files

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Proof |
| --- | --- | --- |
| I. Upstream parity | Met | Unused code of upstream stays (FR-002). The README names each removal that upstream has a like of (T008). |
| II. Only reviewed code | Met | Code written in this repo. |
| III. Copilot CLI through documented interfaces | Met | `copilot --version` runs once in place of twice, but for the case in SC-002. No other call changes. |
| IV. Safe by default | Met | A worker with no mark, or a mark for another folder, still refuses an old Copilot (T002). |
| V. Cross-platform | Met | The same code on each system. |
| VI. Tested, including failure paths | Met | T001 to T004. macOS is not tested: its CI job is paused by an earlier decision. |

## Research

- **Why the launcher checks the version**: it can show the error at once. A worker can only write it to the job.
- **Why the mark holds the folder**: Windows can find another `copilot` program from another folder.
- **Why the mark is not always set** (2026-12-26, early review): see the spec, Clarifications. The worker starts in the folder of `--cwd`,
  not in the root, so the launcher compares its own folder with that one.
- **The fallback to `findLatestTaskThread`**: without a session id, both looks read the same jobs with the same filter. The one difference
  was a task that ended between the two. A look with a session id never had that second chance.
- **The second call for the root**: the job state makes it itself, and it stays (spec, Clarifications).
- **Dropped**: one shared job sort. It would make a circle between `state.mjs` and `job-control.mjs`.

## Project Structure

```text
plugins/copilot/scripts/copilot-companion.mjs   # review, background task, status --wait, resume, model names
plugins/copilot/scripts/lib/copilot.mjs         # interruptPromptModeTurn, findLatestTaskThread
plugins/copilot/scripts/lib/git.mjs             # resolveReviewTarget, collectReviewContext
plugins/copilot/scripts/lib/job-control.mjs     # buildSingleJobSnapshot takes a known root; comments
plugins/copilot/scripts/lib/{fs,prompt-mode,state}.mjs   # one comment line each
tests/                                          # the suites of these files, the fake copilot CLI
.specify/specs/005-copilot-plugin-port/         # the four rows of the call-site map that name the removed code, and the row on the status wait
README.md, plugins/copilot/CHANGELOG.md, version files
```

## Complexity Tracking

None.
