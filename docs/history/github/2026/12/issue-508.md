---
kind: "issue"
number: 508
title: "Stop a review with no changes before Copilot starts"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-31T21:49:59Z"
updated_at: "2027-01-01T14:52:27Z"
closed_at: "2027-01-01T14:43:53Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/508"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,47]
---

# Issue #508: Stop a review with no changes before Copilot starts

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T21:49:59Z, https://github.com/tmathura/copilot-plugin-cc/issues/508

## Problem

A review with no changes still starts Copilot. `collectReviewContext` gives `fileCount: 0`, and `executeReviewRun` in `plugins/copilot/scripts/copilot-companion.mjs:480` does not look at it. Tried on 2026-12-31: a clean repo with the scope `working-tree` gives a context with 0 files and no error.

The command files tell Claude to look for changes first. But they also say to run the review when in doubt, and a direct call of the companion has no such check. The run then uses Copilot's quota and time, and the answer is about nothing.

## Expected behaviour

A review with no changes ends at once with a clear message, such as "Nothing to review: the working tree diff is empty." Copilot does not start.

## Solution requirements

- Check it in the companion, for `/copilot:review` and `/copilot:adversarial-review` and for each scope.
- Decide in the plan if this is an error or a normal end, look at what a script gets with `--json`, and write it in `docs/companion-cli.md`.
- An untracked file that the review skips, such as a link or a binary file, still counts as a change.
- Decide in the plan if the review gate needs the same check. The gate also reviews Claude's last message.
- This changes the plugin, so it is a patch release.
- Check it before the job is made, so that an empty review leaves no failed job in the list.

## Acceptance criteria

- [x] A test shows that an empty review leaves no job in the list.
- [x] Tests for both review commands show that Copilot is not started when the working tree has no changes, and when the branch has none.
- [x] A test shows that a change with only a new file is still reviewed.
- [x] `docs/companion-cli.md` says what a script gets.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on the cause and on the place of the fix: `handleReviewCommand` makes the job before anything looks at the changes, so the check goes there, before the job. All three leave the review gate as it is, because it also reviews Claude's last message.
- Different: Codex and Copilot CLI end an empty review with exit code 0 and a new JSON object. Claude ends it with an error: exit code 1, the message on stderr and nothing on stdout. Taken: the error. The docs tell a script to look at the exit code, and exit code 0 means today that there is a review. With exit code 0, a script could take an empty review for an approval. The error also needs no new JSON form, and it is how a wrong scope ends today.
- Different: Codex and Copilot CLI collect the full review text before the job, and look at the number of files. Claude only asks git whether there is a change. Taken: Claude's, because an untracked folder that is a git repo of its own counts as a file there, but not as a change for the scope `auto`. The job also still shows the time that the collection takes.
- Taken from both: a test with only a skipped binary file, and a test that the review gate still runs in a clean repo.
- Refactor: none.

Plan review: 1 rounds, Codex needs-attention, Copilot CLI needs-attention; exit: no finding changed a requirement or a contract

Bug notes: .specify/bugs/508-stop-review-without-changes/

***

**Comment** by `tmathura`, 2027-01-01T13:53:55Z, https://github.com/tmathura/copilot-plugin-cc/issues/508#issuecomment-8282507416

Plan review round 1 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI needs-attention, 1 finding

fixed: Codex: the command files tell Claude to return stdout only, so nothing tells it to pass on the message of an empty review

fixed: Codex: the branch check does not say that it uses the full name of the default branch, and no test has a tag with that name

fixed: Codex: the plan does not say why a new folder that is a git repo of its own is no change with an explicit scope

fixed: Codex: the Constitution Check says that the check only reads, but clean filters can run, and the plan does not name the four commands that must pass

fixed: Copilot CLI: the plan does not name the four commands that must pass

loop ended: no finding changed a requirement or a contract
