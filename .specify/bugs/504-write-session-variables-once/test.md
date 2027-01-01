# Bug Verification: The session start hook adds its variables to the env file again and again

- **Slug**: 504-write-session-variables-once
- **Tested**: 2027-01-01
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix holds on version 1.0.66, with `main` (which has #503) and the change of review round 2.
The full test run had no failed test.

## Checks Performed

All on Windows, with Git Bash and Node 24.18.0. The checks ran on commit 34a454f1 plus the uncommitted change of review round 2.

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction 1 (post-fix) | `SessionStart` hook four times, same input, one env file | pass | 2 lines, each export once |
| Reproduction 2 (post-fix) | `export FOO=1` with no line end, the hook once, Git Bash reads it | pass | `FOO=1`, session id set |
| Real session (before review round 2) | `claude -p`, then a resume of it that runs `/compact` | pass | See below |
| New tests | `node --test --test-name-pattern="SessionStart\|session id with a quote" tests/runtime-hooks.test.mjs` | pass | 9 of 9 |
| Test helper that moved | `node --test tests/runtime-typed-arguments.test.mjs` | pass | 15 of 15 |
| Regression suite | `npm ci --include=dev`, then `npm test` | pass | 1263 tests, 1220 passed, 0 failed, 43 skipped |
| Type check | `npm run build` | pass | exit code 0 |
| Versions | `npm run check-version` | pass | all are 1.0.66 |
| Plugin | `claude plugin validate .` | pass | exit code 0 |
| Whitespace | `git diff HEAD --check` | pass | no problems |

A full run before the change of round 2 had one failed test: a lock mark with no pipe in `tests/state.test.mjs`. This is the fault of #505.

### Real session

The main session did this check on Windows on 2027-01-01. It ran a real `claude -p` session, then a resume of it that ran `/compact`.
It did the check on the merge commit de06f406, and again on 34a454f1 (after review round 1, before round 2), with the same result.

- With the plugin of `main` (1.0.65), the env file of the session then had 4 companion exports (each name twice).
- With this fix, it had 2 (each name once).
- A resume with `claude -p` alone did not show the fault on `main`, because the file then had each export once there too.

## Output Excerpts

- `npm test`: `tests 1263`, `pass 1220`, `fail 0`, `skipped 43`.
- Reproduction 1: `lines: 2`.
- Reproduction 2: `FOO=1 SID=s-1`.
- `npm run check-version`: `All version metadata matches 1.0.66.`
- `claude plugin validate .`: `Validation passed`.

## Residual Risks

- The lock mark test can fail again in a full run, because of the fault of #505 (a list of all pipes can miss a pipe).
- The real session was not run again after the change of review round 2. A test covers that change (a file that another program has open).
- When the file cannot be replaced, the older exports stay until the hook runs the next time.
- Not tried: `/clear`.
- Not tried: a session so long that Bash refuses a command.
- Not run on Linux or macOS here.
- A line that an older version already damaged stays as it is. The next session gets a good file.

## Recommendation

Close the bug after the merge. The symptom is gone in the hook runs, and it was gone in a real session before review round 2.
