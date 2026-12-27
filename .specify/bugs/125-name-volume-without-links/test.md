# Bug Verification: A volume without hard links gives a wrong lock error

- **Slug**: 125-name-volume-without-links
- **Tested**: 2026-12-27
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. All checks passed. The volume was simulated with a replaced `fs.linkSync`. No real exFAT
volume was used.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script where every `fs.linkSync` gives `EPERM` | pass | The update ends after 66 ms and says that no hard link could be made in the state folder. |
| Reproduction (old code) | the same script on the code of `origin/main` | bug shown | It ends after 5052 ms and says to delete a lock file that does not exist. |
| New / updated tests | `tests/state.test.mjs`, in the full run | pass | 81 pass, 0 fail, 4 skipped. |
| New tests on old code | the branch's `tests/state.test.mjs` on the code of `origin/main`, with `node --test` | fails as expected | 85 tests: 72 pass, 9 fail, 4 skipped. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 881 tests: 837 pass, 0 fail, 44 skipped. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.56. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| Whitespace check | `git diff --check origin/main` on the code, tests and docs | pass | Exit 0. |

The test files ran in parallel, not one by one. The SessionEnd test file ran first, in parts, at most 3 runs at the same
time. Then the other files with a time limit ran, at most 5 at the same time. Then the rest ran, at most 10 at the same
time.

## Output Excerpts

Reproduction on the fixed code:

    66 ms: No hard link could be made in the state folder <tmp>\data\state\ws-c4d424f0fbe9ad75: EPERM: operation not permitted, link. The state was not changed. Move the state to a folder on a volume that allows hard links (docs/configuration.md).

Reproduction on the old code:

    5052 ms: Timed out after 5000 ms waiting for the state lock <tmp>\data\state\ws-5f6688c133851a4d\state.json.lock. The state was not changed. The lock has no readable owner; if no Copilot companion is running, delete it and retry.

Full run, 42 test runs:

    tests: 881, pass: 837, fail: 0, cancelled: 0, skipped: 44

Tests that fail on the old code:

- a volume that refuses every hard link ends the update after one pause, and the error names the cause
- a volume that fails the test link with another error ends the update after one pause, and the error names the cause
- a volume that refuses every hard link with EISDIR ends the update at once, and the error names the cause
- a volume that refuses every hard link with ENOTSUP ends the update at once, and the error names the cause
- a volume that refuses every hard link with EISDIR ends the update at once when the time limit is already over, and the
  error names the cause
- a dead lock on a volume that refuses every link with EISDIR ends the update at once and stays
- a dead lock on a volume that refuses the link of the reclaim file with EISDIR ends the update at once and stays
- a lock name that Windows still deletes is waited for after one test link whose removal works
- a lock name that Windows still deletes is waited for after one test link whose removal fails

## Residual Risks

- No real exFAT or FAT32 volume and no shared folder of a virtual machine was used. That these give `EISDIR` or
  `ENOTSUP` was not checked here. The tests only simulate these codes.
- The reproduction script uses `EPERM` only. The tests cover `EISDIR` and `ENOTSUP`.
- The checks ran on Windows only. The change is for Windows only. Linux and macOS were not tested here.
- 44 tests were skipped.

## Recommendation

Close the bug. The reproduction passed and no test of the fixed code failed.
