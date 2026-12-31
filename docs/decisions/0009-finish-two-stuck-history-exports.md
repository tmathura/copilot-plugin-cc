# 0009. Finish the two stuck history exports of 2026-12-23

- Status: accepted
- Date: 2026-12-23
- Source: the owner, session transcripts of 2026-12-23. Written on 2026-12-31, in the work on #163.

## Context

The history exports of #188 and #258 were stuck for reasons that were not in their files. The commits of their PRs,
#237 (`68f30d8`) and #260 (`2f9008e`), give the reasons and how each one ended.

## Options considered

- **Drop the export and leave its files to the next one.** The workflow allows it, but the record on `main` stays
  behind until then. Not taken.
- **Go on until the export is merged.** Chosen.

## Decision

The owner wanted both exports finished, and #258 tried again unless it failed for a reason that needs a fix. #237 was
merged without the macOS check, which the owner allowed for that merge only.

## Consequences

- This held for these two exports. It allows no later merge without a required check, and the rule for a failed
  export did not change.
