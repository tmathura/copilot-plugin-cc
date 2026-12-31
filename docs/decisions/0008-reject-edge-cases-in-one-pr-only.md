# 0008. Reject rare edge cases in one PR only

- Status: accepted
- Date: 2026-12-21
- Source: the owner, session transcript of 2026-12-21, written down in
  [issue #163](../history/github/2026/11/issue-163.md) on 2026-12-31

## Context

The review loop of [PR #212](../history/github/2026/12/pull-212.md) had run for more than 100 rounds, because
the reviewers found new rare cases in almost every one. The owner allowed Claude to simplify, and to reject rare edge
cases, so that the PR could be merged. Claude then saved this as a rule for later sessions, and offered to add it to
the workflow rules for every ticket.

## Options considered

- **A standing rule for all tickets.** Rejected by the owner: it was meant for that PR, and the owner had
  not asked for more.
- **A rule for PR #212 only.** Chosen.

## Decision

The rule held for PR #212 only. Its PR body names each finding that it rejected. Claude removed the saved note.

## Consequences

- "Rare case" is a class that a review record can give to a rejected finding. It is no reason to reject by itself:
  each finding is still checked ("Checking review findings" in `.claude/skills/workflow-common/REFERENCE.md`).
- Long loops got their own answer: a loop can end when no finding changes a requirement or a contract
  ([#183](../history/github/2026/12/issue-183.md)).
