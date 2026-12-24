---
kind: "release-run"
version: "v1.0.28"
pr: 261
ticket: 215
merge_commit: "0a37994335b285537380a7bc075c8478bfe6474d"
date: "2026-12-24T02:00:39Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/261#issuecomment-8016900144"
---

# Release run v1.0.28

The result of the release run for [PR #261](../../github/2026/12/pull-261.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/261#issuecomment-8016900144). Do not edit: `npm run history -- export` rewrites this file.

Done by Claude on Windows, on the merge commit 0a37994, with Copilot CLI 1.0.122.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready, logged in, review gate off |
| 2 `/copilot:review --wait` | pass | A review of `sub.js` and `notes.txt`; the repo is unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; the repo is unchanged. The prompt asked for a text search, but Copilot used other read tools. A review in which `rg` ran was done before the merge, on the same code (see "Testing" in the PR) |
| 4 Background `task --write`, `status`, `result` | pass | The job completed, `result` showed its output, and `math.js` changed as asked |
| 5 Background task, then `cancel` | pass | Cancel exit 0, the job is `cancelled`, both processes are gone |
| 6 The gate blocks a planted bug | pass | `"decision":"block"`; the reason names `add()` returning `a - b` |
| 7 The gate passes the fix | pass | A new review job ran; no block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/51486934088 ended with `success` |
