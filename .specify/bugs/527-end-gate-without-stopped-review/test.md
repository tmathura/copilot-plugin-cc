# Bug Verification: The review gate stays alive when its review process cannot be stopped

- **Slug**: 527-end-gate-without-stopped-review
- **Tested**: 2027-01-02
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce with the fix. The hook ends by itself after its answer, on the time limit and on the signal, also when its stops fail. The full
test suite had no failures on this computer.

## Checks Performed

All on Windows (Node 24), on commit a0e00fd8 with an uncommitted correction of the cleanup in `tests/runtime-gate-stop.test.mjs` (and of text in
`fix.md`), unless a row says Linux. The Linux run used this same version of the test.

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | the new test, cases `limit` and `signal` | pass | it runs the whole hook with its stops made to fail |
| New / updated tests | `node --test tests/runtime-gate-stop.test.mjs` | pass | 16 tests, 15 passed, 0 failed, 1 skipped |
| Regression suite | `node --test --test-concurrency=4 tests/*.test.mjs` | pass | 1324 tests, 1281 passed, 0 failed, 43 skipped |
| Type check | `npm run build` | pass | exit code 0 |
| Versions | `npm run check-version` | pass | all are 1.0.74 |
| Plugin | `claude plugin validate .` | pass | exit code 0 |
| Linux (workflow session) | `node --test tests/runtime-gate-stop.test.mjs` | pass | `node:22-bookworm` container: exit code 0, 16 tests, 16 passed, 0 skipped, no node process left |

The full suite ran with 4 test files at a time in place of `npm test`, because this computer is slow.

The one test in `runtime-gate-stop.test.mjs` that is skipped on Windows needs SIGTERM, which Windows does not have. It ran on Linux.

## Reproduction

The new test does the steps of the assessment with the fake Copilot CLI. The signal goes to the handler inside the hook's process.

The workflow session also ran the test without the fix, with the call of `releaseChild` taken out of the hook:

- Windows, in a copy, with the cleanup for Windows as it is now: both cases failed after about 23.5 s with "The hook did not end by itself.", and no process was left.
- Linux, with the earlier version of the cleanup: both cases failed with the same message. The cleanup for Linux does the same now as it did then.

## Output Excerpts

```
ℹ tests 1324
ℹ pass 1281
ℹ fail 0
ℹ cancelled 0
ℹ skipped 43
All version metadata matches 1.0.74.
✔ Validation passed
```

## Residual Risks

- CI on Windows failed twice for head 3c407102, each time in one test of `tests/runtime-jobs.test.mjs` that this branch does not change (lines 897 and
  990). The cause is not known.
- macOS was not checked.
- The 43 skipped tests did not run on Windows.
- The reproduction used the fake Copilot, not the real Copilot CLI.

## Recommendation

The fix is verified. Commit the correction of the test, and let CI run `npm test`. Look at the CI result on Windows because of the two failures above.
