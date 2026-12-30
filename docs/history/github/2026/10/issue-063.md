---
kind: "issue"
number: 63
title: "Run CI on main after merge and require it before merge"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-13T19:42:59Z"
updated_at: "2026-10-14T20:20:39Z"
closed_at: "2026-10-14T20:20:39Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/63"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,39]
---

# Issue #63: Run CI on main after merge and require it before merge

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-13T19:42:59Z, https://github.com/tmathura/copilot-plugin-cc/issues/63

## Problem

`.github/workflows/pull-request-ci.yml` runs only on `pull_request`. Two gaps follow:

1. No CI runs on `main` after a squash merge. The PR run tests the PR merged with `main` as it was at that time. If `main` moved after that run, the merge commit on `main` was never tested. The release tag `vX.Y.Z` goes on that merge commit (`docs/development.md`, "Release").
2. The ruleset "Protect main + Copilot review" does not require any status check. A PR with failing CI can still be merged.

## Expected behaviour

- Every push to `main` runs the same CI jobs as a PR, on all three operating systems.
- A PR cannot merge while its CI fails.
- A PR cannot merge unless its branch has the latest `main`. Then the PR CI tests the same code that lands on `main`.

## Solution requirements

- Add `push: branches: [main]` to the existing workflow. Do not add a second workflow.
- Rename the workflow and file if the name "Pull Request CI" no longer fits (for example `ci.yml`, "CI"). Keep the job names stable, because the required checks match them.
- Add the three `CI (<os>)` jobs as required status checks in the ruleset. Turn on "Require branches to be up to date before merging" (`strict_required_status_checks_policy: true`). This is a repo setting, so record the change in the PR body.
- Before the merge, the workflow skills bring the branch up to date with `main` (for example `gh pr update-branch`), wait for CI to pass again, then merge.
- Update `docs/development.md` (and `.claude/skills/workflow-common/REFERENCE.md`, "Branch rules") to say CI runs on `main` and is required. Before "publish a GitHub release", check that CI on the merge commit passed.

## Acceptance criteria

- [ ] After the PR merges, a CI run for the merge commit appears on `main` and passes on ubuntu, macOS and Windows.
- [ ] `gh api repos/tmathura/copilot-plugin-cc/rulesets/24675567` shows a `required_status_checks` rule with the three CI jobs and `strict_required_status_checks_policy: true`.
- [ ] A PR whose branch is behind `main` cannot be merged until it is updated.
- [ ] The docs name both changes.


2026-10-13: skill names updated, because #66 renamed the `cpcc-workflow-*` skills to `workflow-*`.

***

**Comment** by `tmathura`, 2026-10-14T12:47:36Z, https://github.com/tmathura/copilot-plugin-cc/issues/63#issuecomment-6168690216

workflow-auto: waits for the owner

**Where it stopped:** Step 5 (test), before the first commit. Branch `feature/63-run-ci-on-main`,
worktree `.claude/worktrees/feature-63-run-ci-on-main`, with the 6 edited files not yet committed. No
PR. The ruleset is not changed yet (the plan changes it just before the PR).

**Why:** `npm test` fails one test on this machine: "SessionEnd stops three running jobs within 5 s,
also a Copilot whose companion is dead, and removes only those jobs" (`tests/runtime.test.mjs:2059`)
took 6.8 to 7.2 s, 3 runs out of 3. It fails the same way on `main` (`bc4f1ef`), so this ticket did
not cause it; CI on PR #74 passed it on Windows. The machine runs about 134 `node.exe` and 24
`codex.exe` processes, many started on 12 and 13 October. A slow machine is an environment problem,
and the run stops for it. The run did not end processes it did not start.

**Decision needed:**

1. **End the leftover processes, then run again (Recommended).** Check in Task Manager which
   `node.exe` and `codex.exe` processes are left from old sessions, end them, then run
   `/workflow-auto 63`. The run resumes at Step 5 in the same worktree.
2. **Accept CI as the test proof for this ticket.** The ticket changes no code, only the CI
   workflow, a repo setting and docs. The run goes on with the local failure noted in the PR body,
   and CI on all three systems must pass.
3. **Open a ticket for the timing test** (a test change), and hold this one until it merges.

Answer with a comment that starts `decision:`, then remove the `question` label. Only a comment from
the owner's account counts.

<details>
<summary>The approved plan (Codex and Copilot: 3 rounds, both approve)</summary>

1. `.github/workflows/pull-request-ci.yml`: add `push: branches: [main]`. Keep the file name, the
   workflow name "Pull Request CI" and the job names, for upstream parity (the file maps 1:1 in
   `UPSTREAM.md`).
2. Ruleset 24675567: PUT the saved GET (read-only fields dropped) plus a `required_status_checks`
   rule with `CI (ubuntu-latest)`, `CI (macos-latest)`, `CI (windows-latest)` (`integration_id`
   15368, GitHub Actions) and `strict_required_status_checks_policy: true`, sent with `--input`.
   Read it back and diff it. Applied just before the PR; the PR body gives the rollback.
3. `workflow-manual` Step 9: a "Bring the branch up to date" procedure for `BEHIND` (fetch, merge
   `origin/main`, Steps 5, 6, 7b, 8, 8b, readiness again), used by the first check, the point 1
   recheck and a refused merge; read `mergeStateStatus` after the checks end; check `MERGED`
   whatever the merge exit code.
4. `workflow-auto`: the "not ready" row and the "not `MERGED`" row use that procedure for `BEHIND`;
   "Ready for the next ticket" needs the push run on the merge commit to end with `success`.
5. `REFERENCE.md`: "Branch rules" names the required checks and the up-to-date rule; a new "CI"
   row; "Result" finds the push run with `gh run list --workflow pull-request-ci.yml --branch main
   --event push --commit <sha>`, retries for up to 10 minutes, watches it for up to 30 minutes, and
   reads `conclusion`: `success` pass, `failure` fail, anything else `unsure`. The table gets a row
   "CI on the merge commit".
6. `docs/development.md` steps 11 and 12 and "Release", and the README CI difference line.

Rejected: a cap on update rounds (solo repo); `UNKNOWN` handling in `workflow-manual` (out of
scope); renaming the workflow (optional in the issue, kept for parity); editing
`specs/005-copilot-plugin-port/call-site-map.md` (a merged spec folder is history).
</details>

***

**Comment** by `tmathura`, 2026-10-14T19:17:55Z, https://github.com/tmathura/copilot-plugin-cc/issues/63#issuecomment-6176375057

The owner decided in the session: the timing tests are fixed on `main` (#75, #77), so merge `main` into the branch and go on. The `question` label is removed.
