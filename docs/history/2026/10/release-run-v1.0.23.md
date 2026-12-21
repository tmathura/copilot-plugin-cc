---
kind: "release-run"
version: "v1.0.23"
pr: 150
ticket: 126
merge_commit: "31863a91c0dd5d52ae6443a1075a79cce44bc02d"
date: "2026-10-27T19:58:34Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/150#issuecomment-6452177627"
---

# Release run v1.0.23

The result of the release run for [PR #150](../../github/2026/10/pull-150.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/150#issuecomment-6452177627). Do not edit: `npm run history -- export` rewrites this file.

Merge commit 31863a91c0dd5d52ae6443a1075a79cce44bc02d, run on Windows (win32) with the plugin from that commit, in a throwaway repo.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready; Copilot CLI 1.0.95, logged in, gate off. |
| 2 `/copilot:review --wait` | pass | A review of the working tree diff; status, stash, HEAD, index and file hashes unchanged. |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged. |
| 4 background `task --write`, `status`, `result` | fail | The task prompt held double quotes. The job failed before Copilot ran: "Session name must not contain double quotes." The companion passes the prompt as the session name (`--name=`), and Copilot CLI 1.0.95 refuses a `"` in it. The defect is older than this release. The same task without quotes completed and changed only `math.js` (a check only, not the result). |
| 5 background task, then `cancel` | pass | Cancel exit 0, job `cancelled`, pid and copilotPid both ESRCH. |
| 6 Stop hook on a planted bug | pass | `"decision":"block"`; the reason names `add()` returning `a - b`. |
| 7 Stop hook after the fix | pass | A new review job completed; no block. |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off. |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/40573046733 (success, attempt 1). |

Cleanup: gate off, no running jobs, every recorded pid ESRCH, release worktree, throwaway repo and data folder removed.

Result: failed (step 4). v1.0.23 is not published; the fix ticket makes a new patch release.
