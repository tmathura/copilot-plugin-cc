---
kind: "issue"
number: 18
title: "Match an explicit result reference against all jobs first"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-08T19:34:36Z"
updated_at: "2026-12-30T22:36:48Z"
closed_at: "2026-10-12T18:41:19Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/18"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,28]
---

# Issue #18: Match an explicit result reference against all jobs first

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-08T19:34:36Z, https://github.com/tmathura/copilot-plugin-cc/issues/18

## Problem
`resolveResultJob` in `plugins/copilot/scripts/lib/job-control.mjs` filters the jobs to finished ones before it matches an explicit job reference. So the exact id of a running job can match a different, finished job by prefix. For example, with a running `task-abc` and a finished `task-abcdef`, `/copilot:result task-abc` returns the result of `task-abcdef`. When no finished job has that prefix, the user gets "No job found" instead of the "is still running" message.

This bug comes from upstream codex-plugin-cc (commit `db52e28`). #7 ported `job-control.mjs` with renames only. The Copilot review of PR #15 found it and left it for its own ticket. The same prefix clash in `resolveCancelableJob` belongs to #10, which reworks cancel.

## Expected behaviour
An explicit reference is matched against all jobs of the workspace first: an exact id wins, then a unique prefix. If the matched job is still queued or running, the user gets the "is still running" message. A call without a reference still picks the newest finished job of the current session.

## Solution requirements
- In `resolveResultJob`, match an explicit reference against all jobs, then check the status of the matched job.
- Keep the error messages for an ambiguous prefix and for an unknown reference.
- Add the change to the README section "Differences from the Codex plugin", with the reason (correctness).

## Acceptance criteria
- [x] A test with a running `task-abc` and a finished `task-abcdef` shows that `resolveResultJob(cwd, "task-abc")` reports that `task-abc` is still running.
- [x] A test shows that an exact id of a finished job still wins over a longer id that shares its prefix.
- [x] `npm test` and `claude plugin validate .` pass.

Bug notes: .specify/bugs/018-match-result-reference-all-jobs/

***

**Comment** by `tmathura`, 2026-10-09T07:00:33Z, https://github.com/tmathura/copilot-plugin-cc/issues/18#issuecomment-6076094029

The Copilot review of PR #21 found a second symptom of this bug: `/copilot:result <id>` with the full id of a **queued or running** job says `No job found for "<id>"`, instead of the intended "Job <id> is still running" message. `matchJobReference` throws on the finished-jobs lookup before the active-job branch runs.

The fix in this ticket (match against all jobs first, then check the status) covers both cases. Please add a test for the active-id case too.

For reference, PR #21 made the same change in `resolveCancelableJob` (`plugins/copilot/scripts/lib/job-control.mjs`), with tests in `tests/job-control.test.mjs`.

***

**Comment** by `tmathura`, 2026-10-11T20:40:31Z, https://github.com/tmathura/copilot-plugin-cc/issues/18#issuecomment-6113517481

Reported upstream: openai/codex-plugin-cc#498. It was already reported there. It covers the "No job found" case; the prefix case that returns another job's result is not in it.
