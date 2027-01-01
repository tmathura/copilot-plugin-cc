# Bug Fix: A slow taskkill is reported as a failed stop

- **Slug**: 506-slow-taskkill-more-time
- **Fixed**: 2027-01-01
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

A `taskkill` with no deadline from its caller now has 12 s, not 5 s, so a slow one that works counts as a stop. The review gate ends its review
after 820 s, not 840 s, so that its stops still fit in the 900 s of its hook. Patch release 1.0.71.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/process.mjs` | modified | `TASKKILL_TIMEOUT_MS` is 12000; a comment says what keeps it from being longer |
| `plugins/copilot/scripts/stop-review-gate-hook.mjs` | modified | `STOP_REVIEW_TIMEOUT_MS` is 820 s, with its comment and the file header |
| `tests/process.test.mjs` | added and changed tests | two new, one changed |
| `docs/operations.md` | modified | the two limits, in "Cancel" and "Review gate" |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.71 |

## Tests Added or Updated

All in `tests/process.test.mjs`. A stand-in says how long `taskkill` needs, so no test waits for the limit.

- New: "terminateProcessTree on Windows counts a taskkill that needs 10 s as a stop".
- New: "terminateProcessTree on Windows rejects at the limit when taskkill never ends and the process still runs".
- Changed: "terminateProcessTree on Windows gives taskkill the time to its deadline, or 12 s without one". It checked the 5 s that the issue asks to
  change. Only the number changed, also in the name. Its part on the deadline is as before.

## Local Verification

All on Windows.

- Before the fix, `node --test tests/process.test.mjs` → exit code 1, 72 tests, 63 passed, 3 failed, 6 skipped. The three tests above failed, each
  because of the limit of 5000 ms:

  | Test | Result before the fix | Expected |
  | --- | --- | --- |
  | `taskkill` needs 10 s | `taskkill /PID 1234 /T /F did not end within 5000 ms.` | stopped |
  | `taskkill` never ends | `did not end within 5000 ms` | `did not end within 12000 ms` |
  | the time without a deadline | `[5000, 5000]` | `[12000, 12000]` |

- After the fix, `node --test tests/process.test.mjs tests/runtime-gate-stop.test.mjs` → exit code 0, 85 tests, 78 passed, 7 skipped.
- `npm run build` → passed; `npm run check-version` → all versions are 1.0.71; `git diff --check` → no problems.
- The reproduction of the assessment on the new code: a `taskkill` that needs 1 s or 10 s → stopped; one that never ends →
  `taskkill /PID 1234 /T /F did not end within 12000 ms.`
- The whole `npm test` and `claude plugin validate .` are not part of this step.

## Deviations from Assessment

- 2027-01-01, PR review round 1: the changelog said that each slow stop now gets 12 s. It now also says that the clean-up at the end of a session
  keeps its own, shorter limit. Only the text changed.
- 2027-01-01, PR review round 2: the changelog gave the 12 s as the limit of the whole stop. They are the limit of `taskkill` alone: after a
  `taskkill` that ended with an error, the plugin can wait 5 s more. `test.md` now names the case that it means: a caller with no deadline. Only the
  text changed.

## Follow-ups

- Two tests in `tests/runtime-gate-stop.test.mjs` still give the stops of the gate 60 s, and their comments say that this is the time left after the
  run limit. It is 80 s now. The tests pass and are only stricter than the hook. The plan did not name them, so they did not change.
