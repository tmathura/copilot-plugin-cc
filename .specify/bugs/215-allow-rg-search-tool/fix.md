# Bug Fix: a read-only Copilot run stops when Copilot searches text

- **Slug**: 215-allow-rg-search-tool
- **Fixed**: 2026-12-24
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

A read-only run now also accepts `rg`, the second name of Copilot's text search tool. A read-only run
no longer passes `RIPGREP_CONFIG_PATH` to Copilot, so a ripgrep config file cannot make a search run a
program. The tool flags did not change. Patch release 1.0.28.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/copilot.mjs` | modified | the check of started tools accepts `rg`; `buildCopilotEnv` drops the variable for a read-only run; file notice updated |
| `tests/fake-copilot-fixture.mjs` | modified | the normal turn starts the tool that `FAKE_COPILOT_TOOL` names, `view` by default; `buildEnv` drops an inherited value |
| `tests/copilot.test.mjs` | added tests | the variable and the refused tools |
| `tests/runtime-review-safety.test.mjs` | added test | both review commands with `rg` and `grep` |
| `tests/runtime-task.test.mjs` | added test | a read-only task with `rg` and `grep` |
| `docs/configuration.md`, `README.md` | modified | the two tool names and the removed variable |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.28 |

## Tests Added or Updated

- `tests/copilot.test.mjs` "only a read-only run loses RIPGREP_CONFIG_PATH, in any letter case": also
  checks the environment that the fake Copilot gets, for a read-only run and a write run.
- `tests/copilot.test.mjs` "a read-only run that starts a shell or write tool stops with an error that
  names the tool": `bash`, `powershell`, `create`, `edit` and `apply_patch`.
- `tests/runtime-review-safety.test.mjs` "a review whose Copilot searches text gives its answer, under
  both names of the search tool": exit 0 and the answer; the adversarial review has its verdict.
- `tests/runtime-task.test.mjs` "a read-only task whose Copilot searches text gives its answer, under
  both names of the search tool": exit 0 and the answer.

No assertion of an existing test changed.

## Local Verification

- Before the fix: the two search tests failed with `Copilot started the tool "rg"`, and the
  `RIPGREP_CONFIG_PATH` test failed because the variable was still there. The test of the refused tools
  passed, because that behaviour did not change.
- Commands run after the fix: `npm run build` → passed; `npm run check-version` → all versions are
  1.0.28; `node --test` with the three changed test files → 73 tests, 72 passed, 0 failed, 1 skipped.
- The full test suite and the checks with the real Copilot CLI: see `test.md`.

## Deviations from Assessment

None.

## Follow-ups

- The release run after the merge.
