# Bug Fix: One job log that cannot be read hides every job

- **Slug**: 218-show-jobs-with-bad-log
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

When the log of a job cannot be read, the job now has no progress lines, as with a missing log. The status command
shows every job. Patch release 1.0.49.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/job-control.mjs` | modified | `readJobProgressPreview` catches an error of the read; the notice at the top names the change |
| `tests/runtime-jobs.test.mjs` | test added | one test, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.49 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.49 |

## Tests Added or Updated

No existing test changed. The new one is in `tests/runtime-jobs.test.mjs`:

- "a job log that cannot be read does not hide any job from the status". It has a running job whose log is a folder,
  a running job with a good log, and a failed job whose log is missing. It checks the full status, the status with
  `--json` and the status of the job with the bad log.

The test was written first. On the old code it failed with `EISDIR`.

## Local Verification

- `node --test tests/runtime-jobs.test.mjs` → 29 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.49."
- `git diff --check` → exit 0
- The reproduction of the assessment, as a script: on the old code, `status` and `status <id>` ended with exit code 1
  and `EISDIR`. Now both end with exit code 0, and `status` lists all three jobs.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

None.

## Follow-ups

None.
