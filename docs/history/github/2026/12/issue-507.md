---
kind: "issue"
number: 507
title: "Report a damaged job list instead of an empty one"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-31T21:49:57Z"
updated_at: "2027-01-01T07:46:36Z"
closed_at: "2027-01-01T07:46:05Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/507"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,47]
---

# Issue #507: Report a damaged job list instead of an empty one

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T21:49:57Z, https://github.com/tmathura/copilot-plugin-cc/issues/507

## Problem

When the state file of a workspace cannot be read, `listJobs` in `plugins/copilot/scripts/lib/state.mjs:743` returns an empty list with no error. Tried on 2026-12-31 with a `state.json` that holds `{ broken`: the result is `[]`.

`/copilot:status`, `/copilot:result` and `/copilot:cancel` use this list. So a running job seems to be gone, and nothing tells the user that the file is damaged. `docs/operations.md` says that these commands "cannot find the jobs" then, but a user must know that text to understand the empty list.

## Expected behaviour

The commands say that the job state cannot be read, with the file and the reason. They do not show an empty list. A state file that does not exist yet still means that there are no jobs.

## Solution requirements

- Read the list strictly in `listJobs`, with the error text that `loadState` has for a strict read.
- Look at each caller: the companion, `job-control.mjs` and `stop-review-gate-hook.mjs`. The review gate still gives its note and does not block Claude.
- `/copilot:setup` still shows its report.
- A `--cwd` folder that was deleted keeps its present behaviour.
- Change "Cannot read the job state" in `docs/operations.md` to match.
- This changes the plugin, so it is a patch release.

## Acceptance criteria

- [x] Tests show that status, result and cancel name the file and the reason when the state file is damaged.
- [x] A test shows that a missing state file still gives an empty list.
- [x] A test shows that the review gate does not block Claude with a damaged state file.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on the cause and on the fix: `listJobs` reads strictly and uses the error text that is there already. All keep the present answer for a deleted `--cwd` folder in `hasOwnJobs`, and leave `/copilot:setup` as it is.
- Difference in the review gate: Copilot CLI changes nothing there, because its first read is strict and has a catch. Codex takes the config and the jobs from that one read. Taken: Codex's way. The second read is outside the catch, so a file that becomes unreadable between the two reads would end the hook without its note.
- Not taken: both change the present test of the gate with a damaged file. It checks exit 0, no block and the note already, so it stays as it is.
- Added by Claude: the text in `docs/operations.md` on a cancel that finds no job, a row in the README on the difference from the Codex plugin, and a wrong comment in the gate script.
- Refactor: `main` of the gate script loses its option `timeoutMs`. No caller passes it since #518.
- Taken from the plan review (Codex): `/copilot:rescue` gets one line for this error, because its helper now ends with it; the effect on `task --resume-last` and the proof of principle VI are described more exactly.

Plan review: 1 round, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

Bug notes: .specify/bugs/507-report-damaged-job-list/

***

**Comment** by `tmathura`, 2027-01-01T06:56:12Z, https://github.com/tmathura/copilot-plugin-cc/issues/507#issuecomment-8275387599

Plan review round 1 (2027-01-01): Codex needs-attention, 3 findings; Copilot CLI approve

fixed: Codex: `/copilot:rescue` has no rule for a helper that ends with an error

fixed: Codex: the described effect on `task --resume-last` is wrong, because a task already fails when it saves its job

fixed: Codex: principle VI does not say which proof is still to come, and does not name the present tests of the gate

loop ended: no finding changed a requirement or a contract
