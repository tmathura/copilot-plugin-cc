---
kind: "issue"
number: 10
title: "Add /copilot:rescue and the background job commands"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-08T01:11:52Z"
updated_at: "2026-12-30T22:36:37Z"
closed_at: "2026-10-09T06:57:41Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/10"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,38]
---

# Issue #10: Add /copilot:rescue and the background job commands

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-08T01:11:52Z, https://github.com/tmathura/copilot-plugin-cc/issues/10

## Problem
Claude cannot hand tasks to Copilot or manage background jobs. `/copilot:rescue`, the `copilot-rescue` subagent, `/copilot:status`, `/copilot:result` and `/copilot:cancel` do not exist.

Spec: `specs/005-copilot-plugin-port/` (from #5): `spec.md`, `plan.md`, `research.md`, `call-site-map.md`, `data-model.md`, `contracts/`, `tasks.md`.

Upstream is openai/codex-plugin-cc at commit `db52e28f4d9ded852ab3942cea316258ae4ef346` (v1.0.6). The transport is prompt mode (`copilot --output-format json`, prompt on stdin); see `research.md` §6 and §7.

Follow the "Rules for every porting task" at the top of `tasks.md`: read each upstream file line by line, apply its rows in `call-site-map.md`, mark changed files, and list the ported files and the upstream commit in the PR. Add this ticket's differences to the README section "Differences from the Codex plugin".

## Expected behaviour
`/copilot:rescue` runs a task in the foreground or the background. It is read-only unless `--write` is given, and it supports `--model`, `--effort`, `--resume` and `--fresh`. Status, result and cancel manage the jobs. Cancel stops the Copilot process tree.

## Solution requirements
- Do `tasks.md` Phase 6, tasks T060 to T072.
- The companion's `task`, `task-worker`, `task-resume-candidate`, `status`, `result` and `cancel` subcommands. `MODEL_ALIASES` is empty (no `spark`); `VALID_REASONING_EFFORTS` is as upstream.
- Resume uses `--resume=<id>` and stays within one mode (`research.md` §7). The error says to use `--fresh`.
- `enqueueBackgroundTask` writes the `queued` job record before it starts the worker, and stores the worker `pid` only if the job is still `queued`, or marks the job `failed` if the worker cannot start (`research.md` §7, background start order); the worker claims the job inside `updateState` only if it is still `queued`, and a cancelled or missing job never runs; tests force the worker to finish first, and cancel a job before its worker claims it.
- Cancel first re-reads the job, marks it `cancelled` and reads its current `pid` and `copilotPid` in one `updateState`, and only then kills the process tree of the `pid` and then of the `copilotPid` (written inside `updateState` in the same step that starts Copilot, only if the job is still `running`), so a review started through Claude's Bash tool, which leads no process group, is still stopped. `interruptPromptModeTurn` is not attempted.
- Port `commands/rescue.md`, `status.md`, `result.md` and `cancel.md`, `agents/copilot-rescue.md`, and `skills/gpt-5-4-prompting/` (same name).
- Write `docs/operations.md`, with the warning never to run Copilot by hand with the plugin `COPILOT_HOME`.

## Acceptance criteria
- [x] Tests: a read-only task cannot write; the write profile includes `--sandbox`; `--model` and `--effort` reach Copilot; a bad `--effort` fails.
- [x] Tests: resume does not cross modes in either direction.
- [x] Tests: cancel kills the worker, the fake Copilot and the fake's own child within 10 s; `status --wait --timeout-ms` times out; jobs are filtered by session.
- [x] Tests: no state, job or log file contains a `GH_TOKEN` marker.
- [x] `claude plugin validate .`, `npm run build` and `node --test tests/*.test.mjs` pass.

Spec: specs/005-copilot-plugin-port/

***

**Comment** by `tmathura`, 2026-10-08T19:34:44Z, https://github.com/tmathura/copilot-plugin-cc/issues/10#issuecomment-6067569766

Add to this ticket, from the Copilot review of PR #15:

`resolveCancelableJob` in `plugins/copilot/scripts/lib/job-control.mjs` matches an explicit reference only among queued and running jobs. So the exact id of a finished job can select a different, running job by prefix. For example, with a finished `task-abc` and a running `task-abcdef`, `/copilot:cancel task-abc` cancels `task-abcdef`. This is upstream behaviour (commit `db52e28`), and #7 ported the file with renames only.

When this ticket reworks cancel:

- Match an explicit reference against all jobs first (exact id, then unique prefix), then refuse a matched job that is not queued or running, instead of picking another job.
- Add a test for this exact-id clash.
- Add the change to the README section "Differences from the Codex plugin", with the reason (correctness).

#18 fixes the same clash in `resolveResultJob`.

***

**Comment** by `tmathura`, 2026-10-08T22:26:52Z, https://github.com/tmathura/copilot-plugin-cc/issues/10#issuecomment-6070294160

Two notes from #8 (PR #19) for this ticket:

1. **`skills/copilot-cli-runtime/SKILL.md` write defaults.** The Copilot PR reviewer said the rule on line 38 ("default to write-capable unless the user explicitly asks for read-only") does not repeat the exceptions on line 23 (review, diagnosis or research without edits). It was left as upstream wrote it, because this ticket adds the `copilot-rescue` agent that uses the skill. Check it here, when the agent's forwarding is built.
2. **Recording `copilotPid`.** research.md §7 ("Hook time budgets" and "Stopping a job") says a companion starts Copilot only inside `updateState`, after it checks that the job is still `running`, and saves `copilotPid` in that same step. Today `CopilotPromptModeClient.start` in `scripts/lib/prompt-mode.mjs` spawns at once and exposes `proc.pid` only after the spawn. So this ticket needs a hook (for example a callback that runs right after the spawn, inside the locked step) and must keep the rule that only `copilot.mjs` imports `prompt-mode.mjs`.
