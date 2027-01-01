# Bug Assessment: A slow taskkill is reported as a failed stop

- **Slug**: 506-slow-taskkill-more-time
- **Created**: 2027-01-01
- **Source**: pasted text (issue #506)
- **Verdict**: valid
- **Severity**: medium. It needs a busy Windows computer, but then a process that the plugin must stop goes on.

## Report (summarized)

On Windows the plugin stops a process with `taskkill` and gives it 5000 ms. On a busy computer a `taskkill` that works can need longer. The
plugin then ends `taskkill` and reports a failed stop.

## Symptom

A stop on a busy computer fails after 5 seconds. Expected: a slow `taskkill` that works counts as a stop, and one that hangs still ends at a
limit, with a clear error.

## Reproduction

On 2027-01-01, on commit db8aa3ed, with a stand-in for the program runner that says how long `taskkill` needs:

| `taskkill` needs | Result of `terminateProcessTree` with no deadline |
| --- | --- |
| 1 s | stopped |
| 10 s | `taskkill /PID 1234 /T /F did not end within 5000 ms.` |
| it never ends | `taskkill /PID 1234 /T /F did not end within 5000 ms.` |

The issue has the times that were measured on a real computer: 4.1 s for the slowest of 32 calls at the same time, and 9.9 s for the slowest of
64.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/process.mjs:26`, `TASKKILL_TIMEOUT_MS = 5000`: `terminateProcessTree` gives it to `taskkill` when the caller has
  no deadline of its own.

## Root Cause Hypothesis

The limit is shorter than the time that a working `taskkill` can need. Confidence: high, it is reproduced.

## Proposed Remediation

**Preferred**: two numbers change.

1. `TASKKILL_TIMEOUT_MS` in `process.mjs` becomes 12000. A comment there says what keeps it from being longer. This removes the cause.
2. `STOP_REVIEW_TIMEOUT_MS` in `stop-review-gate-hook.mjs` goes from 840 s to 820 s, so the gate has 80 s left for its stops, and not 60 s. Without
   this, the longer limit could make the gate pass the 900 s of its hook, and the issue forbids that. The message "timed out after 14 minutes" stays:
   820 s is 13 minutes and 40 seconds.

12 s is more than the 9.9 s that were measured. Each sum takes the full time of every wait that has a limit in our code:

| Caller | Its own limit | Longest time now | Longest time after the fix |
| --- | --- | --- | --- |
| The review gate after its review ran out of time (`runCompanionTask`) | now 60 s, then 80 s: what is left of the 900 s of the hook | 54.5 s | 68.5 s |
| `/copilot:cancel` (`handleCancel`) | 120 s, the normal limit of a command in Claude Code | 44.5 s | 51.5 s |
| `/copilot:setup` (`handleSetup`) | 120 s, as above | 118.25 s | 125.25 s |

The parts, after the fix:

- One stop, 17 s (now 10 s): up to 12 s for `taskkill`, then up to 5 s more when `taskkill` ended with an error and the plugin waits for the processes to
  end.
- The stops of `cancelJob`, 23 s: the stop of Copilot starts 1 s after the one of the companion, and has up to 5 s for the lookup of the start time and
  17 s for its stop.
- One change of a job, 13.25 s: 5 s for the state lock, 0.25 s to release it, and four file tries of 2 s. On Windows, the plugin tries a read or a
  rename again for up to 2 s while another program holds the file: here one read and one write of the state file and of the job file.
- `cancelJob`, 49.5 s: one change of the job, the stops, and one more change of the job.
- The gate, 68.5 s: one stop of the companion (17 s), one read of the state file (2 s), and `cancelJob`. A gate that is stopped from outside does the same.
- `/copilot:cancel`, 51.5 s: one read of the state file to find the job (2 s), and `cancelJob`.
- Setup, 125.25 s: 9.25 s when an option turns the gate on or off (the lock, its release, one read and one write of the state file), one read of the state
  file for the report (2 s), 30 s for the version check, 60 s for the login check, one stop (17 s), and up to 7 s more for the
  last output, when a process that left the tree of Copilot still holds its pipes. A version check that ends just before its 30 s and
  works is followed by the login check, so both count. Only one of the two can need the stop: after a version check that had to be stopped, the login
  check does not run.

So setup can pass its 120 s, but only when all of these waits use their full time in one call. The issue sets a limit for the gate only. A setup that is
cut off there changes nothing but the option of the gate, and can run again.

Some waits have no limit in our code, so no sum can hold them: the `node` and `npm` checks of setup, the start of the programs, git, and the disk. The fix
does not change them. They are what the 11.5 s that the gate has left are for.

These two do not change:

- The cleanup at the end of a session (`session-lifecycle-hook.mjs`) has its own deadline, and gives `taskkill` the time to it.
- The start of the gate and the run of a review or a task have their stops inside limits that are far longer.

**Alternatives**:

- 10 s: too near to the 9.9 s that were measured.
- 15 s or more: 12 s is enough for the 9.9 s that were measured, and each second more makes cancel, setup and a hanging stop longer.
- Only the 12 s, and the review of the gate keeps its 840 s: the gate could need 68.5 s and has 60 s.
- One deadline for the whole gate, passed through `cancelJob` and the saves: it would hold the limit exactly, but it is much more code for the same result.
- No limit, as codex-plugin-cc has it: a `taskkill` that hangs would hold the command or the hook forever.

**Upstream**: codex-plugin-cc has no limit. No code is taken from there.

**Files likely to change**: `plugins/copilot/scripts/lib/process.mjs`, `plugins/copilot/scripts/stop-review-gate-hook.mjs` (the number, and the
comment at the top that names it), `tests/process.test.mjs`, `docs/operations.md` ("Cancel", the point on the limit, and the point on when the gate stops its
review), `plugins/copilot/CHANGELOG.md` and the version files (1.0.71, patch). The README row "Each `taskkill` has a time limit" names no number,
so it stays.

**Tests** in `tests/process.test.mjs`. No test waits for the limit: a stand-in says how long `taskkill` needs and compares that with the limit that
it gets. The first two must fail before the fix.

- New: a `taskkill` that needs 10 s and has no deadline counts as a stop.
- New: a `taskkill` that never ends, for a process that still runs, is a failed stop with `did not end within 12000 ms`.
- Changed on purpose: "terminateProcessTree on Windows gives taskkill the time to its deadline, or 5 s without one" checks the number that the issue
  asks to change. It becomes 12 s, also in the name. Its part on the deadline stays as it is.

That the runner itself ends a program at its limit has a test already.

**Checks**: `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .`, and the reproduction above on the new code.

## Risks & Considerations

- A `taskkill` that really hangs now holds its caller for 12 s and not for 5 s. It still ends with the same error.
- A review of the gate that needs between 820 s and 840 s now runs out of time.
- No test checks the sums, because it would only repeat the numbers.
- No limit is right for every computer. One that needs more than 12 s still gives the error, as today.

## Open Questions

None.

## Constitution Check

- I. Upstream parity: met. The limit is an older difference from upstream, and the README names it with its reason. Only its length changes.
- II. Only reviewed code: met. The code is written here, and the normal review loops run.
- III. Copilot CLI through documented interfaces only: not relevant. No Copilot call changes.
- IV. Safe by default: met. The same processes are stopped, and no new one. `taskkill` still starts without a shell.
- V. Cross-platform: met. Only the Windows path uses the limit of `taskkill`. The review of the gate ends 20 s earlier on each system, so the gate
  stays the same everywhere. The tests use a stand-in, so they run on each system.
- VI. Tested: met by the plan. The proof is still to come: the tests above at the merge, and the release run on Windows before the release. The failure
  path is a `taskkill` that hangs.

Mode: bug triage
