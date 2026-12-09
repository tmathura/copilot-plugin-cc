---
kind: "release-run"
version: "v1.0.17"
pr: 104
ticket: 93
merge_commit: "829d37fec00fef39df98ba9dd4049ccca7885e24"
date: "2026-10-20T10:31:53Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/104#issuecomment-6288911090"
---

# Release run v1.0.17

The result of the release run for [PR #104](../../github/2026/10/pull-104.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/104#issuecomment-6288911090). Do not edit: `npm run history -- export` rewrites this file.

Run on Windows (win32) on the merge commit 829d37fec00fef39df98ba9dd4049ccca7885e24, with the plugin from that commit, in a throwaway repo and data folder.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready: Copilot CLI 1.0.95, logged in, review gate off |
| 2 `/copilot:review --wait` | pass | A review of the staged file; status, stash, HEAD, index and file hashes unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged |
| 4 background `task --write`, `status`, `result` | pass | Job completed, `result` shows its output, only `math.js` changed (hash differs) |
| 5 background task, then `cancel` | pass | Cancel exit 0, job `cancelled`, both pids gone (`ESRCH`) |
| 6 gate blocks a planted bug | pass | `"decision":"block"`, the reason names `add` returning `a - b` |
| 7 gate lets the fix pass | pass | A new review job ran and the hook did not block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/39408016507 `success` |

Cleanup: the gate is off, no job is left running, every recorded pid is gone, no timer process is left, and the three folders are removed.
