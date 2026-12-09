---
kind: "release-run"
version: "v1.0.25"
pr: 154
ticket: 149
merge_commit: "18421a3dc7a75a2dfbe3a7eb3dc6966bd56c3c61"
date: "2026-10-28T00:49:40Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/154#issuecomment-6457652717"
---

# Release run v1.0.25

The result of the release run for [PR #154](../../github/2026/10/pull-154.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/154#issuecomment-6457652717). Do not edit: `npm run history -- export` rewrites this file.

Merge commit 18421a3dc7a75a2dfbe3a7eb3dc6966bd56c3c61, run on Windows (win32) with the plugin from that commit, in a throwaway repo.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready; Copilot CLI 1.0.95, logged in, gate off. |
| 2 `/copilot:review --wait` | pass | A review of the working tree diff; status, stash, HEAD, index and file hashes unchanged. |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged. |
| 4 background `task --write`, `status`, `result` | pass | A prompt with double quotes; the job completed, `result` shows the change, and only `math.js` changed. |
| 5 background task, then `cancel` | pass | Cancel exit 0, job `cancelled`, pid and copilotPid both ESRCH. |
| 6 Stop hook on a planted bug | pass | `"decision":"block"`; the reason names `add()` returning `a - b`. |
| 7 Stop hook after the fix | pass | A new review job completed; no block. |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off. |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/40610664042 (success, attempt 1). |

Cleanup: gate off, no running jobs, every recorded pid ESRCH, release worktree, throwaway repo and data folder removed.
