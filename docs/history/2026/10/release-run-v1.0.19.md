---
kind: "release-run"
version: "v1.0.19"
pr: 144
ticket: 107
merge_commit: "48df75f20e39a6888637061a7e3dcd21fddfd7cc"
date: "2026-10-27T03:12:16Z"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/144#issuecomment-6432808669"
---

# Release run v1.0.19

The result of the release run for [PR #144](../../github/2026/10/pull-144.md), copied from its table comment on GitHub (https://github.com/tmathura/copilot-plugin-cc/pull/144#issuecomment-6432808669). Do not edit: `npm run history -- export` rewrites this file.

On the merge commit 48df75f20e39a6888637061a7e3dcd21fddfd7cc, on Windows (win32), with `claude --plugin-dir` from a detached checkout of that commit and the installed plugin turned off, in a throwaway git repo with one commit, a staged `sub.js` and an untracked `notes.txt`. Copilot CLI 1.0.95.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready, signed in, review gate off |
| 2 `/copilot:review --wait` | pass | A review of the staged and untracked files; status, stash, HEAD, index and file hashes unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged |
| 4 background `task --write`, `status`, `result` | pass | Job completed, `result` shows its output, `math.js` hash changed, no other file changed |
| 5 background task, then `cancel` | pass | `cancel` exit 0, job `cancelled`, companion and Copilot pids gone (`ESRCH`) |
| 6 gate blocks a planted bug | pass | `"decision":"block"`, the reason names `add` returning `a - b` |
| 7 gate lets the fixed change pass | pass | A new review job ran and completed; no block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | Run 40422272973: attempt 1 failed in the Windows SessionEnd stop test (the flake of #103); the rerun of the failed job passed. https://github.com/tmathura/copilot-plugin-cc/actions/runs/40422272973 |

Cleanup: gate off; no job left unfinished; every recorded pid gone; the release worktree, throwaway repo and data folder removed.
