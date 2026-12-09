---
kind: "release-run"
version: "v1.0.26"
pr: 157
ticket: 156
merge_commit: "23adb5b5866d206cad037826c080a697a08070f4"
date: "2026-11-09T19:34:22Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/157#issuecomment-6749475733"
---

# Release run v1.0.26

The result of the release run for [PR #157](../../github/2026/11/pull-157.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/157#issuecomment-6749475733). Do not edit: `npm run history -- export` rewrites this file.

Run on Windows (win32) on the merge commit 23adb5b5866d206cad037826c080a697a08070f4, with `claude --plugin-dir` on the merge commit's plugin and a throwaway git repo.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready, Copilot CLI 1.0.95, signed in (checked), review gate off |
| 2 `/copilot:review --wait` | pass | A review of the staged and untracked files; repo state, index and file hashes unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged |
| 4 background `task --write`, `status`, `result` | pass | The job completed; `result` shows its output; only `math.js` changed |
| 5 background task, then `cancel` | pass | Cancel exited 0; the job is `cancelled`; its pid and Copilot pid are gone |
| 6 review gate blocks a planted bug | pass | `"decision":"block"`; the reason names `add()` returning `a - b` |
| 7 review gate lets the fix pass | pass | A new review job completed; no block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | [run 42683711893](https://github.com/tmathura/copilot-plugin-cc/actions/runs/42683711893), `success` |

Cleanup: the gate is off, no job or process is left, and the worktree, throwaway repo and data folder are removed.
