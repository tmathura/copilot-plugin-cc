# Bug Fix: The session start hook adds its variables to the env file again and again

- **Slug**: 504-write-session-variables-once
- **Fixed**: 2026-12-31
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

`appendEnvVar` now reads the env file, takes out the older exports of the same name that the hook wrote, and adds the new
export at the end. The rest of the file stays as it is, byte for byte. When its last line has no line end, the hook adds one first.
Patch release 1.0.66.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/session-lifecycle-hook.mjs` | modified | `appendEnvVar` replaces its older exports and writes with `writeFileAtomic`; new helper `readEnvFile`; file notice updated |
| `tests/runtime-hooks.test.mjs` | added tests | nine tests, with the helpers `startSession` and `readInBash`; file notice updated |
| `tests/helpers.mjs` | modified | `findBash` moved here and exported |
| `tests/runtime-typed-arguments.test.mjs` | modified | imports `findBash` |
| `README.md` | modified | "Differences from the Codex plugin" |
| `docs/architecture.md` | modified | "Hooks" |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.66 |

## Tests Added or Updated

All in `tests/runtime-hooks.test.mjs`. No present test changed.

- "SessionStart writes each export once, also when it runs again with the same input": the first test, written before the fix.
- "a session id with a quote and a line break is replaced whole, and the last one wins": `bash` reads the file after each run.
- "SessionStart takes old copies of its exports out and keeps the lines of others": also a copy with a line break in its value, and
  one with no line end.
- "SessionStart starts a new line after a last line with no line end": `bash` gets the value of the other program and the new ones.
- "SessionStart wins over a later export of the same name in another form".
- "SessionStart keeps a byte of others that is not UTF-8".
- "SessionStart fails with the error when CLAUDE_ENV_FILE is a folder, and leaves nothing next to it".

## Local Verification

All on Windows.

- Before the fix, the first test failed with "Expected values to be strictly equal": the file had both exports three times. With all new
  tests and the old hook, the first four failed and the last three passed, as the assessment says.
- After the fix, the seven new tests and the present SessionStart test pass (8 of 8).
- `npm run build` → passed; `npm run check-version` → all versions are 1.0.65; `git diff --check` → no problems.
- First run of `node --test tests/runtime-hooks.test.mjs tests/runtime-typed-arguments.test.mjs` → exit code 1: 69 tests, 67 passed,
  1 failed, 1 skipped. The failed test is "SessionEnd stops three running jobs within 5 s, also a Copilot whose companion is dead, and
  removes only those jobs": "Condition not met within 2000 ms", in the wait for the connections of the stopped processes to close.
- That test alone, in a copy of `main`: exit code 1, the same failure. Each `taskkill` of the two live jobs was cut off at the hook's limit of
  2 seconds for all stops, so their processes stayed. One `taskkill` takes 1.5 to 2 seconds on this computer.
- Second run, one file after the other: `node --test tests/runtime-hooks.test.mjs` → exit code 1: 54 tests, 52 passed, 1 failed,
  1 skipped. The same test failed at the same wait. `node --test tests/runtime-typed-arguments.test.mjs` → exit code 0: 15 tests, 15 passed.
- The whole file `tests/runtime-hooks.test.mjs`, run in turn by the main session: this test failed 3 of 3 times on `main` and 3 of 3 times on
  this branch, and no other test failed. So the fault was there before this fix.

## Deviations from Assessment

- 2027-01-01: #503 went first and took the version 1.0.65, so this fix is 1.0.66. The branch has `main` with #503 now. The code of this fix
  did not change. The results under "Local Verification" are from before that; `test.md` has the results with #503.
- 2027-01-01, review round 1: on Windows, the file cannot be replaced while another program has it open. The hook then failed and wrote
  nothing, where the old version could still add its lines. So the hook got a write in place after half a second.
- 2027-01-01, review round 2: a write in place empties the file first, so a second error could lose the lines of others. Now the hook adds its
  export at the end in this case, as the old version did, after any error of the replacement. The older exports of the same name stay until the
  hook runs the next time. `lib/state.mjs` has no change any more. The test "SessionStart adds its exports while another program has the env
  file open, and cleans the file the next time" shows both.
- 2027-01-01, review round 3: while the file cannot be replaced, each run added the same export again. Now the hook adds nothing when the last
  export of this name in the file is the new one already. The same test runs the hook twice while the file is open.
- 2027-01-01, review round 4: that check missed a later change of the variable in another form, and took a comment for the export. Now the hook
  adds nothing only when the last place in the file with the name of the variable is the new export itself. A new test, "SessionStart wins over
  a later change of its variable while another program has the env file open", has four such forms.

## Follow-ups

None. The failed test showed the fault of #503, which is on `main` now.
