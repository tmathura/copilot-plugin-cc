# Bug Verification: A finished job stays running when its job file cannot be written

- **Slug**: 219-save-final-job-status
- **Tested**: 2026-12-25
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The two cases of the issue no longer happen. All checks that ran passed. No test failed.
The checks ran on commit `9bbee7c` with main merged in and not committed. The merge holds only history files.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script that shows both cases of the issue | pass | The script makes the write fail itself. No real full disk was used. |
| New tests | `tests/tracked-jobs.test.mjs` | pass | 25 tests, 25 pass, 0 fail, 0 skipped. `fix.md` lists the twelve new tests. |
| Regression suite | all 27 test files, in parallel, one process for each file | pass | 698 tests, 655 pass, 0 fail, 0 cancelled, 43 skipped |
| Install | `npm ci --include=dev` | pass | exit 0 |
| Type check | `npm run build` | pass | exit 0. It does not check `tracked-jobs.mjs`. |
| Versions | `npm run check-version` | pass | exit 0 |
| Plugin | `claude plugin validate .` | pass | exit 0 |

## Output Excerpts

Case 1 (the job file cannot be written, exit status 0):

- State entry: `completed`, `pid` null, `copilotPid` null. The error message says that the result could not be saved in
  the job file, with the reason. It says "If the job log has it, it is only there", with the path of the log.
- Job log: holds the final output.
- Old job file: still `running` with the old process id.

Case 2 (damaged job file, Copilot still runs):

- State entry and job file: both `failed`, `pid` null, `copilotPid` 4242.

Other checks:

```
All version metadata matches 1.0.34.
✔ Validation passed
```

## Residual Risks

- The old job file still says `running` after case 1. The assessment expects this, because the file cannot be written.
- The script does not cover a log write that fills the disk. `fix.md` lists two tests for it, with a made-up failure.
- Tests ran on Windows only. Linux and macOS were not run here.
- 43 tests were skipped.
- `npm test` itself was not run. The same test files ran in parallel instead.
- The script and the tests were not run against the code from before the fix in this step. `fix.md` records that result.

## Recommendation

The fix is verified on Windows. Check that the CI run on Linux passes before the merge.
