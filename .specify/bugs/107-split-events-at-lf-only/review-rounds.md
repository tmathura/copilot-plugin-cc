# Review rounds

## Rounds from the squash commit

### * [#107] Address review round 1

```text
* [#107] Address review round 1

Codex: approve. Copilot: approve. code-review: 6 findings, 5 fixed,
1 rejected.

Fixed:
- code-review: each chunk was added to one growing string that was
  searched again, so a large event cost time that grows with the
  square of its size. The pieces of a line are now kept in a list,
  only the new chunk is searched for LF, and the pieces are joined
  once per line.
- code-review: after a protocol error the reader no longer keeps
  buffering output.
- code-review: the stdout end flush now passes the rest through
  handleChunk, so the CR rule lives in one place.
- code-review: the chunk-split test depended on pipe timing; it now
  gives the exact chunks to handleChunk, also an event cut inside its
  separator.
- code-review: the late-output test could pass without checking
  anything; a stop that fails closes the pipes, so it now gives the
  late chunk to handleChunk directly. A test for output after a
  protocol error is added.

fix.md has dated entries under "Deviations from Assessment"; test.md
is updated after the checks ran again.

rejected: code-review: a partial line flushed at stdout end after a forced stop following the result is reported as a parse failure: the readline reader on main flushed it the same way, so this is main's behaviour and outside this ticket
```

### * [#107] Address review round 2

```text
* [#107] Address review round 2

Codex: approve. Copilot: approve. code-review: 6 findings, all fixed.

Fixed:
- code-review: after a protocol error, handleChunk kept joining the
  rest of the chunk and kept a partial line; it now stops in the
  middle of the chunk and keeps nothing.
- code-review: the protocol-error test could not detect a missing
  guard; it now puts the error and a partial line in one chunk.
- code-review: the late-output test was covered by the protocol-error
  guard; it now uses the case that only the exited guard covers (a
  Copilot that stays alive after its result and cannot be stopped).
  With that guard taken out, the test fails.
- code-review: the comment above handleChunk now names the
  protocol-error return.
- code-review: the fix.md row for prompt-mode.mjs was out of date.
- code-review: no test split a separator inside its UTF-8 bytes
  across pipe chunks; one is added.

fix.md has a dated round 2 entry; test.md is updated after the checks
ran again.
```

### * [#107] Address review round 3

```text
* [#107] Address review round 3

Codex: approve. Copilot: approve. code-review: 6 findings, all fixed.

Fixed:
- code-review: fix.md said only the separator and lone-CR tests fail
  on the old reader; it now says that the later tests that call
  handleChunk cannot run there, and the byte-split test fails there.
- code-review: the code excerpt in fix.md did not match handleChunk.
- code-review: the protocol-error check sat in three places in
  handleChunk; it is now one return right after handleLine.
- code-review: fix.md called the result-grace case the only one that
  only the exited guard covers; a stop that fails before a protocol
  error is another.
- code-review: the late-output test stopped its stand-in Copilot only
  at its end; it now stops it in t.after.
- code-review: the fix.md row for the test file missed two tests.

fix.md has a dated round 3 entry; test.md is updated after the checks
ran again.
```

### * [#107] Address review round 4

```text
* [#107] Address review round 4

Codex: approve. Copilot: approve. code-review: 2 findings, both fixed.

Fixed:
- code-review: the chunk-join test and the protocol-error test start a
  stand-in Copilot that never exits and did not stop it when the test
  failed, so npm test could hang (seen in a run against main's
  reader). Every such test now stops its stand-in in t.after, also the
  timeout test.

fix.md has a dated round 4 entry; test.md is updated after the checks
ran again.
```

### * [#107] Address review round 5

```text
* [#107] Address review round 5

Codex: approve. Copilot: approve. code-review: 4 findings, 2 fixed,
2 rejected.

Fixed:
- code-review: fix.md said every test with a never-ending stand-in
  stops it in t.after; that holds only for the tests this ticket
  added, and fix.md now says so.
- code-review: the t.after hooks stopped the stand-in's pid also when
  it had already exited, and Windows can give that pid to another
  program. The hooks now stop it only while it still runs. The unused
  firstDelayMs option of the test writer is gone.

rejected: code-review: the older test "close kills a running process tree" has no t.after cleanup: it is a test from main that this ticket does not change, so its cleanup is main's behaviour

rejected: code-review: the older tests "a run whose process cannot be stopped still ends" and the POSIX SIGTERM group test stop their stand-in only at their end: tests from main that this ticket does not change, so their cleanup is main's behaviour
```
