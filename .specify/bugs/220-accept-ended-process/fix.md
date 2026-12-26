# Bug Fix: A cancel fails on a Windows that is not in English

- **Slug**: 220-accept-ended-process
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

A failed `taskkill` now also counts as "already ended" when its exit code is 128, the only number in its answer is the
pid that was asked for, and that process is gone. The check of the English text did not change. Patch release 1.0.53.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/process.mjs` | modified | `terminateProcessTree`, the branch for an answer that names no process; the notice at the top |
| `tests/process.test.mjs` | test added | one test with six cases, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.53 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.53 |

## Tests Added or Updated

In `tests/process.test.mjs`: "terminateProcessTree on Windows accepts an answer in another language only for a process
that has ended". No existing test changed. Its cases, all with a simulated `taskkill`:

- The German answer with exit code 128 and an ended process: no error, `delivered` is false.
- The same answer, but the process is alive: an error with the text of `taskkill`.
- An answer that also holds the number of another process: an error.
- The German answer with exit code 1: an error.
- Exit code 128 with no text: an error.
- A longer number that holds the pid: an error.

The test was written first. On the old code it failed at the first case, so the other five did not run there. They
guard the limits of the new check.

The present test with exit code 1 ("Zugriff verweigert") still passes.

## Local Verification

- `node --test tests/process.test.mjs` → 57 pass, 0 fail, 6 skipped (not for Windows)
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.53."
- `git diff --check` → exit 0
- The reproduction of the assessment, as a script: on the old code the German answer gives an error. On the new code it
  gives no error, and `delivered` is false. The real `taskkill` of an English Windows gives the same result on both.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

None.

## Follow-ups

None. A real Windows in another language was not tried, as the assessment says.
