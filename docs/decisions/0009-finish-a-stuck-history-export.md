# 0009. Finish a stuck history export when the owner asks

- Status: accepted
- Date: 2026-12-23
- Source: the owner, session transcripts of 2026-12-23, written down in
  [issue #163](../history/github/2026/11/issue-163.md) on 2026-12-31

## Context

On 2026-12-23 two history exports were stuck for a reason that was not in their files. For #188, GitHub had no
macOS machine for the CI job. For #258, one test failed once. The workflow rules let a run drop such an export,
because the next one makes the same files again.

## Options considered

- **Drop the export and leave its files to the next one.** It costs nothing, but the record on `main` stays
  behind until then. Not taken.
- **Go on until the export is merged.** Chosen.

## Decision

The owner wanted both exports finished: try again, and stop only for a failure that needs a fix. Both were merged that
day (UTC), in PR #237 and PR #260. The commits of these PRs say how.

## Consequences

- This held for these two exports. The rule for every run did not change: a failed export does not hold the ticket,
  and the next export makes its files ("A failed export" in `.claude/skills/workflow-common/EXPORT.md`).
- The owner can still ask for a failed export again (step 1 there).
