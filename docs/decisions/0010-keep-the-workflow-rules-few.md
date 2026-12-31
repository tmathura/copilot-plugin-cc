# 0010. Keep the workflow rules few

- Status: accepted
- Date: 2026-12-31
- Source: the owner, session of 2026-12-31, in the work on #499

## Context

The workflow rules grew from about 24,000 words to 62,000 in eleven days. Each review round found another case that
could happen, and each case became a rule. A cleanup (#199) was undone within eight days.

## Options considered

- **A limit on the number of words, with a test.** Rejected: it is one more rule.
- **Another cleanup of single rules.** Rejected: the last one did not hold.
- **A short text that says how we build, and handle a problem when it comes.** Chosen.

## Decision

The rules say how we want the plugin to be built. A case that has not happened gets no rule. A review finding on rule
or doc text that only asks "what if" is rejected. This replaces [0008](0008-reject-edge-cases-in-one-pr-only.md). For
plugin code, a rare case still counts when it loses data, breaks security or gives a user a wrong result.

The history is still exported in its own PR, but once for each run and not for each ticket. This replaces
[0007](0007-export-in-its-own-pr-as-the-last-step.md).

## Consequences

- A session meets cases that no text covers. It finds the cause and handles it, or asks the owner.
- The scripts that kept review records are gone. The PR body is the record of the reviews.
