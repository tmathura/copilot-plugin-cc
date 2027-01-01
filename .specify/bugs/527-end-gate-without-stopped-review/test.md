# Bug Verification: The review gate stays alive when its review process cannot be stopped

- **Slug**: 527-end-gate-without-stopped-review
- **Tested**: 2027-01-01
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce with the fix. The hook ends by itself after its answer, on the time limit and on the signal, also when its stops fail. The full
test suite had no failures.

## Checks Performed

All on Windows (Node 24), on commit bc348535 with an uncommitted correction of text in `docs/operations.md`, `assessment.md` and `fix.md`, unless a row says Linux.
No code and no test changed since the Linux runs.

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | the new test, cases `limit` and `signal` | pass | it runs the whole hook with its stops made to fail |
| New / updated tests | `node --test tests/runtime-gate-stop.test.mjs` | pass | 16 tests, 15 passed, 0 failed, 1 skipped |
| Regression suite | `node --test --test-concurrency=4 tests/*.test.mjs` | pass | 1324 tests, 1281 passed, 0 failed, 43 skipped |
| Type check | `npm run build` | pass | exit code 0 |
| Versions | `npm run check-version` | pass | all are 1.0.74 |
| Plugin | `claude plugin validate .` | pass | exit code 0 |
| Linux (main session) | `node --test tests/runtime-gate-stop.test.mjs` | pass | Node 22 in a container, no network: 16 tests, 16 passed, 0 failed, 0 skipped |

The full suite ran with 4 test files at a time in place of `npm test`, because this computer is slow.

The one skipped test in `runtime-gate-stop.test.mjs` needs SIGTERM, which Windows does not have. It passed on Linux.

## Reproduction

The new test does the steps of the assessment with the fake Copilot CLI. The signal goes to the handler inside the hook's process.

The main session also did this on Linux:

- Before the correction of the test, with the call of `releaseChild` taken out of the hook, both cases failed with "The hook did not end by itself."
- After the run with the corrected test, no node process was left.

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

- macOS was not checked.
- The 43 skipped tests did not run on Windows.
- The reproduction used the fake Copilot, not the real Copilot CLI.

## Recommendation

The fix is verified. Go on to the commit, and let CI run `npm test`.
