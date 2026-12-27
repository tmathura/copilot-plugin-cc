# reviewer: CodeRabbit

An online reviewer ("Reviewers" in `REFERENCE.md`). The shared rules are in `PR-REVIEW-LOOP.md`.
Its login is `coderabbitai`.

## Request a review

Pushes start it, until it pauses itself ("Reviews paused" in its summary comment). If it is paused, post
`@coderabbitai review` as a PR comment first. If it is not paused, a new head needs no command.

## Wait and retry

The shared poll of `PR-REVIEW-LOOP.md` step 2 waits for it.

- **Limited** means: CodeRabbit has used up its free reviews, so it has not reviewed the head. Exit 5 of the
  poll says so. Where a rule below says to check for the limit, first run one try of the poll, in the
  background too, because it waits through an outage of `gh`. Exit 0: CodeRabbit has reviewed the head, and
  a limit that still shows there is old. Exit 1: read the check runs, the commit status and the summary
  comment of the head:

  ```bash
  node .claude/skills/workflow-common/poll-reviews.mjs <head sha> <pr number> 1 --no-copilot
  gh api "repos/tmathura/copilot-plugin-cc/commits/<head sha>/check-runs?check_name=CodeRabbit" --jq '.check_runs[] | [.app.slug, .status, .conclusion, .output.title] | join(" ")'
  gh api repos/tmathura/copilot-plugin-cc/commits/<head sha>/statuses --jq '[.[] | select(.creator.login == "coderabbitai[bot]") | .description][0]'
  ```

  It is limited when a completed, neutral run of `coderabbitai` has the title "Review rate limited", or
  when the newest status says it. It is not limited while a run is not completed, or while the comment
  says "Currently processing": a new review is then at work, and the limit is old.
- **Limited, and Copilot can review the head** (exit 5, or the check for the limit after an exit 1 with
  `coderabbit` pending): poll again with `--no-coderabbit`, and keep that option in each later poll of this
  head. Do not ask CodeRabbit for this head, and do not count a timeout for it. When the poll ends with
  exit 0, Copilot has reviewed the head, and CodeRabbit is not available for it. Write its not-run record
  (below) right away, as that step 2 says. A new head starts with CodeRabbit again.
- **Limited, and Copilot is not available for the head** (it dropped its request twice, or the owner said
  so after timeouts). Then no online reviewer has read the head, and the limit is no reason to skip
  CodeRabbit. Check for the limit before the poll with `--no-copilot`, and again when that poll ends with
  exit 1 (it never gives exit 5, because the old limited run can still be on the head). For the first
  limit of this head, wait the time that the summary comment gives (a background `exec sleep`, as
  "Background calls" in `REVIEW-LOOP.md` says; a foreground one is blocked). Then post
  `@coderabbitai review`, and poll with `--no-copilot`, with no check for the limit before this poll: the
  old one shows until the new review starts. The wait, and the poll that found this limit, do not count
  toward the poll timeouts. A second limit, when this poll ends with exit 1, counts as a timeout.
- A push while it works cancels its review ("Pull request base or head changed").
- Exit 1 with `coderabbit` pending: check for the limit first. When it is not limited, the shared timeout
  rule at the end of the steps holds, and `@coderabbitai review` triggers it again, paused or not.

## Not-run and skip records

In the PR body's **Review rounds**: `CodeRabbit: not available for <short sha> (review limit reached)`
for that limit, or that CodeRabbit is not available, with the reason, when the owner chose that after
timeouts. An export PR names the limit too, and does not fail for it. A status, or a run's title or
summary, that says "paused", "rate limit" or "limit reached" is not a review of the head.

## Read its review

Findings live in threads, in the "outside diff range" comments in the review body, and in the summary
comment.

## Nothing left

A clean CodeRabbit review can be only a success status, or a successful `CodeRabbit` check run whose
summary starts "Result: Success - Review completed" or "Result: Success - Prior review carried forward"
(it found nothing new on this head), with no review object. No thread of it is open.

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
