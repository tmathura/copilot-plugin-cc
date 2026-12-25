# Bug Fix: A git that blocks makes the SessionEnd hook lose the session close

- **Slug**: 116-limit-git-in-session-end
- **Fixed**: 2026-12-25, last changed 2026-12-26
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The SessionEnd hook now gives git 1 second to name the repository. It normally starts git once. It asks a second
time, inside the same second, only when the companion could get another folder from its own second lookup. That can be so
when git names another folder than the repository of the working folder, when `GIT_DIR` or `GIT_WORK_TREE` is set, or
when git fails at once in a subfolder. When a call gives no usable answer, the hook uses the nearest folder that holds
`.git`, or else the folder of that call. It does the same from the first answer when no time is left for a second call
that is due. It still closes the session and stops its jobs. Patch release 1.0.38.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/workspace.mjs` | modified | new `resolveWorkspaceRootWithin`; it shares its fallback with `resolveWorkspaceRoot` |
| `plugins/copilot/scripts/lib/state.mjs` | modified | new `rememberWorkspaceRoot`, used only by the hook |
| `plugins/copilot/scripts/lib/git.mjs` | modified | new `repositoryRootArgs`, also used by `ensureGitRepository` |
| `plugins/copilot/scripts/session-lifecycle-hook.mjs` | modified | `GIT_TIMEOUT_MS` is 1000; `cleanupSessionJobs` uses the two new functions |
| `plugins/copilot/scripts/lib/process.mjs` | modified | only a comment that listed the callers of `runCommandAsync` |
| `tests/runtime-hooks.test.mjs` | tests added | twelve tests, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.38 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.38 |

## Tests Added or Updated

All are in `tests/runtime-hooks.test.mjs`. No existing test changed. A preload file replaces `git` in the hook's
process and logs each start.

- "SessionEnd with a git that blocks and cannot be stopped still closes the session and stops its job within 5 s"
- "SessionEnd outside a repository, with a git that blocks, records the close under the folder itself"
- "SessionEnd from a subfolder records the close under the folder that git prints, or else the repository root, and asks
  git again only when the companion could get another folder": a git that works, prints another folder, prints nothing, is missing, or throws at
  its start. Only the git that works is started once; the others are started twice. The test also checks that the safe git options are
  on the call.
- "SessionEnd with core.worktree in a folder of another repository stops the job that the companion made"
- "SessionEnd with core.worktree in a repository that has its own core.worktree stops the job that the companion made"
- "SessionEnd with core.worktree in a folder with an empty .git, inside another repository, stops the job that the
  companion made"
- "SessionEnd with a relative GIT_WORK_TREE, from a subfolder, stops the job that the companion made"
- "SessionEnd with core.worktree, from a subfolder that was deleted, stops the job that the companion made"
- "SessionEnd with core.worktree in a folder of another repository, and a git that blocks at its second start, stops the
  job that the companion made"
- "SessionEnd with a relative GIT_DIR, from a subfolder of a repository inside another one, stops the job that the
  companion made"
- "SessionEnd with core.worktree in a folder of another repository, and a git whose start uses up the time limit, stops
  the job that the companion made"
- "SessionEnd does not start git a second time when the first one used up the time limit"

The first three tests were written first, and all three failed on the old code. With a git that blocks, the hook was ended after
5 s with `SIGTERM`. In the third test, each case was also run alone: a git that prints nothing put the close in
another state folder, and the other four cases failed only because git was started twice. Since review round 2, the
case with another folder expects two starts. Since review round 3, a git that prints nothing, is missing or throws
expects two starts too. So the cases with another folder, a missing git and a git that throws would each pass alone on
the old code now.

Three tests came with review round 1: `core.worktree` in a folder of another repository, the relative `GIT_WORK_TREE`,
and the time limit. The first two failed before that change: the close went to a second state folder. The test on the
time limit passed before the change, because the hook then never asked twice. It fails when the check of the time left is taken out.

Two tests came with review round 2: the repository that has its own `core.worktree`, and the folder with an empty
`.git`. Both failed before that change: the close went to a second state folder.

Two tests came with review round 3: the deleted subfolder, and the git that blocks at its second start. The first one
failed before that change: the close went to a second state folder. The second one passed before the change. It fails
when the hook uses the first answer after a failed second call, and not the repository that this folder lies in.

Two tests came with review round 4: the relative `GIT_DIR`, and the git whose start uses up the time limit. Both failed
before that change: the close went to a second state folder.

## Local Verification

- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.38."
- `node --test tests/runtime-hooks.test.mjs` → 38 pass, 0 fail
- `node --test tests/state.test.mjs` → 45 pass, 0 fail, 3 skipped
- `node --test tests/git.test.mjs` → 58 pass, 0 fail, 1 skipped (before review round 1, not run again after it)
- The reproduction from the assessment: with a git that blocks, the hook ends after about 1.1 s with exit 0, one git
  call and the session closed. With a healthy git in a normal repository, there is one git call, not two. This was run
  before review round 1.
- The full `npm test` and `claude plugin validate .` were not run in this step. All runs were on Windows.

## Deviations from Assessment

- `lib/process.mjs` is not in the list of files. Its comment named all callers of `runCommandAsync`, which is no
  longer true with the new caller. No code changed there.
- 2026-12-25, review round 1: the assessment says that the hook starts git once. That could close the session in
  another state folder than the one of the companion, and the jobs kept running. The companion looks up the root of
  the folder, and then the root of that answer. The two can differ, for example, when `core.worktree` points to a folder with no
  `.git` inside another repository, or when `GIT_WORK_TREE` is a relative path. So `resolveWorkspaceRootWithin` now
  asks git once more, in the folder of the first answer, when the two can differ and time is left. Both calls share the
  limit of 1 second. Round 1 skipped the second call when the first answer held a `.git` and
  `GIT_WORK_TREE` was not set. Round 2 replaced the check for `.git`.
- 2026-12-25, review round 2: a `.git` in the first answer does not show that the second lookup gives the same folder.
  That repository can have its own `core.worktree`. The `.git` can also be an empty folder inside another repository,
  and git then uses the outer one. In both cases the close went to another state folder, and the jobs kept running. The
  hook now never asks again when the first answer is the working folder itself. For another answer, it asks again when
  that is not the repository that the working folder lies in, or when `GIT_WORK_TREE` is set. Round 4 added `GIT_DIR`. A normal session end from a subfolder still starts git once.
- 2026-12-26, review round 3: when the first git call failed at once, the hook used the fallback folder and did not ask
  git again, unless `GIT_WORK_TREE` was set. The companion does ask again there. For example, a repository has
  `core.worktree`, and the subfolder of the session is deleted before the session ends. Git cannot start in that
  subfolder, but it works in the repository. The close then went to another state folder, and the job kept running. The
  hook now asks git again in the fallback folder, when that is not the working folder and time is left. So a git that
  fails at once from a subfolder is started twice. A git that blocks from its first call is still started once.
- 2026-12-26, review round 4: two more cases put the close in another state folder, and the job kept running. In the
  first case, `GIT_DIR` is a relative path, and a repository lies inside another one. The path then names another
  repository from the root than from the subfolder. The hook skipped the second call, because the first answer was the
  repository of the working folder. It now skips the call for such an answer only when neither `GIT_DIR` nor
  `GIT_WORK_TREE` is set. In the second case, the start of git itself takes longer than the limit, and git then names a
  folder inside another repository. The hook used that folder as it was. It now uses the repository that the folder lies
  in, as it does after a second call that fails, and does not start git again.

## Follow-ups

None.
