# Bug Verification: the git config of a reviewed repo can start a program through git log

- **Slug**: 335-fix-second-security-advisory
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix held, and the full checks showed no failed test. The tested code is the fix as it is
in the working tree, not yet committed.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the case of the assessment | pass | With `log.showSignature` set to `false` and to `true`, the stand-in program did not start, and its text was not in the context. |
| Reproduction (without the fix) | the same script on main | pass | With `true`, the program started and its text was in the context. With `false`, neither was so. |
| New / updated tests | `tests/git.test.mjs`, as part of the full run | pass | 83 tests: 82 pass, 0 fail, 1 skipped. The new test passed. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 833 tests: 789 pass, 0 fail, 44 skipped. The SessionEnd test file ran first, in parts, at most 3 at the same time. Then the other files with a time limit ran, at most 5. Then the rest ran, at most 10. No test failed on its time limit. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.50. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| Diff check | `git diff --check` | pass | Exit 0. |

## Output Excerpts

Reproduction with the fix (exit 0):

    log.showSignature=false: program started: false; its text in the context: false
    log.showSignature=true: program started: false; its text in the context: false

Reproduction on main (exit 0):

    log.showSignature=false: program started: false; its text in the context: false
    log.showSignature=true: program started: true; its text in the context: true

Full run (42 test runs):

    tests: 833
    pass: 789
    fail: 0
    cancelled: 0
    skipped: 44
    result: PASS

## Residual Risks

- The checks ran on Windows only. macOS and Linux were not checked here.
- The reproduction and the new test use the OpenPGP format with a stand-in signature. The SSH and X.509 formats were not run.
- A real review with Copilot was not run.
- 44 tests were skipped.
- The clean filters of the repo's config still start in a review of the working tree. This ticket does not change that.

## Recommendation

Close the bug after the merge and the release steps of the assessment. The reproduction and the checks passed.
