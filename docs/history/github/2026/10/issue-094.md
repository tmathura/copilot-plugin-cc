---
kind: "issue"
number: 94
title: "Handle Dependabot PRs as normal tickets"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-19T21:25:33Z"
updated_at: "2026-12-30T22:38:15Z"
closed_at: "2026-12-30T11:42:57Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/94"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,52]
---

# Issue #94: Handle Dependabot PRs as normal tickets

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-19T21:25:33Z, https://github.com/tmathura/copilot-plugin-cc/issues/94

## Problem

Since #80, Dependabot opens PRs for npm and GitHub Actions updates, and for security fixes. These PRs have no issue, no `[#n]` subject and no `<type>/<n>-<slug>` branch (for example `dependabot/github_actions/actions/checkout-7.0.1`). The constitution ("Development workflow") says each change has one GitHub issue and one branch `<type>/<n>-<slug>`, and that commit subjects are `[#n] Imperative description`. No doc says who handles a Dependabot PR. `workflow-auto` takes only issues the owner opened, so it never takes them.

Four opened right after the #80 merge: #89 (`actions/checkout` 7.0.1), #90 (`actions/setup-node` 7.1.0), #91 (`@types/node` 26.6.5) and #92 (`typescript` 7.0.2). #91 and #92 are major updates. `@types/node` 26 types Node APIs newer than the Node 22 that `engines` and CI use, so code that type-checks could fail for users.

## Expected behaviour

Each Dependabot update goes through the normal ticket workflow: an issue, a ticket branch, the review loops and a squash-merged PR with a `[#n]` title. The constitution needs no change.

## Solution requirements

- **One issue per Dependabot PR.** The workflow makes it with `workflow-ticket`, under the owner's account, so `workflow-auto` takes it like any owner issue. Title `Update <dependency> to <version>`. Type label `bug` for a Dependabot security update, `enhancement` for a version update. The body links the Dependabot PR and copies its release notes link. Before making an issue, check that the PR's author is `app/dependabot` (anyone can open a PR titled "Bump ..."), and that no issue for that PR exists yet (search for its link).
- **Major updates wait for the owner.** An issue for a semver-major update also gets the `question` label, because it can break the build or the supported Node version. Minor and patch updates, and security updates, run without asking.
- **The change moves to a ticket branch.** `workflow-branch` makes `<type>/<n>-<slug>` from `origin/main` as usual. The Dependabot commit is applied with `git cherry-pick -n <sha>` (this keeps Dependabot's exact `package-lock.json` change) and committed with `workflow-commit`. Then test, review, PR and merge as for any ticket. Not a release: these files are outside the plugin.
- **The Dependabot PR closes itself.** After the ticket PR merges, Dependabot sees the update on `main` and closes its PR. If it is still open after the next Dependabot run, close it with a comment that names the ticket PR.
- **Fewer PRs.** In `.github/dependabot.yml`, group the minor and patch updates of each ecosystem (`groups`, one for npm and one for GitHub Actions), so a week gives at most two version-update PRs, plus one per major update. Ignore semver-major updates of `@types/node` (`ignore` with `update-types: ["version-update:semver-major"]`), so the types follow the Node 22 runtime. Moving to a newer Node is its own ticket.
- **Order.** The Dependabot issues join the queue and are ranked by the `workflow-auto` "Order" rules. Their fixed place: a security update ranks with "wrong results" (a known weakness), and a version update ranks with "rare edge cases", because these packages are dev dependencies and CI actions that users do not install. When several updates touch the same file (`package.json`, `package-lock.json` or the CI workflow), run them one after the other, oldest PR first, so that each starts from the `main` that the last one merged.
- **New Dependabot PRs during a run.** A backlog run checks for new Dependabot PRs after each merge, in the same step that lists the new issues again, and makes their issues then. A one-ticket run makes them but does not fix them.
- **Where it is written.** `docs/development.md` ("Tickets") gets a short Dependabot part. `workflow-auto` "Input" makes the issues for open Dependabot PRs before it ranks the queue. REFERENCE.md "Repo" table names the rule in the "Security" row.
- **The four open PRs.** After this ticket merges, #89 and #90 run as normal tickets. #91 is closed by the new `@types/node` rule. #92 (`typescript` 7) gets its issue with the `question` label.

## Acceptance criteria

- [x] `docs/development.md` says that each Dependabot PR gets an issue and goes through the ticket workflow on a ticket branch.
- [x] `workflow-auto` makes an issue for each open Dependabot PR by `app/dependabot` that has none, with the type label, and `question` for a major update.
- [x] `workflow-auto` "Order" gives Dependabot issues their place (security updates with wrong results, version updates with rare edge cases), and its after-merge step checks for new Dependabot PRs.
- [x] `.github/dependabot.yml` groups minor and patch updates per ecosystem and ignores semver-major updates of `@types/node`.
- [x] The constitution and the docs do not disagree about Dependabot PRs.
- [ ] #89 to #92 are handled as the last requirement says.

2026-10-19: the owner decided that Dependabot PRs are handled with issues like normal tickets, and left the details to the recommendations above. The constitution stays as it is.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: one issue for each Dependabot PR, the commit moved to a ticket branch with `git cherry-pick -n`, the procedure in "Tickets" with pointers in `workflow-auto`, and groups in `.github/dependabot.yml`.
- Decision: a security update runs without asking, also for a major version. `actions/checkout` and `actions/setup-node` run as normal tickets, as this issue says for #89 and #90; #176 took the place of #90. `typescript` 7 waits for the owner (#211 took the place of #92).
- Taken from the plan review: the open `@types/node` PR is closed before the first look for new PRs (both); a security update is known by its open alert (Copilot); all commits of the PR are taken, and only when each is by Dependabot and the head is the one that was read (both); a conflict asks Dependabot for a new version of its PR (Codex); a PR that stays open is closed at a later start too (Codex); a title for a group (Copilot); updates of the same file run oldest first (Copilot).
- Not taken: `app/dependabot` as the wrong name (both). `gh pr list` shows this name; the REST API shows `dependabot[bot]`. The plan names both.
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each other finding is applied.

loop ended: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-12-30T22:38:14Z, https://github.com/tmathura/copilot-plugin-cc/issues/94#issuecomment-8236855589

Acceptance criteria that are not met

- #89 to #92 are handled as the last requirement says.
  Reason: The @types/node PR is closed and the typescript update got its issue with the question label, but the tickets for actions/checkout (#466) and actions/setup-node (#467) are still open, so these two updates have not run to a merge yet.
