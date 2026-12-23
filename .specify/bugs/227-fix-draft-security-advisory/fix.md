# Bug Fix: a git.exe in the reviewed repo can run in place of the real git on Windows

- **Slug**: 227-fix-draft-security-advisory
- **Fixed**: 2026-12-23
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

On Windows, `process.mjs` now sets `NoDefaultCurrentDirectoryInExePath` in the plugin's own process
when it loads. So `git` and `taskkill` come only from the PATH, never from the working folder. Patch
release 1.0.27.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/process.mjs` | modified | sets the variable on Windows; file notice updated |
| `tests/process.test.mjs` | added test | Windows only |
| `README.md` | modified | new item in "Differences from the Codex plugin" |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.27 |

## Tests Added or Updated

- `tests/process.test.mjs` "git and taskkill never start from the working folder": with copies of Node
  named `git.exe` and `taskkill.exe` in the working folder, the real programs run. With a PATH that
  holds neither, both calls report `ENOENT`. The test removes the variable in a new Node process first,
  because Claude Code can set it in its shell. It removes the copies at the end, also when it fails.

## Local Verification

- Before the fix: the new test failed, because `git --version` printed `v24.21.0`, the version of the
  Node copy. A separate check showed that the `taskkill` copy ran too.
- Commands run after the fix: `npm run build` → passed; `node --test tests/process.test.mjs` → 49 tests,
  44 passed, 0 failed, 5 skipped (not for Windows); `npm run check-version` → all versions are 1.0.27.
- Not run yet: the full test suite, and a real review on Windows.

## Deviations from Assessment

None.

## Follow-ups

- After the merge: the release steps in the assessment.
