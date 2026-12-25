# Bug Fix: A git that blocks makes the SessionEnd hook lose the session close

- **Slug**: 116-limit-git-in-session-end
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The SessionEnd hook now gives git 1 second to name the repository, and starts it only once. When git gives no
usable answer, the hook uses the nearest folder that holds `.git`, or else the folder itself, and still closes
the session and stops its jobs. Patch release 1.0.38.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/workspace.mjs` | modified | new `resolveWorkspaceRootWithin`; it shares its fallback with `resolveWorkspaceRoot` |
| `plugins/copilot/scripts/lib/state.mjs` | modified | new `rememberWorkspaceRoot`, used only by the hook |
| `plugins/copilot/scripts/lib/git.mjs` | modified | new `repositoryRootArgs`, also used by `ensureGitRepository` |
| `plugins/copilot/scripts/session-lifecycle-hook.mjs` | modified | `GIT_TIMEOUT_MS` is 1000; `cleanupSessionJobs` uses the two new functions |
| `plugins/copilot/scripts/lib/process.mjs` | modified | only a comment that listed the callers of `runCommandAsync` |
| `tests/runtime-hooks.test.mjs` | tests added | three tests, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.38 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.38 |

## Tests Added or Updated

All are in `tests/runtime-hooks.test.mjs`. No existing test changed. A preload file replaces `git` in the hook's
process and logs each start.

- "SessionEnd with a git that blocks and cannot be stopped still closes the session and stops its job within 5 s"
- "SessionEnd outside a repository, with a git that blocks, records the close under the folder itself"
- "SessionEnd from a subfolder starts git once and records the close under the folder that git prints, or else the
  repository root": a git that works, prints another folder, prints nothing, is missing, or throws at its start. It
  also checks that the safe git options are on the call.

The tests were written first, and all three failed on the old code. With a git that blocks, the hook was ended after
5 s with `SIGTERM`. In the third test, each case was also run alone: a git that prints nothing put the close in
another state folder, and the other four cases failed only because git was started twice.

## Local Verification

- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.38."
- `node --test tests/runtime-hooks.test.mjs` → 29 pass, 0 fail
- `node --test tests/state.test.mjs` → 45 pass, 0 fail, 3 skipped
- `node --test tests/git.test.mjs` → 58 pass, 0 fail, 1 skipped
- The reproduction from the assessment: with a git that blocks, the hook ends after about 1.1 s with exit 0, one git
  call and the session closed. With a healthy git, there is one git call, not two.
- The full `npm test` and `claude plugin validate .` were not run in this step. All runs were on Windows.

## Deviations from Assessment

- `lib/process.mjs` is not in the list of files. Its comment named all callers of `runCommandAsync`, which is no
  longer true with the new caller. No code changed there.

## Follow-ups

None.
