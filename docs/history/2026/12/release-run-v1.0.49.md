---
kind: "release-run"
version: "v1.0.49"
pr: 333
ticket: 218
merge_commit: "64f0390aa8f34400b12fd48e54accba52a47a37d"
date: "2026-12-26T14:36:58Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/333#issuecomment-8095520336"
---

# Release run v1.0.49

The result of the release run for [PR #333](../../github/2026/12/pull-333.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/333#issuecomment-8095520336). Do not edit: `npm run history -- export` rewrites this file.

On Windows, on the merge commit 64f0390, with Copilot CLI 1.0.129.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready, login checked, review gate off |
| 2 `/copilot:review --wait` | pass | Gave a review; the repo is unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; the repo is unchanged |
| 4 Background `task --write`, `status`, `result` | pass | The job completed, `result` shows its output, and only the named file changed |
| 5 Background task, then `cancel` | pass | `cancel` ended with exit 0, the job is `cancelled`, and both processes are gone |
| 6 Stop hook with a planted bug | pass | Blocked; the reason names `add` returning `a - b` |
| 7 Stop hook after the fix | pass | A new review ran and did not block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | [Run 51961724912](https://github.com/tmathura/copilot-plugin-cc/actions/runs/51961724912) ended with success |

Steps 1 to 3 ran at the same time.
