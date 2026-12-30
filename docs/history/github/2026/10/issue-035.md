---
kind: "issue"
number: 35
title: "Make the ticket workflow in development.md match the steps the workflow runs"
state: "closed"
state_reason: "duplicate"
labels: ["documentation","duplicate"]
author: "tmathura"
created_at: "2026-10-11T22:08:09Z"
updated_at: "2026-10-13T20:03:10Z"
closed_at: "2026-10-11T22:13:21Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/35"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,42]
---

# Issue #35: Make the ticket workflow in development.md match the steps the workflow runs

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-11T22:08:09Z, https://github.com/tmathura/copilot-plugin-cc/issues/35

## Problem

The "Ticket workflow" list in `docs/development.md` no longer matches the steps the owner's `cpcc-workflow-*` skills run. The doc says anyone "can follow the same steps by hand", so the list must be right. It differs in these places:

- **Order.** The doc opens the issue first, then branches, then plans. The workflow plans first, has Codex and Copilot review the plan, then opens the issue, then branches.
- **No test step before the commit.** The workflow runs `npm run build`, `npm test` and `npm run check-version` before each commit.
- **No review before the commit.** The workflow reviews the diff and checks it against `CLAUDE.md` and the docs it links to.
- **Step 6 names only Codex, once.** The workflow runs a Codex review and a Copilot review of the branch together, in rounds, until both approve or only rejected findings are left.
- **Step 7 is one pass.** The workflow repeats the PR review in rounds: fix, a Codex and Copilot review of the fixes, push, reply to and resolve each thread, and wait for the next reviews. It ends when no reviewer has findings and no thread is open.
- **Step 8 says "Until the repo has CI".** The repo has CI now (`.github/workflows/pull-request-ci.yml`). Every check must pass before the merge.
- **Nothing after the merge.** The workflow removes the worktree and the branch, and pulls `main`.

## Expected behaviour

The "Ticket workflow" list gives the same steps, in the same order, as the workflow the owner runs. Someone who follows it by hand gets the same result.

## Solution requirements

- Rewrite the "Ticket workflow" list in `docs/development.md` to fix each point above. Keep it short: steps and their rules, not the skills' internals (poll scripts, round limits, question wording).
- Name the slash commands a person runs by hand: `/codex:adversarial-review` and `/copilot:adversarial-review` with branch scope. If one reviewer is not set up, the step runs with the other one.
- Leave the "Release" section to #26, which covers when a ticket is a release and how to publish it. The ticket workflow can link to it.
- Docs only. No change under `plugins/copilot/`, so no release.

## Acceptance criteria

- [ ] The list plans before it opens the issue, and the plan gets a Codex and Copilot review.
- [ ] The list has a test step and a diff review before each commit.
- [ ] The branch review names both Codex and Copilot, and repeats until both approve or only rejected findings are left.
- [ ] The PR review step repeats until no reviewer has findings and no thread is open.
- [ ] The merge step needs every CI check to pass, and no longer says "Until the repo has CI".
- [ ] The list ends with the cleanup after the merge, and links to "Release" for a version bump.
- [ ] No other file in the repo still says the branch gets only a Codex review.
- [ ] `npm test` passes.

***

**Comment** by `tmathura`, 2026-10-13T20:03:10Z, https://github.com/tmathura/copilot-plugin-cc/issues/35#issuecomment-6154097084

Duplicate of #26.
