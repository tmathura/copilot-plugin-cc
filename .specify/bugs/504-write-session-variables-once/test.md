# Bug Verification: The session start hook adds its variables to the env file again and again

- **Slug**: 504-write-session-variables-once
- **Tested**: 2027-01-01
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. The fix holds on version 1.0.66, with `main` (which has #503) merged into the branch. No test failed.

## Checks Performed

All on Windows, with Git Bash and Node 24.18.0.

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction 1 (post-fix) | `session-lifecycle-hook.mjs SessionStart` four times, same input, one env file | pass | 2 lines, each export once |
| Reproduction 2 (post-fix) | `export FOO=1` with no line end, the hook once, then Git Bash reads the file | pass | `FOO=1`, and the session id is set |
| Real session (done by the main session) | `claude -p`, then a resume of it that runs `/compact` | pass | See below |
| New tests | `node --test --test-name-pattern="SessionStart\|session id with a quote" tests/runtime-hooks.test.mjs` | pass | 8 of 8 |
| Test helper that moved | `node --test tests/runtime-typed-arguments.test.mjs` | pass | 15 of 15 |
| Regression suite | `npm ci --include=dev`, then `npm test` | pass | 1262 tests, 1219 passed, 0 failed, 43 skipped |
| Type check | `npm run build` | pass | exit code 0 |
| Versions | `npm run check-version` | pass | all are 1.0.66 |
| Plugin | `claude plugin validate .` | pass | exit code 0 |
| Whitespace | `git diff --cached --check` | pass | no problems |

### Real session

The main session did this check on Windows on 2027-01-01. It ran a real `claude -p` session, then a resume of it that ran `/compact`.

- With the plugin of `main` (1.0.65), the env file of the session then had 4 companion exports (each name twice).
- With this fix, it had 2 (each name once).
- A resume with `claude -p` alone did not show the fault on `main`, because the file then had each export once there too.

## Output Excerpts

- `npm test`: `tests 1262`, `pass 1219`, `fail 0`, `skipped 43`.
- Reproduction 1: `lines: 2`.
- Reproduction 2: `FOO=1 SID=s-1`.
- `npm run check-version`: `All version metadata matches 1.0.66.`
- `claude plugin validate .`: `Validation passed`.

## Residual Risks

- Not tried: `/clear`.
- Not tried: a session so long that Bash refuses a command.
- Not run on Linux or macOS here.
- A line that an older version already damaged stays as it is. The next session gets a good file.

## Recommendation

Close the bug after the merge. The symptom is gone in the hook runs and in a real session.
