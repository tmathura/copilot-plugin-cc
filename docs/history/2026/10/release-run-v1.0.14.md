---
kind: "release-run"
version: "v1.0.14"
pr: 77
ticket: 76
merge_commit: "6d4e36b4b82ef3f7a5528e42a5955649fb09b2f2"
date: "2026-10-14T19:03:39Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/77#issuecomment-6176091294"
---

# Release run v1.0.14

The result of the release run for [PR #77](../../github/2026/10/pull-077.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/77#issuecomment-6176091294). Do not edit: `npm run history -- export` rewrites this file.

Run on Windows (win32) on the merge commit 6d4e36b4b82ef3f7a5528e42a5955649fb09b2f2, with `claude --plugin-dir` from a detached worktree and a throwaway git repo.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready, Copilot CLI 1.0.95, logged in, gate off |
| 2 `/copilot:review --wait` | pass | Reviewed the staged and untracked files; status, stash, HEAD, index and file hashes unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged |
| 4 background `task --write`, `status`, `result` | pass | Job completed; `result` shows its output; `math.js` changed, no other file |
| 5 background task, then `cancel` | pass | Cancel exited 0; job `cancelled`; both pids gone (`ESRCH`) |
| 6 gate blocks a planted bug | pass | `"decision":"block"`; the reason names `add` returning `a - b` |
| 7 gate lets the fix pass | pass | A new review job ran; no block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |

Cleanup: gate off, no job left, every recorded pid gone, the release worktree, throwaway repo and data folder removed.
