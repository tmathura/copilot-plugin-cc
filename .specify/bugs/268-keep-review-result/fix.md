# Bug Fix: A patch folder that cannot be removed replaces the review

- **Slug**: 268-keep-review-result
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

An error of the removal of the patch folder no longer leaves `withReviewPatches`. The run keeps its result or its first
error, and one line names the folder that stays. The review gate skips an old folder that it cannot remove. Patch
release 1.0.44.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/copilot-companion.mjs` | modified | `removePatchDir` in `withReviewPatches` catches the error and reports it with `onProgress`, or on stderr when there is none; the notice at the top |
| `plugins/copilot/scripts/stop-review-gate-hook.mjs` | modified | `removeStaleGateFolders` skips a folder that cannot be removed; the notice at the top |
| `tests/runtime-review-safety.test.mjs` | tests added | six tests, see below |
| `tests/runtime-hooks.test.mjs` | tests added | two tests, see below |
| `tests/runtime-helpers.mjs` | modified | the new helper `busyPatchFolderEnv`, for both test files |
| `docs/operations.md` | modified | where the folder is, and what happens when it stays |
| `docs/architecture.md`, `README.md` | modified | the diagram, and the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.44 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.44 |

## Tests Added or Updated

No existing test changed. In `tests/runtime-review-safety.test.mjs`:

- "a finished review comes back when its patch folder cannot be removed, and the job log names the folder".
- "a run that says Copilot still runs keeps its error and the Copilot pid when the patch folder cannot be removed".
- "an error of the patch files comes out when the patch folder cannot be removed".
- "a finished review comes back when the report of the busy patch folder fails too".
- "a signal while Copilot runs ends the review with its exit code when the patch folder cannot be removed".
- "a signal before Copilot starts ends the review with its exit code when the patch folder cannot be removed".

In `tests/runtime-hooks.test.mjs`:

- "a stale patch folder that cannot be removed does not stop the gate's review".
- "the gate keeps its decision when its own patch folder cannot be removed, and names the folder on stderr".

The tests were written first. On the old code all eight failed.

## Local Verification

- `node --test tests/runtime-review-safety.test.mjs` → 29 pass, 0 fail, 1 skipped (not for Windows)
- `node --test tests/runtime-hooks.test.mjs` → 32 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.44."
- `git diff --check` → exit 0
- The script of the assessment: the first run gives the review. The second one gives its first error, with
  `copilotStillRunning`. Each reports the folder once.
- The same script with a folder that is really busy, because a process has it as its working folder: the review comes
  back, and the folder is reported once.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- The assessment does not list `tests/runtime-helpers.mjs`. Both test files need a companion that cannot remove the
  folder, so the helper is there.
- The signal tests raise the signal inside the companion, not from outside. So they also run on Windows, which has no
  signals to send.

## Follow-ups

None.
