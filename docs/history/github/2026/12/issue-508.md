---
kind: "issue"
number: 508
title: "Stop a review with no changes before Copilot starts"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-31T21:49:59Z"
updated_at: "2026-12-31T22:01:27Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/508"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,35]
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

- [ ] A test shows that an empty review leaves no job in the list.
- [ ] Tests for both review commands show that Copilot is not started when the working tree has no changes, and when the branch has none.
- [ ] A test shows that a change with only a new file is still reviewed.
- [ ] `docs/companion-cli.md` says what a script gets.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
