---
kind: "issue"
number: 68
title: "Move the manual release run to after the merge"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-10-13T22:18:12Z"
updated_at: "2026-10-13T23:09:21Z"
closed_at: "2026-10-13T23:09:21Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/68"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,38]
---

# Issue #68: Move the manual release run to after the merge

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-13T22:18:12Z, https://github.com/tmathura/copilot-plugin-cc/issues/68

## Problem

Principle VI in `.specify/memory/constitution.md` says: "Before each release, a person MUST run the plugin with `claude --plugin-dir` on a real git repo, on the owner's system". Users install the plugin from `main`, so a merged PR that raises the version is already shipped. The manual run must therefore happen before the merge.

The owner wants a workflow that fixes tickets and merges them while no one is at the computer (the `workflow-auto` ticket). That workflow cannot merge a PR that changes the plugin, because no person can do the manual run first.

`docs/development.md` "Release" lists the manual run as step 4 of the PR that raises the version, before the merge.

## Expected behaviour

The person's manual run comes after the merge and before the GitHub release `vX.Y.Z` is published. A PR that changes the plugin can be merged when its tests, CI and review loops pass.

## Solution requirements

- Amend Principle VI: the person's manual run, on the owner's system, happens after the merge and before the GitHub release is published. Keep what the run covers (a review, a background task with status and result, cancel, and the review gate) and the CI rule.
- Say the accepted risk in the constitution, in one sentence: a user who updates from the marketplace can get a version before its manual run.
- If the manual run fails, the fix is a new ticket and a new patch release. The failed version gets no GitHub release.
- Raise the constitution version, and record the change, as its Governance section says.
- In `docs/development.md` "Release", move the manual run out of "In the PR that raises the version" and put it after the merge, before `gh release create`.
- Docs only. No change under `plugins/copilot/`, so this is not a release.

## Acceptance criteria

- [ ] Principle VI puts the person's manual run after the merge and before the GitHub release is published.
- [ ] The constitution names the risk of a marketplace update before the manual run, and says what happens when the run fails.
- [ ] The constitution version is raised, and the change is recorded as its Governance section says.
- [ ] `docs/development.md` "Release" lists the manual run after the merge and before `gh release create`, and no longer lists it in the PR steps.
- [ ] No other file still says the manual run comes before the merge.
- [ ] `npm test` passes.
