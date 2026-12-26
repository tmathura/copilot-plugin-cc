# Review rounds

## Rounds from the squash commit

### * [#84] Address review round 1

```text
* [#84] Address review round 1

Codex: approve. Copilot: approve.
- Copilot, code-review: the gate's header comment was not wrapped:
  fixed.
- code-review and the docs check: docs/operations.md did not show the
  gate's failed -> cancelled change: fixed, the diagram and the gate
  bullet.
- code-review: the CHANGELOG said "always", but a job that completed at
  the limit keeps completed: fixed.
- code-review: the new gate test waited 30 s with an 8 s limit: fixed,
  the wait is bounded by the limit, as in the other tests.
- code-review: the "ended by itself" branch skips a failed job that
  keeps its copilotPid: rejected for this ticket, the branch is
  unchanged from main; it gets its own ticket.
- code-review: cancel first, then stop the companion: rejected, the
  issue asks to keep the stop-then-cancel order.
- code-review: a real error is replaced by the gate's reason:
  rejected, accepted in the assessment's Risks.
- code-review: the test fakes only state.json: rejected, it checks the
  record /copilot:status shows, and updateJobRecord writes both files
  from one record.
- code-review: the status check is in two places: rejected, letting
  cancelJob decide would make the "ended by itself" branch report
  "nothing to cancel" errors.
```

### * [#84] Address review round 2

```text
* [#84] Address review round 2

Codex: approve.
- code-review: the gate's header comment and the docs/operations.md gate
  bullet each kept one line over 100 characters: fixed.
- Copilot, code-review: the override can replace a real failure that
  came just before the limit: rejected, same as the plan review and
  round 1; the assessment accepts it in Risks.
- code-review: the running -> cancelled edge does not name a signal:
  rejected, that text is unchanged from main.
- code-review: review-round notes do not belong under Deviations:
  rejected, REFERENCE.md "Bug triage" asks for a dated entry there.
- code-review: the test's wait equals the run limit: rejected, it
  matches the other tests in the file, as round 1 asked.
```

### * [#84] Address review round 3

```text
* [#84] Address review round 3

Codex: approve. Copilot: approve.
- code-review: fix.md said the comment is wrapped at 100 characters,
  which is not exact: fixed, it says "to the width of the lines around
  them".
- code-review: header lines 7 and 8 are 102 and 103 characters:
  rejected, no width rule is written down, and lines 3 and 4 of the
  same block are 103 and 101 on main.
- code-review: no test run after round 2: rejected, the full suite ran
  after the round 2 edits (287 tests, 0 fail).
```

### * [#84] Address review round 4

```text
* [#84] Address review round 4

Codex: approve.
- code-review: fix.md Follow-ups said "None." though round 1 left a gap
  for its own ticket: fixed, the gap is listed.
- code-review: the fix.md Changes table left out docs/operations.md:
  fixed.
- Copilot: no test for a failed companion stop with a failed job:
  rejected, same as the plan review round 2; a failed stop is tested at
  runtime-gate-stop.test.mjs:102, and the override changes only the
  status check.
```

### * [#84] Address review round 5

```text
* [#84] Address review round 5

Codex: approve. Copilot: approve.
- code-review: "This branch is unchanged from main" in the fix.md
  follow-up reads as the git branch: fixed, it names the code path.
- code-review: the follow-up has no issue number: rejected, the ticket
  is made after the merge.
- code-review: rounds 3 and 4 have no dated entry and no re-test:
  rejected, those rounds changed only notes, not the fix.
- code-review: a cancelled job with pids is also skipped: rejected for
  fix.md; it goes into the follow-up ticket.
```
