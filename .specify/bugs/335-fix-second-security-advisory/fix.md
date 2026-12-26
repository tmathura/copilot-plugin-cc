# Bug Fix: the git config of a reviewed repo can start a program through git log

- **Slug**: 335-fix-second-security-advisory
- **Fixed**: 2026-12-26
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

Every git call of a review now gets `-c log.showSignature=false`. So `git log` checks no signatures, and
starts no program that the repo's git config names for that. Patch release 1.0.50.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/git.mjs` | modified | the option in `SAFE_GIT_OPTIONS`, its comment; file notice updated |
| `tests/git.test.mjs` | added test | file notice updated |
| `README.md` | modified | the case is added to the point on `git` in "Differences from the Codex plugin" |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.50 |

## Tests Added or Updated

- `tests/git.test.mjs` "collectReviewContext starts no program to check commit signatures": a branch has a
  commit with a stand-in signature, `log.showSignature` is on, and `gpg.program` names a script that writes a
  marker file. A branch review lists the commit and makes no marker. Then a plain `git log` makes the marker,
  which proves the setup. The test needs no real key and no gpg program.

## Local Verification

- Before the fix: the new test failed with "signature program ran", because the marker file existed.
- Commands run after the fix, on Windows: `node --test tests/git.test.mjs` → 83 tests, 82 passed, 0 failed, 1 skipped;
  `node --test tests/commands.test.mjs` → 13 tests, 13 passed, 0 failed, 0 skipped; `node --test tests/shared-settings.test.mjs` →
  8 tests, 8 passed, 0 failed, 0 skipped; `npm run build` → passed; `npm run check-version` → all versions are 1.0.50;
  `git diff --check` → no problems.
- Not run yet: the full test suite, the new test on Linux, and a real review.

## Deviations from Assessment

None.

## Follow-ups

- After the merge: the release steps in the assessment.
