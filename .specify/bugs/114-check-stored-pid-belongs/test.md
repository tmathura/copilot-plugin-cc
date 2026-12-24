# Bug Verification: a stop can end another program that got the pid of an ended job

- **Slug**: 114-check-stored-pid-belongs
- **Tested**: 2026-12-24
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. Cancel and SessionEnd leave another program on a job's pid alive. No
regressions were found on Windows 11. These results are from after the changes of PR review round 1.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | `node --test --test-reporter=tap --test-name-pattern "now has a job's pid" tests/runtime-jobs.test.mjs tests/runtime-hooks.test.mjs` | pass | Real processes. The other program stayed alive. |
| New / updated tests | `npm run test:short` | pass | The fix's tests are part of this run. |
| Regression suite | `npm run test:short` | pass | All test files. Exit 0. |
| Lint / type-check | `npm run build` | pass | Exit 0. |
| Versions | `npm run check-version` | pass | All match 1.0.29. |
| Plugin | `claude plugin validate .` | pass | Validation passed. |
| Load check | Test "SessionEnd stops three running jobs" in loops under load, after review round 3 (run by the main session) | pass | Not repeated after PR review round 1. |
| CI on Linux and Windows | CI of the PR's first head, before the change of PR review round 1 | pass | Ubuntu and Windows. |
| Real Copilot CLI | Cancel of running background read-only tasks (run by the main session) | pass | See below. |
| Constrained Language Mode | The PowerShell script, by hand in round 2; unchanged since (see fix.md) | pass | It works in this mode and gives a start time for pid 4. |

## Output Excerpts

Reproduction:

```
ok 1 - SessionEnd does not stop a program that now has a job's pid; it removes that job, and notes the pid in one that stays
ok 2 - a cancel does not stop a program that now has a job's pid, and says so
# pass 2
# fail 0
```

Version check: `All version metadata matches 1.0.29.`

Load check, run by the main session on Windows 11 after review round 3. PR review round 1 does not touch
the code of SessionEnd, so it was not repeated: five loops at once for 40 s. All 60 runs passed. In
none of them did the hook start a `taskkill` for the pid of the companion that was killed before.

Real Copilot CLI, run by the main session on Windows 11: a cancel with a live companion took 0.8 s. A
cancel after its companion was killed took 0.1 s. Both exited with 0, and no process was left. The
second cancel was too fast for a start time lookup, so Copilot had probably ended by itself by then. It
does not prove the lookup. Only the tests do.

## Residual Risks

- The load check did not meet a real reuse. No dead pid was in use again at the start of a hook. The
  tests make that case on purpose.
- The real Copilot run did not prove the start time lookup.
- macOS was not checked. Its CI job is paused (#244).
- The Linux-only parts (`/proc` and the real `ps`) did not run here. They ran in CI on Ubuntu, on the
  PR's first head. CI has not run on the change of PR review round 1 yet.
- For a job that an older version had already cancelled, a new cancel can fail until the process on
  that pid has ended. `docs/operations.md` says what to do.
- A cancel can also fail when the process on the pid started up to 1 second after the save. The same
  advice applies.

## Recommendation

The fix is verified on Windows 11. Push the change of PR review round 1 and let CI pass on it before the
merge. Do the release run after the merge.
