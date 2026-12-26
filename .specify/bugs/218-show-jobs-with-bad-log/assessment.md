# Bug Assessment: One job log that cannot be read hides every job

- **Slug**: 218-show-jobs-with-bad-log
- **Created**: 2026-12-25
- **Source**: pasted text (issue #218)
- **Verdict**: valid
- **Severity**: medium. The status command shows no job at all.

## Report (summarized)

`readJobProgressPreview` reads the log of a job with no error handling. One log that cannot be read ends the whole status command.

## Reproduction

A job whose log path is a folder: `/copilot:status` ends with `EISDIR`. The issue reproduced the function; the new test shows the command.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/job-control.mjs:64` (`readJobProgressPreview`): the only read of a log.

## Root Cause Hypothesis

As above. Confidence: high.

## Proposed Remediation

**Preferred**: an error of the read gives no lines, as a missing log does. The check with `existsSync` stays: it also refuses a damaged
entry whose `logFile` is a number, which `readFileSync` would take as an open file.

**Alternatives**: show the read error in the status. The issue asks for a job with no progress lines.

**Files likely to change**: `plugins/copilot/scripts/lib/job-control.mjs`, `tests/runtime-jobs.test.mjs`, `README.md` ("Differences from
the Codex plugin"), `plugins/copilot/CHANGELOG.md` and the version files (1.0.49, patch).

**Tests to add**: three jobs, and the log path of one running job is a folder. `/copilot:status` ends with exit code 0 and lists all three.
With `--json`, the bad one has an empty `progressPreview`, and another one still has its lines. `/copilot:status <id>` of the bad one
works too, with no progress block. A failed job whose log is missing is listed as before.

## Risks & Considerations

- The user is not told that the log cannot be read. The status still shows its path.

## Constitution Check

- I. Upstream parity: met. Upstream has the same defect. The README names the difference.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met.
- V. Cross-platform: met. A folder in place of the log cannot be read on any system.
- VI. Tested: met.

## Open Questions

None.
