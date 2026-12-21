---
kind: "release-run"
version: "v1.0.21"
pr: 146
ticket: 112
merge_commit: "802053ce720265ff3ee474ce00f5eef3950a7e52"
date: "2026-10-27T09:06:58Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/146#issuecomment-6437875633"
---

# Release run v1.0.21

The result of the release run for [PR #146](../../github/2026/10/pull-146.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/146#issuecomment-6437875633). Do not edit: `npm run history -- export` rewrites this file.

Merge commit 802053ce720265ff3ee474ce00f5eef3950a7e52, run on Windows (win32) with the plugin from that commit, in a throwaway repo.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready; Copilot CLI 1.0.95, logged in. |
| 2 `/copilot:review --wait` | pass | A review of the working tree diff; status, stash, HEAD, index and file hashes unchanged. |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged. |
| 4 background `task --write`, `status`, `result` | pass | Job completed; `result` shows the change; `math.js` hash changed; no other file changed. |
| 5 background task, then `cancel` | pass | Cancel exit 0, job `cancelled`, pid and copilotPid both ESRCH. |
| 6 Stop hook on a planted bug | pass | `"decision":"block"`; the reason names `add()` returning `a - b`. |
| 7 Stop hook after the fix | pass | A new review job completed; no block. |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off. |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/40477374761 (attempt 1 failed on Windows in the SessionEnd stop test, the #103 flake; attempt 2 after one rerun: success). |

Cleanup: gate off, no running jobs, every recorded pid ESRCH, release worktree, throwaway repo and data folder removed.
