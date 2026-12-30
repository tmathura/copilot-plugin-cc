---
kind: "issue"
number: 80
title: "Set up the GitHub repo settings, Dependabot and community files"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-14T20:46:09Z"
updated_at: "2026-12-30T22:37:59Z"
closed_at: "2026-10-19T21:23:26Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/80"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,70]
---

# Issue #80: Set up the GitHub repo settings, Dependabot and community files

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-14T20:46:09Z, https://github.com/tmathura/copilot-plugin-cc/issues/80

## Problem

The GitHub repo is missing some settings and files:

1. Merge commits and rebase merges are allowed, but the workflow uses only squash merges (`.claude/skills/workflow-common/REFERENCE.md`, "Merge style"). The ruleset "Protect main + Copilot review" also allows all three (`allowed_merge_methods`).
2. "Automatically delete head branches" is off. The workflow deletes branches with `gh pr merge --delete-branch`, but a PR merged in the web page leaves its branch behind.
3. Dependabot security updates are off, and there is no `.github/dependabot.yml`. Nothing warns about weak packages in `package-lock.json` or about old GitHub Actions versions.
4. There is no `SECURITY.md`. GitHub shows "no security policy". The plugin runs a CLI and stops processes on the user's computer, so people need a private way to report a problem.
5. Wiki and Projects are on but empty. The docs are in `docs/`.
6. There is no issue template. Outside users get a blank form.
7. The first line of `CLAUDE.md` says the plugin "hands code reviews and coding tasks to" Copilot. That reads oddly. The README and the GitHub About text say "hand off".
8. CodeQL code scanning is off (`code-scanning/default-setup` state `not-configured`). No review step checks for security on purpose: `code-review` looks for correctness bugs, and the Codex, Copilot and CodeRabbit reviews are general.
9. The ruleset does not require review threads to be resolved (`required_review_thread_resolution: false`), so a PR can merge with an open review finding.

## Expected behaviour

- Only squash merges are allowed, in the repo settings and in the ruleset, and merged branches are deleted.
- A PR cannot merge while a review thread is open.
- Dependabot opens PRs for security fixes, and once a week for npm and GitHub Actions updates.
- The repo has a security policy, a bug report template, and no empty Wiki or Projects tabs.
- `CLAUDE.md` uses the same wording as the README.
- CodeQL scans the JavaScript, TypeScript and Actions code on every PR and every push to `main`. A PR with a CodeQL error, or a security alert of high or critical level, cannot merge.

## Solution requirements

- Make the setting changes with `gh repo edit` or `gh api`, and list them in the PR body.
- Add `.github/dependabot.yml` for `npm` and `github-actions`, checked once a week.
- Add `SECURITY.md`, which says to use GitHub private vulnerability reporting, and turn that reporting on.
- Add `.github/ISSUE_TEMPLATE/bug_report.yml`. It asks for the OS, the Copilot CLI version, the plugin version, the steps and the error text. Keep blank issues allowed, because `workflow-ticket` creates issues from its own body.
- Turn on CodeQL default setup (`gh api -X PATCH repos/tmathura/copilot-plugin-cc/code-scanning/default-setup -f state=configured`). Do not add a CodeQL workflow file.
- After the first CodeQL scan on `main` finishes, add a `code_scanning` rule for the tool `CodeQL` to the ruleset "Protect main + Copilot review" (id 24675567), with `alerts_threshold: errors` and `security_alerts_threshold: high_or_higher`. Keep the other rules as they are. Do it in this order, or every open PR is blocked while no scan exists.
- Add the new settings to the "Repo" table in `.claude/skills/workflow-common/REFERENCE.md`, and add CodeQL to its "Branch rules" row and to `docs/development.md`.
- In the `pull_request` rule of the same ruleset, set `allowed_merge_methods` to `["squash"]` and `required_review_thread_resolution` to `true`. Keep its other parameters.
- Do not change the CI workflow or the other ruleset rules.

## Acceptance criteria

- [x] `gh api repos/tmathura/copilot-plugin-cc` shows `allow_squash_merge: true`, `allow_merge_commit: false`, `allow_rebase_merge: false`, `delete_branch_on_merge: true`, `has_wiki: false` and `has_projects: false`.
- [x] Dependabot security updates and private vulnerability reporting are on.
- [ ] `.github/dependabot.yml`, `SECURITY.md` and the bug template exist, and GitHub shows the template on the "New issue" page.
- [x] `gh api repos/tmathura/copilot-plugin-cc/code-scanning/default-setup` shows `state: configured`, and the PR for this ticket shows a CodeQL check.
- [x] `gh api repos/tmathura/copilot-plugin-cc/rulesets/24675567` shows a `code_scanning` rule for `CodeQL`, and the existing rules are unchanged.
- [x] The same ruleset's `pull_request` rule shows `allowed_merge_methods: ["squash"]` and `required_review_thread_resolution: true`.
- [x] `CLAUDE.md` no longer says "hands".

2026-10-14: added CodeQL default setup, so the repo gets a security scan on each PR without a new workflow step.
2026-10-14: CodeQL is now a required check, through a code_scanning rule in the ruleset.
2026-10-14: the ruleset now also allows only squash merges and requires resolved review threads.

## Plan comparison

Codex and Copilot each wrote a plan from the issue text alone.

- All three agree on the six files, the setting commands, the two-step ruleset change (merge methods and threads first, the CodeQL rule only after a scan exists), and that this is not a release.
- `CLAUDE.md` wording: both suggested "hands off ... to". That still contains "hands", which fails an acceptance check, so the plan uses the README wording: "uses the GitHub Copilot CLI to review code or to hand off coding tasks".
- Dependabot alerts: Codex turns them on; Copilot does not. Security updates need alerts on, so the plan takes Codex's step.
- Issue chooser: Copilot adds `config.yml` with `blank_issues_enabled: true`. Blank issues are allowed with no config file, so the plan leaves it out. Codex adds a security link to the bug form; the plan takes it as one note.
- Secrets: Codex asks reporters to leave secrets out of a report in `SECURITY.md`; the plan takes it.
- Order of the CodeQL rule: Copilot would add it after the merge. The plan adds it while the PR is open, but only after both the first scan on `main` and this PR's own CodeQL check have passed. So the rule never waits for a scan that does not come, and it still checks this PR at merge.

The plan review (8 rounds, both reviewers approve at the end) added: a saved copy of every setting and the ruleset before any change, as the rollback source; a check that the ruleset did not change between read and write, and a safe retry after a lost response; a time limit and a stop for the owner on every wait (the CodeQL run on `main` from the `run_id` that turning on default setup returns, and the CodeQL check on this PR); a read-back of each setting; a stop when any `gh` call fails twice. Rejected, with reasons in the review: a YAML schema tool before the merge (no tool on the allowed list; a downloaded package is unreviewed code), a dummy code change to force a CodeQL scan (out of scope; the owner decides), and keeping #80 open after the merge for the YAML checks (a fault found then gets its own ticket).

***

**Comment** by `tmathura`, 2026-12-30T22:37:59Z, https://github.com/tmathura/copilot-plugin-cc/issues/80#issuecomment-8236849706

Acceptance criteria that are not met

- `.github/dependabot.yml`, `SECURITY.md` and the bug template exist, and GitHub shows the template on the "New issue" page.
  Reason: The three files exist. No record shows that somebody looked at the "New issue" page.
