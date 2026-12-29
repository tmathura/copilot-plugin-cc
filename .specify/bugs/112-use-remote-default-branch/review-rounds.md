# Review rounds

## Rounds from the squash commit

### * [#112] Address review round 1

```text
* [#112] Address review round 1

Codex: approve. Copilot: 1 finding, rejected. code-review: 5 findings,
3 fixed, 2 rejected. Docs check: no deviations found.

Fixed:
- code-review: the README and the CHANGELOG said CI checkouts are
  fixed; actions/checkout sets no origin/HEAD, so they take the
  candidate loop as before. Both now name only a clone such as
  git clone -b <other branch>; fix.md records the wrong claim in the
  assessment as a dated deviation.
- code-review: the CHANGELOG said a single-branch clone is fixed; a
  plain one has no origin/main and still fails. Removed.
- code-review: fix.md said three helpers; the tests add four.

rejected: Copilot: a dangling origin/HEAD should fall through to the candidate loop instead of failing at merge-base: main's behaviour, and the issue asks for exactly this rule in the origin/HEAD branch; a real but rare gap that can get its own ticket

rejected: code-review: put the origin/HEAD name first in the candidate loop, so a dangling origin/HEAD falls through: it changes main's behaviour for a dangling origin/HEAD, which the issue does not ask for (same point as the Copilot finding)

rejected: code-review: origin/<name> can resolve to a local branch named origin/<name>: main's candidate loop returns the same short form; such a branch is rare and git warns about it, and full ref names would change the review label
```

### * [#112] Address review round 2

```text
* [#112] Address review round 2

Codex: approve. Copilot: approve. code-review: 6 findings, 5 fixed,
1 rejected. Docs check: no deviations found.

Fixed:
- code-review: the round 1 deviation said the fix does not change CI
  checkouts; with git 2.48 or later a plain git fetch creates
  origin/HEAD, so it does. fix.md has a dated round 2 entry.
- code-review: the CHANGELOG and the README named a condition that is
  too broad; both now say an origin/HEAD whose branch has no local
  copy (the README bullet is wrapped again).
- code-review: no test covered the candidate loop's origin/<candidate>
  return, which a checkout with no origin/HEAD takes; added.

rejected: code-review: assessment.md still says single-branch clones and CI checkouts have this shape, so it disagrees with fix.md: assessment.md is not edited after the first fix (bug triage rule); the dated fix.md deviation corrects it
```

### * [#112] Address review round 3

```text
* [#112] Address review round 3

Codex: approve. Copilot: approve. code-review: 2 findings, both fixed.
Docs check: no deviations found.

Fixed:
- code-review: the before-fix record in fix.md and test.md named five
  tests; the check ran again with all six, and the record now says
  that the local-case and no-origin/HEAD tests pass on main.
- code-review: the candidate-loop test did not check the label; it
  does now.
```
