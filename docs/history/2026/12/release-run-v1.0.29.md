---
kind: "release-run"
version: "v1.0.29"
pr: 265
ticket: 114
merge_commit: "eb042c652a90a7e661d62bcbc2eb81457f0edc87"
date: "2026-12-24T13:05:16Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/265#issuecomment-8033852131"
---

# Release run v1.0.29

The result of the release run for [PR #265](../../github/2026/12/pull-265.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/265#issuecomment-8033852131). Do not edit: `npm run history -- export` rewrites this file.

On Windows, on the merge commit eb042c652a90a7e661d62bcbc2eb81457f0edc87, with Copilot CLI 1.0.122.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Copilot is ready and logged in |
| 2 `/copilot:review --wait` | pass | A review of the test repo; no file, index entry or commit changed |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict `approve`; nothing changed |
| 4 Background `--write` task, `status`, `result` | pass | The job completed, `result` shows its answer, and the asked file changed |
| 5 Cancel a running background task | pass | Exit 0, the job is `cancelled`, and both processes ended (`ESRCH`) |
| 6 Review gate with a planted bug | pass | It blocked and named the bug (`add` subtracts) |
| 7 Review gate after the fix | pass | A new review ran and did not block |
| 8 Gate off | pass | `setup --json` shows it off |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/51590340253 |
