---
kind: "issue"
number: 26
title: "Make the workflow and release docs match how the owner works"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-10-11T18:22:17Z"
updated_at: "2026-10-13T20:02:59Z"
closed_at: "2026-10-12T17:30:10Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/26"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,76]
---

# Issue #26: Make the workflow and release docs match how the owner works

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-11T18:22:17Z, https://github.com/tmathura/copilot-plugin-cc/issues/26

## Problem

The workflow and release docs no longer match how the owner works, and some release rules can't be met as written. (This ticket also takes in #35.)

**Ticket workflow.** The "Ticket workflow" list in `docs/development.md` differs from the steps the owner's `cpcc-workflow-*` skills run. The doc says anyone "can follow the same steps by hand", so the list must be right:

- **Order.** The doc opens the issue first, then branches, then plans. The workflow plans first, has Codex and Copilot review the plan, then opens the issue, then branches.
- **No test step before the commit.** The workflow runs `npm run build`, `npm test` and `npm run check-version` before each commit.
- **No review before the commit.** The workflow reviews the diff and checks it against `CLAUDE.md` and the docs it links to.
- **Step 6 names only Codex, once.** The workflow runs a Codex review and a Copilot review of the branch together, in rounds, until both approve or only rejected findings are left.
- **Step 7 is one pass.** The workflow repeats the PR review in rounds: fix, a Codex and Copilot review of the fixes, push, reply to and resolve each thread, and wait for the next reviews. It ends when no reviewer has findings and no thread is open.
- **Step 8 says "Until the repo has CI".** The repo has CI now (`.github/workflows/pull-request-ci.yml`). Every check must pass before the merge.
- **Nothing after the merge.** The workflow removes the worktree and the branch, and pulls `main`.

**Release.**

- The constitution (Principle VI) and the port's `quickstart.md` require a person's manual run, with review steps 2 and 3 on Windows and on macOS or Linux. The owner only has Windows, so T083 stayed open for 1.0.0 (#12, PR #24), and it will stay open for every release.
- `docs/development.md` "Release" step 4 says "Merge, and tag the release", but not how. 1.0.0 merged without a tag or a GitHub release. Upstream codex-plugin-cc publishes a GitHub release `vX.Y.Z` for each version.

## Expected behaviour

The "Ticket workflow" list gives the same steps, in the same order, as the workflow the owner runs. The owner can meet every release rule, and each release has a tag `vX.Y.Z` and a GitHub release.

## Solution requirements

**Ticket workflow**

- Rewrite the "Ticket workflow" list in `docs/development.md` to fix each point above. Keep it short: steps and their rules, not the skills' internals (poll scripts, round limits, question wording).
- Name the slash commands a person runs by hand: `/codex:adversarial-review` and `/copilot:adversarial-review` with branch scope. If one reviewer is not set up, the step runs with the other one.
- End the list with the cleanup after the merge, and link to "Release" for a ticket that raises the version.

**Release**

- Amend Principle VI so the person's manual run is on the owner's system (Windows today), and macOS and Linux are covered by CI's automated tests. Raise the constitution version as its Governance section says.
- Make the "Release" section in `docs/development.md` the live release checklist:
  - When a ticket is a release: when it changes anything under `plugins/copilot/` or `.claude-plugin/marketplace.json`, because Claude Code updates an installed plugin by its version. A ticket that changes only repo files (docs, specs, tests, CI, scripts, package files, README) is not. The level follows SemVer by what users see: patch for a fix, minor for a new command, flag or behaviour, major for a breaking change. Each user-facing ticket is its own release.
  - The PR that raises the version adds a `### X.Y.Z` entry at the top of the "Copilot plugin" section of `plugins/copilot/CHANGELOG.md`: a few plain bullets that say what changed for users. The summary lives in the repo, so it survives a move away from GitHub.
  - After the merge, publish a GitHub release like upstream's (https://github.com/openai/codex-plugin-cc/releases): tag `vX.Y.Z` on the merge commit, title `vX.Y.Z` (the first release is titled "Initial Release", as upstream's is), and notes that are the `CHANGELOG.md` entry followed by GitHub's generated notes (`gh release create vX.Y.Z --notes-file <entry> --generate-notes`).
  - The full PR list for any release also comes from git: `git log --oneline v<previous>..v<version>`, because every squash merge puts the PR title in the commit subject.
  - `v1.0.0` was published this way.

**Both**

- Do not edit `specs/005-copilot-plugin-port/`. It is history now that the feature has merged.
- Docs only. No change under `plugins/copilot/`, so no release.

## Acceptance criteria

**Ticket workflow**

- [ ] The list plans before it opens the issue, and the plan gets a Codex and Copilot review.
- [ ] The list has a test step and a diff review before each commit.
- [ ] The branch review names both Codex and Copilot, and repeats until both approve or only rejected findings are left.
- [ ] The PR review step repeats until no reviewer has findings and no thread is open.
- [ ] The merge step needs every CI check to pass, and no longer says "Until the repo has CI".
- [ ] The list ends with the cleanup after the merge, and links to "Release".
- [ ] No other file outside `specs/` still says the branch gets only a Codex review.

**Release**

- [ ] Principle VI matches what the owner can run, and the constitution version is raised.
- [ ] `docs/development.md` "Release" says when a ticket is a release and how to pick the level, and lists the manual run, the `CHANGELOG.md` entry, the tag and the GitHub release (summary plus generated notes).

**Both**

- [ ] `specs/005-copilot-plugin-port/` is unchanged.
- [ ] `npm test` passes.
