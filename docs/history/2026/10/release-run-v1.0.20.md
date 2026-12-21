---
kind: "release-run"
version: "v1.0.20"
pr: 145
ticket: 117
merge_commit: "757e52bb3bcabed55e02aaf2c5c550d48dc1cacf"
date: "2026-10-27T04:43:51Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/145#issuecomment-6433951148"
---

# Release run v1.0.20

The result of the release run for [PR #145](../../github/2026/10/pull-145.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/145#issuecomment-6433951148). Do not edit: `npm run history -- export` rewrites this file.

Merge commit 757e52bb3bcabed55e02aaf2c5c550d48dc1cacf, run on Windows (win32) with the plugin from that commit, in a throwaway repo.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready; Copilot CLI 1.0.95, logged in, gate off. |
| 2 `/copilot:review --wait` | pass | A review of the staged and untracked changes; status, stash, HEAD, index and file hashes unchanged. |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged. |
| 4 background `task --write`, `status`, `result` | pass | Job completed; `result` shows the change; `math.js` hash changed; no other file changed. |
| 5 background task, then `cancel` | pass | Try 1 ended before the cancel ("already completed"). Try 3: cancel exit 0, job `cancelled`, pid and copilotPid both ESRCH. |
| 6 Stop hook on a planted bug | pass | `"decision":"block"`; the reason names `add()` returning `a - b`. |
| 7 Stop hook after the fix | pass | A new review job completed; no block. |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off. |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/40450705118 (success, attempt 1). |

Cleanup: gate off, no running jobs, every recorded pid ESRCH, release worktree, throwaway repo and data folder removed.
