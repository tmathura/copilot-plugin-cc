# Bug Verification: The text of new files has no size limit in a review

- **Slug**: 223-limit-untracked-file-text
- **Tested**: 2026-12-25
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. Above the limit the prompt has no text of the new files, names each of them, and
`untracked.md` has all of them. All checks passed on Windows. This run includes the sentence of the prompt as review
round 2 changed it, and a merge of main that
changes only files under `docs/history`.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | A script: a new repo with 300 new files of 2 KB, then `collectReviewContext` for the working tree and `writeReviewPatches` | pass | Before the fix (measured in the first run): `inline-diff`, 615275 bytes, 300 files read, 300 bodies in the prompt. Now: see below |
| New / updated tests | `tests/git.test.mjs`, `tests/runtime-review-safety.test.mjs` | pass | git: 58 pass, 1 skipped. Review safety: 23 pass, 1 skipped |
| Regression suite | every test file | pass | 745 tests: 702 pass, 0 fail, 43 skipped |
| Type check | `npm run build` | pass | exit 0 |
| Version check | `npm run check-version` | pass | 1.0.37 |
| Plugin check | `claude plugin validate .` | pass | exit 0 |

The test files ran in parallel, not one by one, some in parts, after `npm ci --include=dev` (0 vulnerabilities).
`tests/runtime-review.test.mjs` has 15 tests, all passed.

## Output Excerpts

Reproduction:

```
mode: self-collect prompt bytes: 8473 files read: 129 bodies in the prompt: 0 names: 300
bodies in untracked.md: 300
```

The byte number is the size of the collected context. Reading stopped after 129 of the 300 files.

Suite:

```
tests: 745
pass: 702
fail: 0
cancelled: 0
skipped: 43
result: PASS
```

## Residual Risks

- A real review with Copilot over the limit was not run.
- macOS was not checked.
- Linux was not run here.
- 43 tests were skipped. One of them is in `tests/git.test.mjs` (a new file with a tab in its name) and one in
  `tests/runtime-review-safety.test.mjs` (stop by signal).

## Recommendation

Close the bug after a green CI run. The symptom is gone and no test failed.
