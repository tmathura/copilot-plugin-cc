# Bug Verification: A slow taskkill is reported as a failed stop

- **Slug**: 506-slow-taskkill-more-time
- **Tested**: 2027-01-01
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. For a `taskkill` whose caller gives no deadline, one that needs 10 s now counts as a stop,
and one that never ends fails at 12 s. The clean-up at the end of a session keeps its own, shorter limit (at most 10 s
for the stops), which this fix does not change. The whole test run on this computer, with 4 test files at a time, had
no failed test.

## Checks Performed

All on Windows, with Git Bash and Node 24.18.0. The checks ran on commit bc218d76 plus an uncommitted change of text
in the changelog and in the fix notes. No code changed since the fix was committed.

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | the reproduction of the assessment, with no deadline from the caller | pass | 1 s and 10 s are stopped; a `taskkill` that never ends fails at 12000 ms. The 12 s are only for a caller with no deadline. The clean-up at the end of a session keeps its own limit (at most 10 s for the stops) |
| New and changed tests | part of the regression suite | pass | all three in `tests/process.test.mjs` |
| Install | `npm ci --include=dev` | pass | exit code 0 |
| Regression suite | `node --test --test-concurrency=4 tests/*.test.mjs` | pass | exit code 0; 1294 tests, 1251 passed, 0 failed, 43 skipped |
| Type check | `npm run build` | pass | exit code 0 |
| Versions | `npm run check-version` | pass | all are 1.0.71 |
| Plugin | `claude plugin validate .` | pass | exit code 0 |
| Whitespace | `git diff HEAD --check` | pass | no problems |

## Output Excerpts

- The test run: `tests 1294`, `pass 1251`, `fail 0`, `skipped 43`.
- The reproduction: `1000 stopped`, `10000 stopped`, and
  `Infinity failed: taskkill /PID 1234 /T /F did not end within 12000 ms.`
- `npm run check-version`: `All version metadata matches 1.0.71.`
- `claude plugin validate .`: `Validation passed`.

## Earlier Full Runs

CI passed plain `npm test` on Linux and Windows for commit c594c2e4, which holds the same code.

On commit c594c2e4, a run on this computer with 8 test files at a time had 1294 tests, 1251 passed, 0 failed and 43
skipped.

A run on commit bc218d76 with the same change of text, with 8 test files at a time, had 1294 tests, 1250 passed,
1 failed and 43 skipped. The failed test was "a run with a failed result fails at a time limit that ends while another
process holds the output open" in `tests/prompt-mode.test.mjs`: `exit 8677 ms, end 17987 ms`, so the program ended
after the limit of 8000 ms. The fix does not touch that test or its code. The test passed 3 of 3 times alone. The
computer used the power plan "Silent".

Two more runs of `npm test` on this computer ran on the same code. The computer used the power plan "Silent" during the
second run, and Windows Disk Cleanup was at work on the disk.

The first run had one failed test: "a run that times out with part of a line kept keeps its timeout error" in
`tests/prompt-mode.test.mjs`. It gives a new program 500 ms to start and write, which was too short in that run. The fix
does not touch that test or its code, and the test passed 8 of 8 times alone.

The second run had 1294 tests, 1250 passed, 1 failed and 43 skipped. The failed test was "a problem that check returns
never holds sensitive text of a file" in `tests/history.test.mjs`: `check took too long`, over its limit of 2 s, on the
slow computer. The fix does not touch that test or the script, and the test passed when run alone.

## Residual Risks

- No real slow `taskkill` was tried. A stand-in said how long it needs.
- No test checks the sum of the waits of the gate.
- `npm test` in its normal form did not pass fully on this computer. Tests with time limits can fail on this computer
  when it is slow.
- Not run on macOS. On Linux only by CI.

## Recommendation

Close the bug after the merge. The symptom is gone, and the last full run had no failed test. Check that CI passes
`npm test` on the commit to be merged.
