---
kind: "issue"
number: 195
title: "Deny pushes to main, force-pushes and edits of Spec Kit managed files in the shared settings"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:41:21Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/195"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,36]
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
