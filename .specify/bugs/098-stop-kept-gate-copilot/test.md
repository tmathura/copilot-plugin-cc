# Bug Verification: The review gate leaves a Copilot that its ended job still names

- **Slug**: 098-stop-kept-gate-copilot
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce and the fix held. The full checks ran twice. The second run showed no failed
test. This run is on the code after review round 3: commit `364148a` with the changes of that round, not
yet committed. The main commit under the fix is `99f693f`.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the case of the assessment | pass | With a `failed` and a `cancelled` job, the named process is gone after the gate. The job keeps its status and first error, and no pid. |
| Reproduction (before the fix) | the same script on a copy of `99f693f` | pass | The bug shows: in both cases the process still runs and the job keeps the pid. |
| New / updated tests | `tests/runtime-gate-stop.test.mjs`, in the full run | pass | 13 tests: 12 pass, 0 fail, 1 skipped (not for Windows). The seven tests of this fix pass. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | Second run: 828 tests: 784 pass, 0 fail, 44 skipped. In the first run, one SessionEnd test went over its time limit. It passed when its file ran alone, and in the second run. The test files ran in parallel, not one by one. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.47. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| Whitespace check | `git diff --check 99f693f` | pass | Exit 0. It includes the changes that are not committed. |

## Output Excerpts

Reproduction, with the fix (exit 0):

    failed: alive=false status=failed error=first pidKept=false
    cancelled: alive=false status=cancelled error=first pidKept=false

Reproduction, before the fix (exit 0):

    failed: alive=true status=failed error=first pidKept=true
    cancelled: alive=true status=cancelled error=first pidKept=true

Second full run (42 test runs):

    tests: 828
    pass: 784
    fail: 0
    cancelled: 0
    skipped: 44
    result: PASS

First full run: 783 pass, 1 fail. The failed test is in `tests/runtime-hooks.test.mjs`: "SessionEnd stops three running
jobs within 5 s, also a Copilot whose companion is dead, and removes only those jobs". The time it measured was 7310 ms.
That file does not test the code that this fix changes. That file on its own (exit 0): 41 tests, 41 pass, 0 fail.

## Residual Risks

- The checks ran on Windows only. Not checked: macOS (its CI job is paused) and Linux (CI covers it).
- On Windows, Copilot ends together with its companion. So the script and most of the tests of this fix write the ended job themselves, with another live process in the place of Copilot.
- The gate was not run in a live Claude Code session with the real Copilot CLI.
- The reproduction covers the `failed` and `cancelled` jobs. The other cases, also the new sentence in the block reason and the failure message with a failed stop, are covered by the tests only.
- 44 tests were skipped.
- One test with a time limit can fail when the computer is busy.

## Recommendation

Close the bug. The reproduction and the checks passed.
