---
name: workflow-pr
description: Push a copilot-plugin-cc ticket branch and open its PR against main with the Problem / Change / Testing body, or, if the PR is already open, push and rewrite its body to the current state.
argument-hint: "[draft]"
---

# workflow: pr

First read the repo's `.claude/skills/workflow-common/REFERENCE.md`, as its "Reading these files" says: once, and again after each summary of the conversation or change of checkout. Follow its "Commit and push rules". Read `.claude/skills/workflow-common/EXPORT.md` too, by the same rule.

## Checks

Stop and report if one of these fails:

1. `git remote get-url origin` is the remote in REFERENCE.md.
2. `git branch --show-current` is not `main` and matches `<type>/<n>-<slug>`, or the export branch
   `export/<n>-history` (`EXPORT.md`). Take `<n>` from it.
3. `gh auth status` shows a login, and `gh api repos/tmathura/copilot-plugin-cc --jq .permissions.push`
   prints `true`.
4. `git status --porcelain` is empty. If not, run `workflow-commit` first.
5. After `git fetch origin`, `git log origin/main..HEAD` shows at least one commit.

## Push

Run `git push -u origin HEAD`. If the push is rejected, stop and report. Do not rebase or force.
A push that GitHub's push protection refuses stops the run ("Commit and push rules"). An export
branch is never pushed here: each of its pushes is `EXPORT.md` step 7 (or step 11), with its
checks of the PR state, so skip this section for it.

## Body

1. Read `git log origin/main..HEAD` (subjects and bodies), `git diff origin/main...HEAD --stat`, the
   diff, and the issue. Write its title and its body to two files first, as the export reads
   them as two fields (`gh issue view <n> --json title --jq .title > "<scratchpad>/issue-<n>-title.txt"`,
   and `--json body --jq .body` to `issue-<n>-body.md`), and check both before you read them:
   `npm run history -- scan --place https://github.com/tmathura/copilot-plugin-cc/issues/<n> --public true "<scratchpad>/issue-<n>-title.txt" "<scratchpad>/issue-<n>-body.md"`,
   with `--acknowledged` when the list exists ("Each read of GitHub text" in `EXPORT.md`). A
   secret takes "A public secret" before the create or edit.
2. Write the body to `<scratchpad>/pr-body-<n>.md` in the "PR body" shape from REFERENCE.md:
   the issue's `## Plan comparison` with the options dropped after planning, every rejected
   finding of both loops from its three sources, `## Testing` with "Not checked:", and
   `## State`. An export PR uses the shape of "The export PR body" in `EXPORT.md`.
3. Write the title to `<scratchpad>/pr-title-<n>.txt`. Run both checks of "Sensitive text" in
   `EXPORT.md` on the title and body files, with `scan --merge-message`. For an edit, check the
   live title and body too. A find or a skip word is handled as "Sensitive text" says before the
   create or edit.

## Create or update

Look for a PR: `gh pr view --json number,state,url,isDraft`. For an export branch, look with
`gh pr list --head export/<n>-history --base main --state open --json number,url,headRefOid,headRepository,headRepositoryOwner`
(and this repo as the head repo: `headRepositoryOwner.login` is `tmathura` and
`headRepository.name` is `copilot-plugin-cc`, as a fork can use the same branch name), because `gh pr view` can return the closed PR of a failed
attempt; with no open PR, create a new one. An export PR is created only by the first call, in
`EXPORT.md` step 8 of the first pass; every later call (also from the PR review loop) edits
that PR, and no open PR is then the case of "The PR state on a later pass" in its step 7.

**No PR yet:**

```bash
gh pr create --base main --head "<branch>" \
  --title '[#<n>] <Imperative description of the whole change>' \
  --body-file "<scratchpad>/pr-body-<n>.md"
```

For an export PR, the title is exactly `[#<n>] Export the history of #<n>` ("Naming"): the export
command knows an export PR by it.

Add `--draft` only when `$ARGUMENTS` says `draft` or the user asked for it. Online reviewers do not review
drafts, so tell the user the review loop starts when the PR is marked ready.

**PR already open:** `gh pr edit <number> --body-file "<scratchpad>/pr-body-<n>.md"`. Change the title
only if the scope changed.

## Output

End the reply with two lines, the PR URL and then the PR number:

```
https://github.com/tmathura/copilot-plugin-cc/pull/<number>
<number>
```
