---
kind: "issue"
number: 195
title: "Deny pushes to main, force-pushes and edits of Spec Kit managed files in the shared settings"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:41:21Z"
updated_at: "2026-12-30T00:38:58Z"
closed_at: "2026-12-30T00:38:58Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/195"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,47]
---

# Issue #195: Deny pushes to main, force-pushes and edits of Spec Kit managed files in the shared settings

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:21Z, https://github.com/tmathura/copilot-plugin-cc/issues/195

## Problem

"Never commit or push on `main`" and "Never force-push" (`.claude/skills/workflow-common/REFERENCE.md:187-191`) are rules in text only. So is "Spec Kit skills (managed, do not edit)" in `CLAUDE.md`. A long auto run with a summarized context can break them, and nothing stops it. `.claude/settings.json` has no `permissions` block.

Another repo with a similar workflow denies these in its shared settings: `git push` to `main`, force-push, `git reset --hard`, `rm -r`, and Edit and Write on `.specify/templates/**`, `.specify/scripts/**`, `.specify/extensions/**` and `.claude/skills/speckit-*/**`.

## Expected behaviour

Claude Code refuses those actions in every clone, whatever the session's context holds. The workflow steps still run.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Add a `permissions.deny` list to `.claude/settings.json`.
- Check each pattern against the commands the skills run. The page-step retry uses `git restore --source=<HEAD> …` (`REFERENCE.md:275`), and release run step 6 uses `git reset --hard` in a throwaway repo (`RELEASE.md:170`). Do not deny those, or narrow the pattern.
- Spec Kit's own upgrade (`specify` CLI, `docs/development.md`) must still work. Say how.
- Extend `tests/shared-settings.test.mjs` to check the list.
- Also add a `permissions.allow` list of read-only calls that the workflow runs often: for example `git log`, `git diff`, `git status`, `git show`, `git fetch`, `gh pr view`, `gh pr list`, `gh issue view` and the read-only `gh api` calls of the review loops. Allow nothing that writes.
- `workflow-auto` never edits `.claude/settings.json`. Say so in its rules.

## Acceptance criteria

- [ ] The deny list is in `.claude/settings.json`, and the test checks it.
- [ ] No workflow step or release run step is blocked by it (listed in the PR body).
- [ ] The allow list holds only read-only calls, and the test checks it.
- [ ] `workflow-auto` says it never edits `.claude/settings.json`.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.



## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: deny pushes to `main`, force pushes and edits of the files that Spec Kit manages; allow only read commands; `workflow-auto` never edits the settings file; a test holds both lists.
- Differences: Codex adds a hook that reads the git arguments. The plan does not: the issue asks for lists, and the ruleset on GitHub stops a push to `main`. Codex also refuses each recursive `rm`. The plan refuses it only on the managed folders, because the release run and the cleanup need it.
- Taken from the plan review: more forms of a push to `main` and of a force push (both); options that write or open a browser (both); `git fetch` and `git ls-remote` are not allowed, because an option of them starts a program (Codex); each rule is tried before it goes in (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. A plain `git push` from `main` stays a named limit.

loop ended: no finding changed a requirement or a contract
