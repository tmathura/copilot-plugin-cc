# Review rounds

## Rounds from the squash commit

### * [#117] Address review round 1

```text
* [#117] Address review round 1

Codex: approve. Copilot: approve. code-review: 10 findings, 4 fixed,
6 rejected.

Fixed:
- code-review: a timeout with a dead holder and a free chain said
  "Process N holds the lock"; it now says the process has ended and
  another process is freeing its lock. Test added.
- code-review: describeLockBlocker named a level that a live reclaimer
  released during its walk; a level that is gone now ends the walk.
- code-review: nextReclaimLevel ran the liveness check before the cheap
  UUID and loop checks; the order is now cheap checks first.
- code-review: a comment repeated what nextReclaimLevel returns; it now
  says only why the token must be a UUID.

rejected: code-review: a kept dead level whose pid the OS reuses for a long-lived process blocks the chain: the same pid-only limit as every lock owner check on main; #114 (pid identity) now notes the lock owners

rejected: code-review: a 1.0.19 process or the timeout advice makes a user delete a dead level during a reclaim: the advice says "if no Copilot companion is running", and an older version's message is outside this ticket

rejected: code-review: dead levels are never cleaned, so the chain grows without bound: each level needs a process killed in the moment it holds that level, so growth stays negligible

rejected: code-review: a non-UUID token or a loop now waits until the timeout instead of failing at once: it is treated as unreadable, which is how main handles an unreadable reclaim file

rejected: code-review: the chain walk is in reclaimDeadLock and describeLockBlocker: both use nextReclaimLevel; their stop rules differ on purpose (a failed link versus a read)

rejected: code-review: the link-error test mocks fs.linkSync instead of an options argument: it follows the existing link-order test in tests/state.test.mjs
```

### * [#117] Address review round 2

```text
* [#117] Address review round 2

Codex: approve. Copilot: approve. code-review: 6 findings, 5 fixed,
1 rejected.

Fixed:
- code-review: a level held by a live reclaimer still got the advice
  to delete it; the timeout now names the process that frees the lock.
- code-review: the free-chain message claimed another process was at
  work; it now says only that the holder has ended.
- code-review: no test covered a level released while the message reads
  it; one is added.
- code-review: the comment about a damaged file sat above the whole
  walk; it now sits at the return it explains.
- code-review: the CHANGELOG entry did not name the new timeout
  messages; it does now.

rejected: code-review: a Windows file that is being deleted reads as unreadable, so the timeout can give the delete advice during a handover: the advice keeps its "if no Copilot companion is running" guard, and the case changes only the text of one timeout message
```

### * [#117] Address review round 3

```text
* [#117] Address review round 3

Codex: approve. Copilot: approve. code-review: 4 findings, all fixed.

Fixed:
- code-review: a level released and taken again by a live reclaimer
  between the read and the second check still got the delete advice;
  describeLockBlocker now reads the level twice, so it names the new
  owner. Test added.
- code-review: no test walked past a dead level to a free next level at
  the timeout; one is added.
- code-review: the fix.md Changes row said the timeout names the level
  that blocks; it now says it names the live process that frees the
  lock, or the unreadable level.
- code-review: describeLockBlocker checked liveness twice per level;
  once now.

fix.md has a dated round 3 entry; test.md is updated after the checks
ran again.
```

### * [#117] Address review round 4

```text
* [#117] Address review round 4

Codex: approve. Copilot: approve. code-review: 4 findings, all fixed.

Fixed:
- code-review: reading a level twice did not close the handover gap
  between the last read and the exists check; readReclaimLevel now
  checks that a level exists, then reads it, up to three times, so a
  level that a live reclaimer hands over is seen as gone or with its
  new owner, and only one that stays unreadable gets the delete advice.
- code-review: the handover test played a state that cannot happen; it
  now plays the real one (release during the read, new link before the
  next check), which the round 3 code fails.
- code-review: fix.md claimed round 3 closed the gap; a dated round 4
  entry says what round 3 missed and what changed.
- code-review: the test relied on only the timeout message checking
  that a level exists; it now asserts that order.
```

### * [#117] Address review round 5

```text
* [#117] Address review round 5

Codex: approve. Copilot: approve. code-review: 2 findings, both
rejected.

rejected: code-review: describeLockBlocker reads the main lock once, so a read during its handover gives the "no readable owner" advice: that first line of describeLockBlocker is unchanged from main, and it changes only the text of a timeout message

rejected: code-review: readReclaimLevel should use one read that treats ENOENT as gone instead of an exists check and three tries: on Windows a file that is being deleted fails with EPERM, not ENOENT, so a single read would give the delete advice during a normal handover; the exists-then-read tries pass that moment
```
