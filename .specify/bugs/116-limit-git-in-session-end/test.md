# Bug Verification: A git that blocks makes the SessionEnd hook lose the session close

- **Slug**: 116-limit-git-in-session-end
- **Tested**: 2026-12-26
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. With a blocked git, the hook records the close and ends well inside 5 seconds. The checks
showed no failed test. These checks ran again after review round 4.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | a script with the steps of the assessment, started from a subfolder | pass | Blocked git: 1072 ms, exit 0, one git call, the session is closed. Healthy git: 87 ms, one git call, the session is closed. |
| New / updated tests | `tests/runtime-hooks.test.mjs` | pass | From the full run below: 38 pass, 0 fail. The twelve new tests are among them. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 757 tests: 714 pass, 0 fail, 43 skipped. The test files ran in parallel, not one by one. Files with a time limit ran first, at most 5 runs at the same time. Then the rest ran, at most 10 at the same time. The slow files ran in four parts each. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.38. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |

## Output Excerpts

Reproduction:

```
blocked git: 1072 ms, exit 0, signal null, git calls 1, state folders 1, closed: 1
healthy git: 87 ms, exit 0, signal null, git calls 1, state folders 1, closed: 1
```

Full run (42 test runs):

```
tests: 757
pass: 714
fail: 0
cancelled: 0
skipped: 43
result: PASS
```

## Residual Risks

- The checks ran on Windows only. macOS was not checked, and its CI job is paused in this repository.
- A real blocked network drive or sleeping drive was not tried. A preload file stood in for a blocked git.
- The reproduction has no running job. The new test with a git that cannot be stopped covers the stop of a job.
- The reproduction does not use `core.worktree`, `GIT_DIR`, `GIT_WORK_TREE`, a deleted subfolder or a git that starts
  slowly. The new tests cover these cases of review rounds 1 to 4.
- 43 tests were skipped.
- The limits named in the assessment stay: a healthy git that needs more than 1 second counts as blocked, and the file
  reads and the start of the git process have no time limit.

## Recommendation

Close the bug. The reproduction and the checks passed.
