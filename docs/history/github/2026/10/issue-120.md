---
kind: "issue"
number: 120
title: "Keep the answer of a finished run whose Copilot could not be stopped"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:13:16Z"
updated_at: "2026-12-26T11:07:04Z"
closed_at: "2026-12-26T11:07:04Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/120"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,47]
---

# Issue #120: Keep the answer of a finished run whose Copilot could not be stopped

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:16Z, https://github.com/tmathura/copilot-plugin-cc/issues/120

## Problem

When the result event has arrived and Copilot is still alive 5 s later, `close()` kills it (`plugins/copilot/scripts/lib/prompt-mode.mjs:267-287`). If that kill fails, the `finally` block of `withPromptMode` (`plugins/copilot/scripts/lib/copilot.mjs:409-418`) throws `copilotStillRunning`, which replaces the return value. `runTrackedJob` then saves the job as `failed`, with no `result` and no `rendered`, so `/copilot:result` cannot show Copilot's answer, although `turnState` had it in full.

The test "a run whose Copilot cannot be stopped keeps the Copilot pid" proves the `failed` status and the kept pid. It does not say the answer should be dropped. Rare in practice: `taskkill` or SIGKILL has to fail. Found by code review on 2026-10-21, from the code.

## Expected behaviour

A run that has its result keeps that result. The job still keeps the Copilot pid so `/copilot:cancel` can stop it later, and its status or message says that Copilot is still running.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Decide the status: `completed` with an `errorMessage` that names the pid, or `failed` with the `result` and `rendered` kept. Pick the one that `/copilot:result` and `/copilot:status` render without a new code path, and say why in the bug notes.
- Keep the pid on the job (#44, 1.0.14 behaviour).
- Extend the existing test to assert that the answer is readable with `result`.
- `docs/operations.md` describes job outcomes; update the outcome text.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A run whose Copilot cannot be stopped after its result shows that result in `/copilot:result`.
- [ ] The job keeps its `copilotPid`, and `/copilot:cancel <id>` can still stop it.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: the job stays `failed` and keeps `result`, `rendered` and its Copilot pid. `/copilot:result` and `/copilot:cancel` work with such a job already. A `completed` job with a pid would need new code in several places.
- They differ on how the answer travels. Copilot puts it on the thrown error. Codex and Claude return the run with the stop error, because a foreground command then also prints the answer.
- Taken from the plan review: only a run that has a result and no error of its own keeps its answer this way (Codex); the pid and its mark come from the locked state entry (Codex); the status shows the stop error through the job's summary, so it does not depend on the log (Codex, Copilot); the tests check the stored answer before and after a cancel, and the second try (Codex, Copilot).
- Not taken: another exit code for the background worker (Codex): it ends with 0 for each run that ended as `failed`, and nothing reads it.
- The patch folder that cannot be removed (Codex) is #268, which comes first.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/120-keep-finished-answer/
