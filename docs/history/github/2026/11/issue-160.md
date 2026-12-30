---
kind: "issue"
number: 160
title: "Accept the release run table on the PR when the local record is missing"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-11-14T23:11:25Z"
updated_at: "2026-12-30T22:40:13Z"
closed_at: "2026-11-14T23:55:08Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/160"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,72]
---

# Issue #160: Accept the release run table on the PR when the local record is missing

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-11-14T23:11:25Z, https://github.com/tmathura/copilot-plugin-cc/issues/160

## Problem

A release that was run and published on one machine stops `workflow-auto` on every other machine.

- The release run record is `$WT_ROOT/release-run-X.Y.Z.md` (`.claude/skills/workflow-common/REFERENCE.md`, "Record", line 599). `$WT_ROOT` is `.claude/worktrees/`, which `.gitignore` line 11 ignores. So the record exists only in the checkout that did the run.
- The start check of `workflow-auto` (`.claude/skills/workflow-auto/SKILL.md`, lines 84 to 88) applies the "A release exists" case of Setup step 1 (`REFERENCE.md`, lines 655 to 661). That case needs a finished record for the version. With no record, the release waits for the owner and the run stops.
- The run then creates a record with the result `waits` (`REFERENCE.md`, lines 668 to 670), which also blocks each later run in that checkout.

Failing case: v1.0.26 was released on another machine on 2026-11-09. On 2026-11-13, `workflow-auto 158` on a second machine stopped at its start check. The release was not a draft, its tag was on the merge commit `23adb5b`, and PR #157 had the owner's comment `Release run v1.0.26` with nine steps, all `pass`. The only thing missing was the local record.

The owner must add `checked by owner` by hand on each machine, for each release that was made on another machine.

## Expected behaviour

When a release exists and this checkout has no record for its version, the run reads the proof that is already on GitHub. If the merged PR has the owner's release run table for that version and each step in it passed, there is nothing to run and the run goes on. In every other case the release waits for the owner, as now.

## Solution requirements

- Change the "A release exists" case of Setup step 1 in `REFERENCE.md`. With no local record, the release needs no record when all of these are true:
  - the release is not a draft and its tag points to the merge commit (as now);
  - the merged PR has a comment by the owner's login whose whole first line is `Release run vX.Y.Z`, found with the query that "Table" already gives (the newest one, if there are several);
  - each step row in that table has the result `pass`. A `fail` or `unsure` row, a missing step, or a table that cannot be read does not count.
- When the table counts as proof, write no record and no `hold:` line.
- When it does not, keep the current behaviour: the release waits for the owner, and the run creates the `waits` record.
- A `gh` call that fails follows the rule that is already there: try once more, then stop and report, and write no record.
- Say what happens to a record with no paths and the result `waits` that the old rule made for this reason, such as the one for v1.0.26. It must not block a run when the table on the PR now counts as proof.
- Do not change what a local record means when one exists. A record that is not finished still blocks the run.
- Do not move the record into git, and do not add a new file or script.
- Keep `workflow-auto` and `workflow-manual` in step with the changed rule, and `docs/development.md` if its "Release" text names the record.
- Out of scope: two machines that start a release run for the same version at the same time.

## Acceptance criteria

- [x] `REFERENCE.md` says that, with no local record, the owner's all-`pass` `Release run vX.Y.Z` table on the merged PR is enough for a release that is not a draft and has its tag on the merge commit.
- [x] `REFERENCE.md` says that a table with a `fail` or `unsure` row, a missing step, no table, or a comment from another login makes the release wait for the owner.
- [x] `REFERENCE.md` says what a run does with a no-paths `waits` record that the old rule made, so that v1.0.26 no longer blocks a run on the second machine.
- [x] The rule for a local record that exists is unchanged.
- [x] No text in `workflow-auto`, `workflow-manual` or `docs/development.md` contradicts the changed rule.
- [ ] In a checkout with no record for v1.0.26, the start check of `workflow-auto` passes the release check without a change by the owner.


## Plan comparison

Codex and Copilot each wrote a plan from the issue text alone. Claude planned at the same time.

**Where the three plans agree**

- The rule changes in one place, Setup step 1 of "Release run" in `REFERENCE.md`. It reuses the comment query that "Table" already gives, takes the newest matching comment, and needs a `pass` row for each step.
- When the table is the proof, the run writes no record and no `hold:` line. A failed `gh` call gets one more try, then the run stops and writes nothing.
- The record scan in `workflow-auto` runs before the version check. So the old no-paths `waits` record needs its own rule, or it still stops the run.
- `workflow-auto` needs two edits: its start check passes the PR to the rule, and its "Publish the release" row no longer lists every published release with no finished record as a reason to wait.
- `docs/development.md` needs no change. Its "Release" section names the table on the PR and not the record.
- No new file or script, and no release.

**Where they differ**

- The old no-paths `waits` record. Copilot deletes it when the proof holds. Codex and Claude leave the file unchanged and stop counting it as a block. Taken: unchanged. "Record" says a record is never deleted, and only the owner may delete this kind. The rule is added to the definition of a finished record, so the record scan and Setup step 1 use the same test.
- `workflow-manual`. Codex adds a line that says to follow the "nothing to run" result. Copilot and Claude change nothing there. Taken: no change. Step 9 point 7 already does what "Release run" says, and a second copy of the rule would be a second place to keep in step.

**Taken from the blind plans**

- From Copilot: give the `gh api` command that reads the body of the comment, so the run does not guess it.
- From Codex: the list of cases to walk through as the check (a comment from another login or for another version, a newer comment with a failed step, a missing step, a draft release, a tag on another commit, a `gh` call that fails once and one that fails twice, and a record of a run that is not finished).

***

**Comment** by `tmathura`, 2026-12-30T22:40:13Z, https://github.com/tmathura/copilot-plugin-cc/issues/160#issuecomment-8236899986

Acceptance criteria that are not met

- In a checkout with no record for v1.0.26, the start check of `workflow-auto` passes the release check without a change by the owner.
  Reason: The PR says that a full start of workflow-auto on a second machine was not run; only the calls of the new rule were tried by hand for v1.0.26.
