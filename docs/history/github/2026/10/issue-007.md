---
kind: "issue"
number: 7
title: "Port the shared runtime modules"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-08T01:11:48Z"
updated_at: "2026-12-30T22:36:29Z"
closed_at: "2026-10-08T19:32:29Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/7"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,40]
---

# Issue #7: Port the shared runtime modules

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-08T01:11:48Z, https://github.com/tmathura/copilot-plugin-cc/issues/7

## Problem
Every command needs the shared runtime modules: argument parsing, files, git, processes, state, job tracking, job control, workspace, rendering and prompts. They are not ported yet.

Spec: `specs/005-copilot-plugin-port/` (from #5): `spec.md`, `plan.md`, `research.md`, `call-site-map.md`, `data-model.md`, `contracts/`, `tasks.md`.

Upstream is openai/codex-plugin-cc at commit `db52e28f4d9ded852ab3942cea316258ae4ef346` (v1.0.6). The transport is prompt mode (`copilot --output-format json`, prompt on stdin); see `research.md` §6 and §7.

Follow the "Rules for every porting task" at the top of `tasks.md`: read each upstream file line by line, apply its rows in `call-site-map.md`, mark changed files, and list the ported files and the upstream commit in the PR. Add this ticket's differences to the README section "Differences from the Codex plugin".

## Expected behaviour
The shared modules exist in `plugins/copilot/scripts/lib/`, ported from upstream with their tests. Child processes never start through a shell. No Copilot call exists yet.

## Solution requirements
- Do `tasks.md` Phase 3, tasks T021 to T035.
- Without `CLAUDE_PLUGIN_DATA`, keep the state in `~/.copilot-companion/state`, never in the shared temp folder (`research.md` §7); test that the fallback is under the home folder.
- Copy `args`, `prompts` and `workspace` unchanged. Port `fs`, `process` (`shell: false` always), `git` (new self-collect guidance; `--no-optional-locks -c core.fsmonitor=false` on every call and `--no-textconv` on every `git diff`, `research.md` §4b), `tracked-jobs` (`runTrackedJob` writes through `updateState` and never revives a cancelled or missing job), `state` (`updateState` holds `state.json.lock`, owned by `pid` and token and reclaimed only when the owner is dead, under a second `state.json.lock.reclaim` lock, and writes through a temp file and a rename; pruning never removes a queued or running job, and the 50 cap applies to finished jobs only; `closedSessions` (entries kept 30 days, no count cap) refuses new jobs from companions that started before the session closed, so a resumed session still works, `research.md` §7, locked state updates), `tracked-jobs`, `job-control` and `render`.
- Add `resolveLauncher(name)` to `process.mjs`: the one helper for Windows `.cmd` shims (`research.md` §4), used by `binaryAvailable` so that `npm` and `copilot` start without a shell.
- Change `terminateProcessTree` as `research.md` §7 (stopping a job) says: signal the process itself when the group signal finds no group, and send `SIGKILL` to what is still alive after up to 5 seconds. Test both, including a child that ignores `SIGTERM`.
- Create `copilot.mjs` with only `getSessionRuntimeStatus`, which reports "direct startup".
- `render.mjs` shows `copilot --resume=<id>` for write tasks only. Read-only jobs show the session id and `/copilot:rescue --resume`.
- Port the upstream tests for these modules, and add the new tests in T030 to T033.

## Acceptance criteria
- [x] Tests prove `runCommand` never uses a shell, and that arguments with spaces and shell characters (`&`, `|`, `;`, `$`, `%`, quotes) reach the child unchanged.
- [x] Tests cover a non-zero exit and a process tree kill.
- [x] Tests cover `resolveLauncher` on Windows: an `.exe`, an npm global-package shim, `npm.cmd`, an unknown `.cmd`, and paths with spaces; `binaryAvailable("npm")` finds npm with no shell.
- [x] Git tests pass in a repository path with spaces.
- [x] State tests: several processes that add jobs at the same time all keep their records and logs; a lock whose owner is dead is reclaimed; a lock held by a live process stays, however old, and the waiting update fails with a clear error without changing state; with 55 newer finished jobs an older running job keeps its record and can still be cancelled.
- [x] `claude plugin validate .` and `node --test tests/*.test.mjs` pass.

Spec: specs/005-copilot-plugin-port/
