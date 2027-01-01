# Bug Fix: The review gate stays alive when its review process cannot be stopped

- **Slug**: 527-end-gate-without-stopped-review
- **Fixed**: 2027-01-01
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

After the stop and the cancel, the hook now closes the pipes of its companion and lets go of it. So the hook ends right after its answer, also when
the companion still runs. Patch release 1.0.74.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/process.mjs` | modified | `releaseChild` is here now and is exported; the file header names it |
| `plugins/copilot/scripts/lib/prompt-mode.mjs` | modified | imports `releaseChild`; its three calls did not change |
| `plugins/copilot/scripts/stop-review-gate-hook.mjs` | modified | `runCompanionTask` calls `releaseChild` after the stop and the cancel; the file header names it |
| `tests/runtime-gate-stop.test.mjs` | added test | one test with two cases; the comment of `holdGateLimit` now speaks of two tests |
| `docs/operations.md`, `README.md` | modified | the hook also ends when the review cannot be stopped |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.74 |

## Tests Added or Updated

No present test changed.

- `tests/runtime-gate-stop.test.mjs`, "the whole gate hook ends right after its answer when it cannot stop its companion", with the cases `limit` and
  `signal`. It checks that the hook ends by itself, its exit code, its whole answer with both errors, and that the companion was alive when the hook
  ended. After that, it checks on Windows that the companion ends too, and on Linux and macOS that the companion is still alive.

It ran before the fix, and both cases failed: the answer was there, but the hook did not end, and the guard of 20 seconds killed it.

```text
AssertionError [ERR_ASSERTION]: The hook did not end by itself.
limit:  actual { code: null, signal: 'SIGKILL' }, expected { code: 0, signal: null }
signal: actual { code: null, signal: 'SIGKILL' }, expected { code: 143, signal: null }
```

## Local Verification

All on Windows.

- `node --test tests/runtime-gate-stop.test.mjs` → exit code 0, 16 tests, 15 passed, 0 failed, 1 skipped (Windows has no SIGTERM that a process can
  handle).
- `npm run build` → exit code 0; `npm run check-version` → exit code 0, all versions are 1.0.74.
- The whole `npm test`, `claude plugin validate .` and a run on Linux are not part of this step.

## Deviations from Assessment

- 2027-01-01, PR review round 1: on Windows the new test now also waits, at most 5 seconds, until the companion has ended after the hook, as
  `docs/operations.md` says. Before, it did not check this.
- 2027-01-01, PR review round 1: the cleanup of the new test now has the same guard of 20 seconds as the test itself. Before, a hook that hung in
  its start could not read the cleanup message, and the test run did not end. When the wait for Copilot fails, the cleanup now also takes the
  companion's process id from the saved job.
- 2027-01-01, PR review round 4: `docs/operations.md` and the assessment said that the answer always names `/copilot:cancel`. It does so only
  when the hook could mark the job cancelled. Both texts now say so. No code changed.
- 2027-01-01, PR review round 9: on Windows the cleanup of the new test now ends no process by its number. The companion and its children end with the
  hook there, and Windows soon gives the number of an ended process to another one, which can belong to a test that runs at the same time. On Linux and
  macOS the cleanup is as before.

## Follow-ups

None.
