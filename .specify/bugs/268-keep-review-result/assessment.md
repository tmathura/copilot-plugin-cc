# Bug Assessment: A patch folder that cannot be removed replaces the review

- **Slug**: 268-keep-review-result
- **Created**: 2026-12-25
- **Source**: pasted text (issue #268)
- **Verdict**: valid
- **Severity**: medium. A finished review is lost, or a Copilot that still runs cannot be stopped any more.

## Report (summarized)

A review of a large change writes patch files to `jobs/<id>.patches`. `withReviewPatches` removes that folder in a `finally` block. On
Windows, the removal can fail when another program has a file there open. That error then replaces the review, or the first error of the
run. When the first error said that Copilot still runs, the job loses the pid of that Copilot.

## Reproduction

`fs.rmSync` fails with `EBUSY` for the patch folder, and `withReviewPatches` runs twice:

1. The run gives a review: the caller gets the error `EBUSY`, not the review.
2. The run fails with an error that has `copilotStillRunning`: the caller gets `EBUSY`, without that field.

Reproduced on 2026-12-25 on Windows, on the code of version 1.0.39. The signal handler was read, not tried.

## Suspected Code Paths

- `plugins/copilot/scripts/copilot-companion.mjs:339` (`removePatchDir`): called from `finally` and from the signal handler. In the
  handler, an error stops the code before `process.exit`.
- `plugins/copilot/scripts/stop-review-gate-hook.mjs` (`removeStaleGateFolders`): the next gate removes the left folder of an earlier
  gate. When the folder is still busy, the error blocks the stop.

## Root Cause Hypothesis

As above. Confidence: high.

## Proposed Remediation

**Preferred**:

1. `removePatchDir` catches the error of the removal and reports one line with `request.onProgress`: the folder, the error, that the
   folder holds the whole diff, and that the plugin tries again when it removes the job. The review gate gives no `onProgress`, so there
   the line goes to stderr, and says that a later review gate tries again. `finally` and the signal handler both use it, so both go on.
   An error of the report itself is dropped: the result of the run matters more.
2. `removeStaleGateFolders` skips a folder that cannot be removed. The next gate tries it again.

When the plugin removes an old job, it tries once to remove the folder. When that fails too, the folder stays (#226).

**Alternatives**: `maxRetries` of `fs.rmSync`. It waits between the tries, and the last error still comes out. The issue wants no sleep.

**Files likely to change**: `plugins/copilot/scripts/copilot-companion.mjs`, `plugins/copilot/scripts/stop-review-gate-hook.mjs`,
`tests/runtime-review-safety.test.mjs`, `tests/runtime-hooks.test.mjs`, `docs/operations.md`,
`docs/architecture.md` (the diagram says that the folder is always deleted), `README.md` (the difference from the
Codex plugin), `plugins/copilot/CHANGELOG.md` and the version files (1.0.44, patch).

**Tests to add** (the removal of the patch folder is made to fail):

- After a finished review: the review comes back, the job is `completed`, and the job log names the folder.
- After an error with `copilotStillRunning`: the job is `failed` with the first error, keeps its `copilotPid`, and its log names the
  folder.
- After an error of `writeReviewPatches`: that error comes out.
- When the report fails too: the review still comes back.
- A signal while Copilot runs, and one before Copilot starts, when only the handler of the patch folder is there: the companion ends with
  the exit code of the signal (143 or 130).
- The gate with a stale folder that cannot be removed: the review runs.
- The gate whose own folder cannot be removed: its decision stays, and stderr names the folder.

## Risks & Considerations

- The folder with the diff can stay longer than the run. It is in the plugin's own data folder, and the message
  names it.
- #127 (the folder after a cancel) and #226 (files of a removed job) are other paths and stay as they are.

## Constitution Check

- I. Upstream parity: met. Upstream has no patch folder. The README names the difference.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. A folder that stays is reported.
- V. Cross-platform: met. The code is the same on each system.
- VI. Tested: met.

## Open Questions

None.
