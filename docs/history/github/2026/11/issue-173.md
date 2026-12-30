---
kind: "issue"
number: 173
title: "Check the staged text of bug notes before each commit"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-11-18T10:17:23Z"
updated_at: "2026-12-30T22:40:34Z"
closed_at: "2026-12-25T20:01:45Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/173"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,72]
---

# Issue #173: Check the staged text of bug notes before each commit

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-11-18T10:17:23Z, https://github.com/tmathura/copilot-plugin-cc/issues/173

## Problem

The "Input" rule of `.claude/skills/workflow-common/BUG-TRIAGE.md` says: "Before each commit of
the bug folder, check that it holds no token, password or signed URL (constitution Principle IV),
and remove any you find." The rule checks the files on disk. A commit holds the staged copy.

Failing case: a bug note under `.specify/bugs/` is staged, and it holds a token. `workflow-commit`
step 3 does the check and removes the token from the file on disk. Step 4 runs only when nothing
is staged, so nothing stages the file again. `git commit -F` then commits the staged copy, with
the token, and `workflow-pr` pushes it.

The reviews of #167 found this three times (`code-review` in rounds 1 to 5, and CodeRabbit on PR
#171). It was not fixed there, because the rule was the same before #167, and #167 only moved
text. Since #167 the check runs before `workflow-commit` stages a bug file itself, so only a file
that was staged before the call has the gap.

A plain "stage the file again" is not enough. Rounds 1 to 3 of #167 tried it: when the file also
has changes that were left out of the commit on purpose, `git add -- <file>` adds them too.

A second, smaller point from the same reviews: `workflow-commit` step 4 runs only when nothing is
staged. When `workflow-manual` passes a file list and one other change is staged already (for
example from `git rm`), the listed files are not staged, and the report does not say so.

## Expected behaviour

A token, password or signed URL that the check finds never reaches a commit, also when the file
was staged before the check. A commit never silently leaves out files from the passed file list.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- The check looks at what the commit will hold: the staged text
  (`git diff --staged -- .specify/bugs/`), not only the files on disk.
- Say what happens after a removal for each case: the file has no other unstaged change (stage it
  again); the file has unstaged changes that were left out (stop and report, or another safe
  way). Do not stage changes that were left out.
- Keep the rule in one place (`BUG-TRIAGE.md` "Input"), with only a pointer in `workflow-commit`.
- Decide in the plan whether `workflow-commit` step 4 stages a passed file list when something
  is staged already, or stops and reports the files that are not staged.
- Walk through each path in the PR body: a file list from `workflow-manual`, `git add -u`,
  "Pick files", files staged before the call, a staged deletion, `--allow-empty`.

## Acceptance criteria

- [x] The rule says to check the staged text of the bug folder before each commit.
- [x] After a removal, the commit does not hold the removed text, in each path named above.
- [x] No step stages a change that was left out of the commit on purpose.
- [x] `workflow-commit` does not silently leave out files from a passed file list.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: check the staged copy after the staging; stage a file again after a removal only when it has no other change; otherwise stop; keep the rule in `BUG-TRIAGE.md` with a pointer in `workflow-commit`.
- On `main`, step 5 of `workflow-commit` already checks the staged copy of each file (added after this issue was written). So the plan is smaller: one rule says that a file with staged and unstaged changes stops the commit. Then a second staging can add nothing else.
- Taken from the plan review: the question "Stage the whole file" goes away (Codex, Copilot); a failed `git add` stops (Codex); a deleted file that is on the disk again counts as a mixed file (Codex); a staged file that is not on the passed list stops the commit (Codex); with no list, the other tracked changes are offered too (Copilot); the report names each untracked file (Codex).
- Taken from the comment on this issue: the option "Pick files" is gone.
- Not taken: tests that look for words in the rule texts (Copilot); staging parts of a file with `git apply --cached`; a check of the names of deleted files (Codex; they are public on `main`); a rule for bug notes that a merge of `main` brings in (Codex; they are public already); a file that somebody edits while the check runs (Codex).
- Plan review: 2 rounds, Codex and Copilot `needs-attention` in both. Each finding is applied, or rejected as above.

Scope, 2026-12-25: `workflow-commit` no longer offers "Pick files", as the comment on this issue asks.

loop ended: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-12-18T23:42:39Z, https://github.com/tmathura/copilot-plugin-cc/issues/173#issuecomment-7856534347

A related gap, from another repo with a similar workflow:

`.claude/skills/workflow-commit/SKILL.md:35` offers **Pick files**. That can leave ticket changes out of a commit, so the review round never sees them. The other repo removed the option. With a file list it always also stages the remaining tracked changes (`git add -u`). After staging, it checks that nothing of the ticket's is left unstaged or untracked, unless `--only` is given.
