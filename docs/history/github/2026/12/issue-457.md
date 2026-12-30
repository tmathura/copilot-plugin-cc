---
kind: "issue"
number: 457
title: "Accept a slow git in the SessionEnd tests with core.worktree"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-30T08:14:17Z"
updated_at: "2026-12-30T22:43:26Z"
closed_at: "2026-12-30T09:09:38Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/457"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,44]
---

# Issue #457: Accept a slow git in the SessionEnd tests with core.worktree

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T08:14:17Z, https://github.com/tmathura/copilot-plugin-cc/issues/457

## Problem

The test "SessionEnd with core.worktree in a folder with an empty .git, inside another repository, stops the job that the companion made" (`tests/runtime-hooks.test.mjs`) failed once in the Windows CI job of PR #456. That PR does not change this file or the plugin. The test found two state folders where it expects one: the one of the outer repository, and one of the folder `plain`.

The SessionEnd hook gives all its git calls 1 second together (`GIT_TIMEOUT_MS` in `plugins/copilot/scripts/session-lifecycle-hook.mjs`). With `core.worktree`, it can need two calls. When the second one gets no answer in that time, `resolveWorkspaceRootWithin` in `plugins/copilot/scripts/lib/workspace.mjs` takes the nearest folder with a `.git`. In this test that is `plain`, so the hook records the close there and does not find the job. This is the design from #116. On a busy CI computer, two real git calls can take longer than 1 second. The test took 1.8 seconds in all.

The other tests that use `assertClosesTheCompanionsJob` with a real git and two calls can fail in the same way.

## Expected behaviour

These tests do not fail because the computer is slow. They still fail when the hook has an answer from git in time and closes the session under the wrong folder.

## Solution requirements

- Tests only. No change under `plugins/copilot/`, and the limit of 1 second stays.
- Look at each test that uses `assertClosesTheCompanionsJob`, and at the others in this file that need an answer of a real git in time. Change only those that have the problem.
- No sleep and no retry in a test.
- The tests with a git that blocks keep what they check.

## Acceptance criteria

- [x] With a second git call that takes longer than the limit, the changed tests do not fail for that reason.
- [x] A hook that gets both answers in time and uses the first one fails them.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on the cause: the two git calls share 1 second, and after a late second answer the hook takes the folder `plain`. Only the stand-in for git in `tests/runtime-hooks.test.mjs` changes. The limit of 1 second stays, and the expected folder and count of starts stay as they are.
- Difference: Codex replays prepared answers of git. Copilot CLI stops the clock, makes the timer of the limit longer and waits 1.2 seconds in each test. Claude runs the real git to its end inside the stand-in and takes its time off the clock of the hook. Taken: Claude's way. The answers stay the ones of a real git, no timer is changed, and the tests do not get slower.
- Taken from Codex: the tests with one real answer and then a git that blocks, and the test with a table of git answers, need the same change. They get it, because they use the same stand-in.
- Not taken: accept both folders in the check. It would hide a hook that uses the first answer.
- Taken from the plan review: the mode that starts slowly needs a real answer in time too, so it gets the same change; the check by hand slows only the second call; the limit of 5 seconds also covers the stop of the programs.
- Rejected in the plan review (Codex): more real time for the clean-up when git is slow (rare case, named as a limit); a test with a job file that cannot be written (it needs no answer of git).

Plan review: 2 rounds, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-12-30T08:23:05Z, https://github.com/tmathura/copilot-plugin-cc/issues/457#issuecomment-8214871105

Plan review round 1 (2026-12-30): Codex needs-attention, 3 findings; Copilot CLI needs-attention, 3 findings

fixed: Codex: the mode that starts slowly still needs a real git answer within 1 second

fixed: Copilot CLI: the mode that starts slowly still needs a real git answer within 1 second

fixed: Codex: the check by hand slows both calls, so it can miss the second start that failed in CI

fixed: Codex: the named limit of 5 seconds must also cover the stop of the programs

fixed: Copilot CLI: the plan does not say what the finished child looks like and when its events come

fixed: Copilot CLI: the plan does not say that the time adds up over the calls and only counts for spawn

***

**Comment** by `tmathura`, 2026-12-30T08:24:35Z, https://github.com/tmathura/copilot-plugin-cc/issues/457#issuecomment-8214907029

Plan review round 2 (2026-12-30): Codex needs-attention, 2 findings; Copilot CLI approve, 5 findings

fixed: Copilot CLI: the time of git must be measured with the unchanged clock

fixed: Copilot CLI: the finished child must also have what the hook calls when its time limit ends the call, and give text

fixed: Copilot CLI: the named limit does not say that the hook's limit for its whole clean-up grows too

rejected: Codex: the change of the clock also gives the clean-up more real time, so a slow stop can pass the 5 seconds of the test: rare case: git must need more than 3 seconds in all and the stop another one, and the named limit says it

rejected: Codex: the test with a job file that cannot be written has a limit of 1.5 seconds that includes the time of git: out of scope: this test gets the same folder with no answer of git, so it does not need that answer in time

rejected: Copilot CLI: a git that blocks must not change the clock: other: the plan says it already, because only the real git's time is taken off, and the test checks the two starts today

rejected: Copilot CLI: the check by hand must slow the real git and not the wait before it: other: the plan says it already in point 5

loop ended: no finding changed a requirement or a contract
