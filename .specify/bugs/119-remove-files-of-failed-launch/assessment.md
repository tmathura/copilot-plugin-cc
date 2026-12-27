# Bug Assessment: A background launch that fails leaves its files

- **Slug**: 119-remove-files-of-failed-launch
- **Created**: 2026-12-25
- **Source**: pasted text (issue #119)
- **Verdict**: valid
- **Severity**: low. The files hold the request text, and nothing ever removes them.

## Report (summarized)

A background launch writes its log and its job file before the job enters the list. When that step fails, both files stay for good.

## Reproduction

Close a session, then launch a background job with its session id and a start time before the close. The launch throws, and `jobs/` holds
a `.json` and a `.log` file of a job that no list names.

## Suspected Code Paths

- `plugins/copilot/scripts/copilot-companion.mjs` (`enqueueBackgroundTask`): the log line, `writeJobFile`, then `upsertJob`.
- `plugins/copilot/scripts/lib/tracked-jobs.mjs` (`createJobLogFile`): it makes the log and then adds a line, so it can fail after the
  file is there.
- A foreground job writes its job file inside the update, after the session check. It can leave only its log. The issue does not ask for
  that case, so it stays.

## Root Cause Hypothesis

As above. Confidence: high.

## Proposed Remediation

**Preferred**: one `try` around the steps before the worker starts: the log, its first line, `writeJobFile` and `upsertJob`. When one of
them throws, remove the job file and the log of this new id, each on its own, then throw the same error. The two paths come from the id,
so the log is found also when its creation threw. An error of the removal is dropped, because the launch error is what the user needs.
`updateState` throws nothing after its save (the release of the lock catches its errors), so an error always means that the job is not in
the list.

**Alternatives**: write the job file inside the update. The log is still made before it, and a failed save after the write leaves the file
too.

**Files likely to change**: `plugins/copilot/scripts/copilot-companion.mjs`, `tests/runtime-background-cancel.test.mjs` or the test file that has the
launch tests, `README.md`, `CHANGELOG.md` and the version files (a patch release).

**Tests to add**:

- A launch into a closed session throws the present error, starts no worker, and leaves `jobs/` as it was.
- The same when the lock is held by another process, when `state.json` cannot be read, and when the first log line, the job file or the
  save fails.
- One file that cannot be removed does not keep the other one, and the launch error stays.
- A launch that works still has both files.

## Risks & Considerations

- A process that is killed between the two steps still leaves the files.

## Constitution Check

- I. Upstream parity: met. Upstream leaves the files; the README names the difference in its entry on background launches.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. Only files of an id that this call made are removed.
- V. Cross-platform: met. The same on each system.
- VI. Tested: met. macOS is not tested: its CI job is paused by an earlier decision.

## Open Questions

None.
