# Implementation Plan: Remove the patch folder of a cancelled job

**Branch**: `feature/127-remove-patches-after-cancel` | **Date**: 2026-12-25 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `.specify/specs/127-remove-patches-after-cancel/spec.md`

## Summary

`cancelJob` removes the folder that `resolveJobPatchDir` names, right after the stops, when each of them succeeded (FR-001, FR-002). An error of
the removal is ignored (FR-003). Both blind plans put it after the check for failures. The plan review showed that this check also
holds a failed save of the record, so the stops alone decide. The clarifications of 2026-12-25 in the spec say which stop counts as
failed. The id is checked first (FR-006), with the check that `state.mjs` has.

## Technical Context

**Language/Version**: Node.js 22 or later, ESM `.mjs`, no runtime dependencies

**Storage**: the job storage of the plugin

**Testing**: `node --test` with the fake copilot CLI

**Target Platform**: macOS, Linux and Windows

**Constraints**: no change of the output (SC-002)

**Scale/Scope**: 2 plugin code files, 2 test files, README, `docs/operations.md`, CHANGELOG and version files

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Proof |
| --- | --- | --- |
| I. Upstream parity | Met | Upstream has no patch folder. The README section "Differences from the Codex plugin" loses one exception (T004). |
| II. Only reviewed code | Met | Code written in this repo. |
| III. Copilot CLI through documented interfaces | Not relevant | The Copilot call does not change. |
| IV. Safe by default | Met | The code of the user stays on the disk for a shorter time. The path comes from the job id through `resolveJobPatchDir`, and only for an id that passes FR-006. |
| V. Cross-platform | Met | The same call on each system. `rmSync` removes a link and does not follow it. |
| VI. Tested, including failure paths | Met | T001, T002, T007. macOS is not tested: its CI job is paused by an earlier decision. |

## Research

- **Why not in the stop itself**: a stop ends one process. The other one of the pair can still read or write the folder.
- **Why not only on Windows**: elsewhere the companion removes the folder in its own clean-up, unless it was killed. One call for
  all systems covers that case too.
- **Dropped**: a second try after a wait. `rmSync` with no retry keeps the cancel fast, and the folder is not lost (FR-003).

## Project Structure

```text
plugins/copilot/scripts/copilot-companion.mjs   # cancelJob
plugins/copilot/scripts/lib/state.mjs           # the id check, shared with cancelJob
tests/runtime-task.test.mjs                     # the cancel of a real review
tests/runtime-jobs.test.mjs                     # a failed stop, then a second cancel; a removal that fails; an id that is a path
README.md, docs/operations.md, plugins/copilot/CHANGELOG.md, version files
```

## Complexity Tracking

None.
