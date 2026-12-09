---
kind: "release-run"
version: "v1.0.24"
pr: 152
ticket: 151
merge_commit: "a4be2470d73733cad5d39a5d30dd2bfc601e031a"
date: "2026-10-27T23:25:13Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/152#issuecomment-6456086367"
---

# Release run v1.0.24

The result of the release run for [PR #152](../../github/2026/10/pull-152.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/152#issuecomment-6456086367). Do not edit: `npm run history -- export` rewrites this file.

Merge commit a4be2470d73733cad5d39a5d30dd2bfc601e031a, run on Windows (win32) with the plugin from that commit, in a throwaway repo.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready; Copilot CLI 1.0.95, logged in, gate off. |
| 2 `/copilot:review --wait` | pass | A review of the working tree diff; status, stash, HEAD, index and file hashes unchanged. |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged. |
| 4 background `task --write`, `status`, `result` | pass | The prompt that failed in v1.0.23, with its double quotes; the job completed, `result` shows the change, and only `math.js` changed. |
| 5 background task, then `cancel` | pass | Cancel exit 0, job `cancelled`, pid and copilotPid both ESRCH. |
| 6 Stop hook on a planted bug | pass | `"decision":"block"`; the reason names `add()` returning `a - b`. |
| 7 Stop hook after the fix | pass | A new review job completed; no block. |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off. |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/40601546252 (success, attempt 1). |

Cleanup: gate off, no running jobs, every recorded pid ESRCH, release worktree, throwaway repo and data folder removed.
