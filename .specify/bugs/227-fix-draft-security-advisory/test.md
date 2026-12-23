# Bug Verification: a git.exe in the reviewed repo can run in place of the real git on Windows

- **Slug**: 227-fix-draft-security-advisory
- **Tested**: 2026-12-23
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug no longer reproduces: with copies of Node named `git.exe` and `taskkill.exe` in the working
folder, the real programs run. The tests, the build, the version check and the plugin validation passed.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | By hand, as in the assessment, in a new temp folder outside the checkout | pass | Real `git` and `taskkill` ran; the temp folder was removed |
| New / updated tests | `node --test --test-reporter=spec tests/process.test.mjs` | pass | 49 tests, 44 passed, 0 failed, 5 skipped; the new test passed |
| Regression suite | `npm run test:short` | pass | Exit 0; the dot reporter prints no counts |
| Lint / type-check | `npm run build` | pass | Exit 0 |
| Versions | `npm run check-version` | pass | All version metadata is 1.0.27 |
| Plugin validation | `claude plugin validate .` | pass | Validation passed |

## Output Excerpts

Reproduction on Windows with Node 24.21.0. The variable was deleted in the Node process before it
imported `process.mjs`. Then `runCommand("git", ["--version"], { cwd })` and
`runCommandAsync("taskkill", ["--version"], { cwd })` ran:

```text
variable after import: 1
git:      status 0, "git version 2.56.0.windows.2"
taskkill: status 1, "ERROR: Invalid argument/option - '--version'. Type "TASKKILL /?" for usage."
```

The `taskkill` result is the usage error of the real program, which the assessment expects. A Node copy
would print `v24.21.0`.

## Residual Risks

- No real review ran. The release run on Windows in the assessment is still open.
- The reproduction and the new test ran on Windows only. The new test is skipped on other systems.
- This check did not run the new test without the fix. `fix.md` records that it failed before the fix.

## Recommendation

The fix is verified for the reported symptom. Go on with the checks before the merge that the issue
lists, then the release steps in the assessment.
