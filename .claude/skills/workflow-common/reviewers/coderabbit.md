# reviewer: CodeRabbit

An online reviewer ("Reviewers" in `REFERENCE.md`). The shared rules are in `PR-REVIEW-LOOP.md`.
Its login is `coderabbitai`.

## Request a review

Pushes start it, until it pauses itself ("Reviews paused" in its summary comment). If it is paused, post
`@coderabbitai review` as a PR comment first. If it is not paused, a new head needs no command.

## Wait and retry

The shared poll of `PR-REVIEW-LOOP.md` step 2 waits for it.

- Exit 5: CodeRabbit has used up its free reviews, so it has not reviewed the head. Poll again with
  `--no-coderabbit`, and keep that option in each later poll of this head. Do not ask CodeRabbit for
  this head. When the poll ends with exit 0, Copilot has reviewed the head, and CodeRabbit is not
  available for it. Write its not-run record (below) right away (`workflow-pr`). A new head starts with
  CodeRabbit again.
- **Copilot is not available for the head either** (it dropped its request twice, or the owner said so
  after timeouts). Then no online reviewer has read the head, and the limit is no reason to skip
  CodeRabbit. Before the poll with `--no-copilot`, read the check run and the commit status:

  ```bash
  gh api "repos/tmathura/copilot-plugin-cc/commits/<head sha>/check-runs?check_name=CodeRabbit" --jq '.check_runs[] | [.status, .conclusion, .output.title] | join(" ")'
  gh api repos/tmathura/copilot-plugin-cc/commits/<head sha>/statuses --jq '.[] | select(.creator.login == "coderabbitai[bot]") | .description'
  ```

  When one of them says "Review rate limited", wait the time that its summary comment gives (a background
  `exec sleep`, as "Background calls" in `REVIEW-LOOP.md` says; a foreground one is blocked). Then post
  `@coderabbitai review`, and poll with `--no-copilot`. The wait does not count toward the poll
  timeouts. A poll with `--no-copilot` never gives exit 5, because the old limited run can still be on
  the head.
- A push while it works cancels its review ("Pull request base or head changed").
- Exit 1 with `coderabbit` pending: the shared timeout rule at the end of the steps. `@coderabbitai review`
  triggers it again, paused or not. After a poll with `--no-copilot`, first read the check run and the
  status again: a limit that was not waited for yet on this head gets the wait above, and that poll is
  not a timeout. A second limit, after the wait, is a timeout.

## Not-run and skip records

In the PR body's **Review rounds**: `CodeRabbit: not available for <short sha> (review limit reached)`
after exit 5, or that CodeRabbit is not available, with the reason, when the owner chose that after
timeouts. An export PR names the limit too, and does not fail for it. A status, or a run's title or
summary, that says "paused", "rate limit" or "limit reached" is not a review of the head.

## Read its review

Findings live in threads, in the "outside diff range" comments in the review body, and in the summary
comment.

## Nothing left

A clean CodeRabbit review can be only a success status, or a successful `CodeRabbit` check run whose
summary starts "Result: Success - Review completed", with no review object. No thread of it is open.

## Verdict in the record

It gives no fixed verdict words. The record says how its last review ended, for example "no
actionable comments", and each rejected finding with its reason.

## Closing-record name

`CodeRabbit`, in the `PR review:` line of the PR body.

## Outside this file

- `.claude/skills/workflow-common/poll-reviews.mjs`: its login, its done rule, the words of a
  paused or limited review, the limited check run (exit 5) and `--no-coderabbit`.
- `tests/poll-reviews.test.mjs`: the tests of these.
- `workflow-manual/pr-and-merge.md` Step 9: the check of a limited CodeRabbit shows as `skipping`.
- `tests/history.test.mjs`: its login in sample comments. They stay when the reviewer is removed.
- No CI job names it.
