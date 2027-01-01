# Bug Assessment: One list of pipes that misses a pipe counts as an ended process

- **Slug**: 505-look-twice-missing-pipe
- **Created**: 2027-01-01
- **Source**: pasted text (issue #505)
- **Verdict**: valid
- **Severity**: medium. It is rare, but then a cancel or a session end can leave a companion running.

## Report (summarized)

On Windows the plugin marks a process with a named pipe. `pipeExists` reads the list of all pipes once, and a name that is not in it counts
as an ended process. While other programs start and stop, Windows can give a list that misses a pipe that exists. The issue has the
numbers of 2026-12-26: 13 misses in 1155 looks at a new pipe and 1 in 23100 looks at open pipes. A second look at once found the pipe each
time.

## Reproduction

- With a list that misses the pipe once (a test that stands in for `fs.readdirSync`), a stop of a living companion does nothing and says
  that the pid belongs to another program. Expected: the process is stopped. This is for a mark that holds only a pipe, as a companion
  makes it for itself. The mark of a child also has the time of the save, so a miss there leads to the slower check by start time.
- On 2027-01-01, one full test run on Windows failed in `tests/state.test.mjs` because the mark of the lock owner had no pipe. A
  list that missed the new pipe is the likely reason. The output does not rule out a pipe that did not open or a list that failed. The test
  passed in the 15 runs after it.
- On 2027-01-01, three runs of 40 to 45 seconds on Windows with 16 programs that start and stop all the time gave no miss in 68880 looks at
  open pipes and 3444 looks at a new one. So the fault is rare, and it depends on the load of the computer.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/process.mjs`, `pipeExists`: one `fs.readdirSync` of the pipe folder. Its callers:
  - `openPipe`, for `markSelf` and `holdChild`: a miss drops a good pipe, and the mark then needs the slower check by start time;
  - `isKnownReuse`, for the owner of the state lock: a miss lets another process pass a lock that is held;
  - `matchesMark`, for `/copilot:cancel` and the end of a session: a miss on the pipe of a companion leaves it running.

## Root Cause Hypothesis

One list of the pipes is no proof that a pipe is gone, but `pipeExists` takes it as one. Confidence: high for the code, and the reason in
Windows is not known.

## Proposed Remediation

**Preferred**: `pipeExists` reads the list once more, at once, when the name is not in the first list. The pipe counts as gone only when
both lists miss it. A name in the first list costs no second read.

There is no wait and no connect. On this computer one list takes 0.6 ms with 714 pipes, so the second one should cost next to nothing against
the time limits of the state lock and of the session end. That is a measurement, not a guarantee: no read of the list has a time limit, and
the first one has none today.

A second read that fails throws, as the first one does today. Each caller already takes that as "not known": nothing is stopped, the lock
stays with its owner, and a new pipe is not used.

**Alternatives**:

- A connect to the pipe: it uses the pipe up while its holder is busy.
- A short wait before the second read: the measurement shows that it is not needed, and the callers have time limits.
- More than two reads: no case is known in which two lists in a row miss a pipe.
- A second look in each caller: three copies of one rule.

**Upstream**: codex-plugin-cc has no pipes and no marks, so it does not have this defect, and there is nothing to report there.

**Files likely to change**: `plugins/copilot/scripts/lib/process.mjs`, `tests/process.test.mjs`, `plugins/copilot/CHANGELOG.md` and the
version files (1.0.67, patch). `docs/operations.md` says that the pipe ends with its process. That stays true, so it does not change. The
README row on marks stays true too.

**Tests to add**, in `tests/process.test.mjs`, with a stand-in for the list, so all but the last one run on each system.
They use a mark that holds only a pipe:

- the first list misses the pipe and the second one has it: a stop ends the process with `taskkill`, and `isKnownReuse` says that the lock
  owner is still the same process. It is written first and must fail before the fix;
- both lists miss it: a stop leaves the pid alone, `isKnownReuse` says that the pid has a new owner, and each look reads the list twice.
  Before the fix, only the count of the reads fails;
- the first list misses it and the second read fails: a stop ends nothing and says that it could not check, and `isKnownReuse` does not
  call the owner ended. It fails before the fix;
- the first list has it: the list is read once. It passes before the fix too, and guards the fast way;
- on Windows only: the first list misses a new pipe and the second one has it: the mark of a child still gets the pipe. It must fail before
  the fix too. Both lists are stand-ins, because a real one could miss the pipe for the reason of this bug.

**Checks**: `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .`.

The present tests stay as they are.

## Risks & Considerations

- The second read costs a little time for each process that has really ended. The wait for a lock looks at its owner again and again, but
  an owner that has ended is passed after the first look.
- Two misses in a row stay possible in theory. The result is then the one of today.

## Open Questions

None.

## Constitution Check

- I. Upstream parity: met. The marks are a difference that the README names already, with its reason. This corrects them.
- II. Only reviewed code: met. The code is written here, and the normal review loops run.
- III. Copilot CLI through documented interfaces only: not relevant. No Copilot call changes.
- IV. Safe by default: met. A process is still stopped only when its mark fits. A look that fails still stops nothing.
- V. Cross-platform: met. Only Windows has these pipes. macOS and Linux do not reach this code.
- VI. Tested: met, by the tests above, with the failed second read as the failure path. The release run on Windows comes after the merge.

Mode: bug triage
