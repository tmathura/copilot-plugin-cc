---
kind: "release-run"
version: "v1.0.15"
pr: 97
ticket: 84
merge_commit: "223b6350bb88b08417a35fdcbd8ff8ae6053893c"
date: "2026-10-20T00:37:16Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/97#issuecomment-6280529355"
---

# Release run v1.0.15

The result of the release run for [PR #97](../../github/2026/10/pull-097.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/97#issuecomment-6280529355). Do not edit: `npm run history -- export` rewrites this file.

Run on Windows (win32) on the merge commit 223b6350bb88b08417a35fdcbd8ff8ae6053893c, with the plugin from that commit, in a throwaway repo and data folder.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready: Copilot CLI 1.0.95, logged in, review gate off |
| 2 `/copilot:review --wait` | pass | A review of the staged and untracked files; status, stash, HEAD, index and file hashes unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged |
| 4 background `task --write`, `status`, `result` | pass | Job completed, `result` shows its output, only `math.js` changed (hash differs) |
| 5 background task, then `cancel` | pass | Cancel exit 0, job `cancelled`, both pids gone (`ESRCH`) |
| 6 gate blocks a planted bug | pass | `"decision":"block"`, the reason names `add` returning `a - b` |
| 7 gate lets the fix pass | pass | A new review job ran and the hook did not block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/39348000413 `success` |

Cleanup: the gate is off, no job is left running, every recorded pid is gone, and the three folders are removed.
