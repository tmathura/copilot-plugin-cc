# Review rounds

## Rounds from the squash commit

### * [#78] Address review round 1

```text
* [#78] Address review round 1

Codex: approve. Copilot: approve.

Fixed (code-review):
- The comment above stripCodeFence described text around the fence,
  which fencedBlocks handles: the note moved to fencedBlocks.

rejected: code-review: a verdict next to a code-sample block still
fails: the issue requires an answer with more than one block to fail.

rejected: code-review: a single invalid block with text around it
shows the error about the text: the issue requires the current error
to stay.

rejected: code-review: an unfenced JSON verdict with text around it
still fails: outside the issue, which is about one fenced block.

rejected: code-review: two fence parsers (stripCodeFence and
fencedBlocks): keeping stripCodeFence keeps today's first error
exactly, as the issue asks.

rejected: code-review: the test copies the stripCodeFence regex: the
copy pins today's error on purpose.

rejected: code-review: README and docs/architecture.md both state the
rule: both described the fence before this ticket, and the plan review
asked to update both.
```

### * [#78] Address review round 2

```text
* [#78] Address review round 2

Codex: approve. Copilot: approve.

Fixed (code-review):
- The comment on fencedBlocks also described what the code does, and
  tied the helper to JSON: it now gives only the reason.
- fix.md's table still named the comment above stripCodeFence: it now
  names the comment on fencedBlocks.
- fix.md and test.md said "no code change": now "no behaviour change".
- test.md said all results were from the rerun: the pre-fix row is from
  the first run.
```

### * [#78] Address review round 3

```text
* [#78] Address review round 3

Codex: approve. Copilot: approve.

Fixed (code-review):
- Nothing said that fencedBlocks returns null for an open fence on
  purpose, so a later edit could drop it: the comment now gives that
  reason (and no longer describes the loop or names JSON).

rejected: code-review: the comment named "fenced JSON" and described
the loop: wording only, from round 3 on (its fix changes no fact, rule
or step); the new comment replaced it anyway.

rejected: code-review: a review-round note under "Deviations from
Assessment": REFERENCE.md "Bug triage" asks for a dated entry there
after each later fix.

rejected: code-review: the round 2 note gives no test count: wording
only, from round 3 on (its fix changes no fact, rule or step).

rejected: code-review: a 103-character line in test.md: wording only,
from round 3 on (its fix changes no fact, rule or step).
```

### * [#78] Address review round 4

````text
* [#78] Address review round 4

Codex: approve. Copilot: approve. Nothing fixed.

rejected: code-review: an opening fence with a space before the
language word ("``` json") is not found: the same form stripCodeFence
rejects today; the plan keeps the fence form as it is.

rejected: code-review: "~~~" fences and fences of four or more
backticks are not found: out of scope in the plan, as they are today.
````
