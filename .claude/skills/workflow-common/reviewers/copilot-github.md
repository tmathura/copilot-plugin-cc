# reviewer: Copilot (GitHub)

An online reviewer ("Reviewers" in `REFERENCE.md`). The shared rules are in `PR-REVIEW-LOOP.md`.
Its login is `copilot-pull-request-reviewer`.

## Request a review

Every push starts it, so a new head needs no command. It drops a request that arrives while it still
reviews an earlier push; the poll reports that as exit 4.

## Wait and retry

The shared poll of `PR-REVIEW-LOOP.md` step 2 waits for it. Its own exit code and flag:

- Exit 4: Copilot dropped its request (2 minutes after the poll started, or after the time of
  `--requested-at`, the PR timeline has no `copilot_work_started` event since the request). Trigger
  Copilot again (`gh pr edit <n> --add-reviewer "@copilot"`) and poll again, with no time (below). A
  second exit 4 for the same head with no exit 1 between them: Copilot is not available for this head.
  Write its not-run record (below) right away, as that step 2 says, then poll again with `--no-copilot` (no
  longer with `--no-coderabbit`) until the other online reviewers are done. Before that poll, do the check
  for a limited CodeRabbit in "Wait and retry" in `coderabbit.md`. A new head starts with Copilot again.
  Exit 4 is not a timeout, never asks, and is counted apart from the timeout re-trigger.
- `--no-copilot` waits for the other online reviewers only.
- Exit 1 with `copilot` pending: the shared timeout rule at the end of the steps. To trigger it
  again, first read GitHub's time, not the time of this computer:

  ```bash
  gh api -i rate_limit | node -e 'const d = /^date: (.+)$/im.exec(require("fs").readFileSync(0, "utf8")); if (!d) process.exit(1); console.log(new Date(d[1]).toISOString().replace(".000Z", "Z"))' \
    && gh pr edit <n> --add-reviewer "@copilot"
  ```

  Pass the time that it prints to each poll that waits for this request, as
  `--requested-at <time>`, also together with `--no-coderabbit`. Without it, the start of the first request
  hides that the second one was dropped. Leave it out of a poll with `--no-copilot`, which refuses it. The
  next trigger after a timeout gives a new time. Drop the time at a new push.

  After an exit 4, pass no time. Copilot also drops a request while it still reviews this head. Its start
  from before the trigger then counts, and the poll waits for that review.

## Not-run and skip records

In the PR body's **Review rounds**: `Copilot (GitHub): not available (request dropped twice)`, or that Copilot
is not available when the owner chose that after timeouts. An export PR names the dropped request too,
and does not fail for it; its timeouts follow `EXPORT.md` step 9.

## Read its review

Findings live in threads and in the review body. In the body, these are findings:

- each item in a list of previously missed issues;
- each item in a list of open issues;
- a sentence under "Needs a closer look" that names a defect;
- a request there to look at one part or to check it: do that. When it cannot be done here, reject only the
  request, with the reason "cannot be checked here", and name it under "Not checked:" in the PR body too.

A body finding that repeats an open thread is one finding with that thread. When that thread is resolved, it is a
new claim: check it.

These are not findings: a file that stands only in the table of what changed, or in the list of files that were not
reviewed; and a sentence under "Needs a closer look" that only asks for a look at the change as a
whole or for a check of it.

## Nothing left

It has a review on the head SHA, that review reports no new finding, and none of its threads is open.

## Verdict in the record

It gives no fixed verdict words. The record says how its last review ended, for example "no open
issues", and each rejected finding with its reason.

## Closing-record name

`Copilot (GitHub)`, in the `PR review:` line of the PR body.

## Outside this file

- `.claude/skills/workflow-common/poll-reviews.mjs`: its login, its done rule, the dropped request
  (exit 4), `--no-copilot` and `--requested-at`.
- `tests/poll-reviews.test.mjs`: the tests of these.
- The ruleset on `main`, "Protect main + Copilot review", on GitHub ("Repo" in `REFERENCE.md`).
- `docs/development.md` step 10 and `REFERENCE.md` "Repo" give the name of that ruleset.
- No CI job names it.
