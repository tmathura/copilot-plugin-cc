# 0008. Reject rare edge cases in one PR only

- Status: superseded by [0010](0010-keep-the-workflow-rules-few.md)
- Date: 2026-12-21
- Source: the owner, session transcript of 2026-12-21. Written on 2026-12-31, in the work on #163.

## Context

The owner allowed Claude to reject rare edge cases in [PR #212](../history/github/2026/12/pull-212.md), which names
each rejected finding. Claude then saved this as a note for later sessions, and offered to make it a workflow rule.

## Options considered

- **A standing rule for all tickets.** Rejected by the owner, who had not asked for it.
- **A rule for PR #212 only.** Chosen.

## Decision

The rule held for PR #212 only.

## Consequences

- Claude removed the saved note. "It is a rare case" is not by itself a reason to reject a finding in another PR.
