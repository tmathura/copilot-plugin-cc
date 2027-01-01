# Bug Verification: The session start hook adds its variables to the env file again and again

- **Slug**: 504-write-session-variables-once
- **Tested**: 2027-01-01
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix holds on version 1.0.66, with `main` (which has #503) and the change of review round 1.
The first full test run had 1 failed test, a known fault of #505. The second full run had no failed test.

## Checks Performed

All on Windows, with Git Bash and Node 24.18.0. The checks ran on the merge commit de06f406 plus the uncommitted change of review round 1.

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction 1 (post-fix) | `session-lifecycle-hook.mjs SessionStart` four times, same input, one env file | pass | 2 lines, each export once |
| Reproduction 2 (post-fix) | `export FOO=1` with no line end, the hook once, then Git Bash reads the file | pass | `FOO=1`, and the session id is set |
| Real session (before review round 1) | `claude -p`, then a resume of it that runs `/compact` | pass | See below |
| New tests | `node --test --test-name-pattern="SessionStart\|session id with a quote" tests/runtime-hooks.test.mjs` | pass | 9 of 9 |
| Test helper that moved | `node --test tests/runtime-typed-arguments.test.mjs` | pass | 15 of 15 |
| Regression suite, first run | `npm ci --include=dev`, then `npm test` | fail | 1263 tests, 1219 passed, 1 failed, 43 skipped |
| Regression suite, second run | `npm test` | pass | 1263 tests, 1220 passed, 0 failed, 43 skipped |
| Type check | `npm run build` | pass | exit code 0 |
| Versions | `npm run check-version` | pass | all are 1.0.66 |
| Plugin | `claude plugin validate .` | pass | exit code 0 |
| Whitespace | `git diff HEAD --check` | pass | no problems |

### The failed test of the first run

- The test is "a lock names its owner's mark, and a live owner keeps the lock, also when the lookup fails" (`tests/state.test.mjs`).
- It got a mark with no pipe.
- This is the fault of #505: on Windows, one list of all pipes can miss a pipe that exists while other programs start and stop.
- The main session ran this test alone 15 times, and it passed each time.
- The fix of #504 does not touch that code. In `lib/state.mjs` it only exports `isBusyFileError`.

### Real session

The main session did this check on Windows on 2027-01-01, on the merge commit de06f406, before the change of review round 1.
It ran a real `claude -p` session, then a resume of it that ran `/compact`.

- With the plugin of `main` (1.0.65), the env file of the session then had 4 companion exports (each name twice).
- With this fix, it had 2 (each name once).
- A resume with `claude -p` alone did not show the fault on `main`, because the file then had each export once there too.

## Output Excerpts

- `npm test`, first run: `tests 1263`, `pass 1219`, `fail 1`, `skipped 43`.
- `npm test`, second run: `tests 1263`, `pass 1220`, `fail 0`, `skipped 43`.
- Reproduction 1: `lines: 2`.
- Reproduction 2: `FOO=1 SID=s-1`.
- `npm run check-version`: `All version metadata matches 1.0.66.`
- `claude plugin validate .`: `Validation passed`.

## Residual Risks

- The lock mark test can fail again in a full run, because of the fault of #505 (a list of all pipes can miss a pipe).
- The real session was not run again after the change of review round 1. A test covers that change (a file that another program has open).
- Not tried: `/clear`.
- Not tried: a session so long that Bash refuses a command.
- Not run on Linux or macOS here.
- A line that an older version already damaged stays as it is. The next session gets a good file.

## Recommendation

Close the bug after the merge. The symptom is gone in the hook runs, and it was gone in a real session before review round 1.
