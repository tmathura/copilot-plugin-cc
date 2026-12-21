---
kind: "release-run"
version: "v1.0.13"
pr: 75
ticket: 72
merge_commit: "28a38d694a3b7d80bcdee694d4c8a6cca4fc61a4"
date: "2026-10-14T16:38:39Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/75#issuecomment-6173334569"
---

# Release run v1.0.13

The result of the release run for [PR #75](../../github/2026/10/pull-075.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/75#issuecomment-6173334569). Do not edit: `npm run history -- export` rewrites this file.

Run on the owner's Windows 11 machine, on merge commit 28a38d694a3b7d80bcdee694d4c8a6cca4fc61a4, with the plugin from that commit (`claude --plugin-dir`, installed plugin turned off) and the real `claude` and `copilot` CLIs (Copilot CLI 1.0.95), in a throwaway repo with one commit, one staged file and one untracked file.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready: logged in, review gate off. |
| 2 `/copilot:review --wait` | pass | A review of the staged and untracked files. Status, stash, HEAD, index and file hashes unchanged. |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve. Repo unchanged, checked the same way. |
| 4 Background `task --write`, `status`, `result` | pass | The job completed; `result` shows its output; `math.js` hash changed and no other file did. Copilot's sandbox refused its shell and search tools on this Windows, so it read the file by path. |
| 5 Background task, then `cancel` | pass | Cancel exited 0, the job is `cancelled`, and its companion and Copilot pids are gone (`ESRCH`). |
| 6 Gate blocks a planted bug | pass | The Stop hook printed `"decision":"block"`; the reason names `add` returning `a - b`. |
| 7 Gate after the fix | pass | The hook ran a new review job (completed) and did not block. |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off. |

Cleanup: the gate is off, every job pid is gone, and the release worktree, throwaway repo and data folder are removed.
