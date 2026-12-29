---
name: workflow-pr
description: Push a copilot-plugin-cc ticket branch and open its PR against main with the Problem / Change / Testing body, or, if the PR is already open, push and rewrite its body to the current state.
argument-hint: "[draft]"
---

# workflow: pr

First read the repo's `.claude/skills/workflow-common/REFERENCE.md`, as its "Reading these files"
says. Follow its "Commit and push rules". Read `EXPORT.md` next to it too.

A case not covered here: stop and ask.

## Checks

Stop and report if one of these fails:

1. `git remote get-url origin` is the remote in REFERENCE.md.
2. `git branch --show-current` is not `main` and matches `<type>/<n>-<slug>`, or the export branch
   `export/<n>-history` (`EXPORT.md`). Take `<n>` from it.
3. `gh auth status` shows a login, and `gh api repos/tmathura/copilot-plugin-cc --jq .permissions.push`
   prints `true`.
4. Nothing of the ticket is left uncommitted. This skill never commits. Read
   `git status --porcelain --untracked-files=all`:
   - a tracked change, staged or not, or an untracked file that the ticket created (it is in the ticket's
     file list or planning folder, or the plan names it): the check fails. Name each path;
   - an untracked file that is not the ticket's: name it in the report and go on, because a push sends only
     commits. Say there that the file must go before a review of the working tree and before the merge.
     When you cannot tell whose file it is, the check fails;
   - for an export branch, each line fails the check (`EXPORT.md`).
5. After `git fetch origin`, `git log origin/main..HEAD` shows at least one commit.
6. Only when the issue has a `Spec:` or `Bug notes:` line, and not for an export branch. For the folder of that line,
   and for no other folder that the branch changed, these two exit with 0:
   - `node .claude/skills/workflow-common/review-rounds.mjs current <folder>`: "Spec review page" in REFERENCE.md
     has nothing left to do. Only check it here. Do not build, remove or put back a page;
   - `node .claude/skills/workflow-common/review-rounds.mjs check <folder>`: each round commit has its entry. When it
     exits with 1, ask the question of "The record file" in `REVIEW-LOOP.md`.

## Push

Run `git push -u origin HEAD`. If the push is rejected, stop and report. Do not rebase or force.
A push that GitHub's push protection refuses stops the run ("Commit and push rules"). Skip this
section for an export branch: each of its pushes is one of `EXPORT.md` step 7 or 11, with its checks.

## Body

1. Read `git log origin/main..HEAD` (subjects and bodies), `git diff origin/main...HEAD --stat`, the
   diff, and the issue. Write its title and its body to two files first, as the export reads
   them as two fields (`gh issue view <n> --json title --jq .title > "<scratchpad>/issue-<n>-title.txt"`,
   and `--json body --jq .body` to `issue-<n>-body.md`), and check both before you read them:
   `npm run history -- scan --place https://github.com/tmathura/copilot-plugin-cc/issues/<n> --public true "<scratchpad>/issue-<n>-title.txt" "<scratchpad>/issue-<n>-body.md"`,
   with `--acknowledged` when the list exists ("Each read of GitHub text" in `EXPORT.md`). A
   secret takes "A public secret" before the create or edit.
2. Write the body to `<scratchpad>/pr-body-<n>.md` in the "PR body" shape from REFERENCE.md, by the
   rules there. An export PR uses the shape of "The export PR body" in `EXPORT.md`.
3. Write the title to `<scratchpad>/pr-title-<n>.txt`. Run both checks of "Sensitive text" in
   `EXPORT.md` on the title and body files, with `scan --merge-message`. For an edit, check the
   live title and body too. A find or a skip word is handled as "Sensitive text" says before the
   create or edit.

## Create or update

Look for the PRs of the branch:

```bash
gh pr list --head "<branch>" --base main --state all --limit 1000 --json number,url,state,isDraft,headRefOid,headRepository,headRepositoryOwner
```

Count only a PR with this repo as the head repo (`headRepositoryOwner.login` is `tmathura` and
`headRepository.name` is `copilot-plugin-cc`). A PR into another base is no part of the list, and is never
edited. If the command fails twice, stop and report: never create a PR then. Take the first case that fits:

1. **An open PR:** edit it ("PR already open", below). GitHub allows only one for this branch and `main`.
2. **An export branch with no open PR:** only the first call, in `EXPORT.md` step 8 of the first pass, creates
   the PR. At every later call, take "The PR state on a later pass" in `EXPORT.md`. Ask nothing.
3. **No PR:** create it ("No PR yet", below).
4. **Only closed or merged PRs:** do not edit them. Take the newest one (the highest number), name the
   others in the report, and ask:
   - closed and not merged: **Create a new PR (Recommended)** / **Reopen it** / **Stop**. The output of
     `gh pr reopen <number>` holds the live title: send it to a file, and show it only after `scan` and a read
     ("Sensitive text" in `EXPORT.md`). When the reopen worked, edit the PR as an open one. When it failed, ask
     again without **Reopen it**;
   - merged: **Stop (Recommended)** / **Create a new PR**, because its change is on `main` already and GitHub
     cannot reopen it.

   For a new PR, read the body of each PR of the list (checked first, as "Each read of GitHub text" in
   `EXPORT.md` says), take over its rejected findings, and add its `Replaces` line ("PR body" in REFERENCE.md).
   The PR review loop starts at its step 1 for the new PR.

**No PR yet:**

```bash
gh pr create --base main --head "<branch>" \
  --title '[#<n>] <Imperative description of the whole change>' \
  --body-file "<scratchpad>/pr-body-<n>.md"
```

For an export PR, the title is exactly `[#<n>] Export the history of #<n>` ("Naming").

Add `--draft` only when `$ARGUMENTS` says `draft` or the user asked for it. Online reviewers do not review
drafts, so tell the user the review loop starts when the PR is marked ready.

**PR already open:** for a ticket PR, read its state ("PR body" in REFERENCE.md, the point on each edit). Run
`gh pr edit <number> --body-file "<scratchpad>/pr-body-<n>.md"`. Change the title only if the scope
changed.

## Output

End the reply with two lines, the PR URL and then the PR number:

```
https://github.com/tmathura/copilot-plugin-cc/pull/<number>
<number>
```
