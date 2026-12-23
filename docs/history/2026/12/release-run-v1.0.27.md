---
kind: "release-run"
version: "v1.0.27"
pr: 256
ticket: 227
merge_commit: "52f2a7a25f7c546b600d859d43d9e1c439722f67"
date: "2026-12-23T21:04:23Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/256#issuecomment-8008779817"
---

# Release run v1.0.27

The result of the release run for [PR #256](../../github/2026/12/pull-256.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/256#issuecomment-8008779817). Do not edit: `npm run history -- export` rewrites this file.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready: Copilot CLI 1.0.122, signed in (checked), review gate off |
| 2 `/copilot:review --wait` | pass | A review of the staged and the untracked file; status, stash, HEAD, index and file hashes unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged. Steps 1, 2 and 3 ran at the same time, with one check of the repo before and after them |
| 4 Background `task --write`, `status`, `result` | pass | The job completed, `result` shows its output, and only `math.js` changed |
| 5 Background task, then `cancel` | pass | `cancel` exited 0, the job is `cancelled`, and both of its processes are gone |
| 6 Review gate with a planted bug | pass | The gate blocked, and its reason names `add` returning `a - b` |
| 7 Review gate with the fix | pass | A new review ran, and the gate did not block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/51437071699 ended with `success` |

Run by Claude on Windows 11, on the merge commit 52f2a7a25f7c546b600d859d43d9e1c439722f67. Cleanup is done: no process, job or folder of the run is left.
