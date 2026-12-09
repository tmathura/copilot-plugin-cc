---
kind: "release-run"
version: "v1.0.18"
pr: 134
ticket: 108
merge_commit: "2309776b3fd670d67b59183b2506597464de0e43"
date: "2026-10-26T17:44:01Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/134#issuecomment-6423202773"
---

# Release run v1.0.18

The result of the release run for [PR #134](../../github/2026/10/pull-134.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/134#issuecomment-6423202773). Do not edit: `npm run history -- export` rewrites this file.

Merge commit `2309776b3fd670d67b59183b2506597464de0e43`, run on Windows (win32) with `claude --plugin-dir` from a detached checkout of that commit, in a throwaway git repo, Copilot CLI 1.0.95.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready, logged in, review gate off |
| 2 `/copilot:review --wait` | pass | A review of the staged and untracked files; status, stash, HEAD, index and file hashes unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged |
| 4 background `task --write`, `status`, `result` | pass | Job completed, `result` shows its output, only `math.js` changed |
| 5 background task, then `cancel` | pass | Cancel exited 0, job `cancelled`, both pids gone (`ESRCH`) |
| 6 review gate blocks a planted bug | pass | `"decision":"block"`, the reason names `add` returning `a - b` |
| 7 review gate lets the fix pass | pass | A new review job ran and completed; no block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/40370444689, `success` |

Cleanup: gate off, no job or process left, the release worktree, throwaway repo and data folder removed.
