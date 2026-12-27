# Review rounds

## Rounds from the squash commit

### * [#44] Address Codex and Copilot review round 1

```text
* [#44] Address Codex and Copilot review round 1

- Codex: approve.
- Copilot (medium): a surviving child can be the job's own stored
  Copilot pid, which a new cancel does reach. Confirmed; stored pids
  are left out of the "cannot reach" list and keep the retry line.
  Test added.
```

### * [#44] Address PR review round 1

```text
* [#44] Address PR review round 1

- Copilot: the stored pids came from the snapshot before the stops, so
  a Copilot pid whose own stop worked still counted as reachable by a
  retry. Confirmed; only a stored pid whose own stop failed earns the
  retry line. Tests for both cases.
```

### * [#44] Address PR review round 2

```text
* [#44] Address PR review round 2

- Copilot: a stored pid whose own stop failed with orphans (it had
  exited) still counted as reachable by a retry. Confirmed; the retry
  line now appears only when some stop failed with its root still
  alive. Tests for a gone and a live Copilot pid.
```

### * [#44] Address PR review round 3

```text
* [#44] Address PR review round 3

- Copilot: several unreachable pids got singular wording. Confirmed;
  the message now has a plural form. Test added.
- Copilot: README and CHANGELOG should say the case applies to a child
  the job does not track. Confirmed and fixed.
- Copilot: update the port spec folder. Rejected: the spec folder is
  history since the port merged (constitution, #26).
```

### * [#44] Address PR review round 4

```text
* [#44] Address PR review round 4

- Copilot: a stored pid whose own stop shows it has exited stayed in
  the record, so the job looked pending and blocked a resume.
  Confirmed; that pid is now cleared. A failure to clear is ignored,
  and a later cancel clears it. Tests check which pids are cleared.
- CodeRabbit (merge-risk note): a reused pid could make the user end
  an unrelated process. Confirmed as wording; the message now says to
  end it only if Task Manager still shows a Copilot or gh process.
```

### * [#44] Address PR review round 5

```text
* [#44] Address PR review round 5

- Copilot: SessionEnd kept every pid whose stop failed, also one whose
  stop showed it had exited, so a later cancel could signal a reused
  pid. Confirmed (the issue asks that an exited pid is not signalled
  again); such a stop now counts as done. Test added.
```

### * [#44] Address PR review round 6

```text
* [#44] Address PR review round 6

- Copilot: a stop whose only survivor was the job's own other pid
  still failed the cancel, even when that pid's own stop worked.
  Confirmed; such a failure is covered by that pid's own result and is
  dropped, so the cancel succeeds. Test updated.
```

### * [#44] Address PR review round 7

```text
* [#44] Address PR review round 7

- Copilot: a failure to clear an exited pid was swallowed, so a cancel
  could report success while the pid stayed. Confirmed; the failure is
  now kept. Codex and Copilot then found that it dropped the orphan
  names, so the combined error keeps them and also asks for a retry.
  Test added with a state write that fails.
```

### * [#44] Address PR review round 8

```text
* [#44] Address PR review round 8

- Copilot: the README said every failed stop keeps the job's process
  ids, and the SessionEnd comment said every job whose processes were
  not all stopped keeps its record. Confirmed; both now speak of the
  job's own pids that may still be alive.
```

### * [#44] Address PR review round 9

```text
* [#44] Address PR review round 9

- Copilot: SessionEnd removed a job whose stop left an untracked child
  of an exited pid, so nothing named the child. Confirmed; the job now
  stays with the exited pid cleared and a note that names the child,
  shown by /copilot:result. Test updated.
- Copilot: an undefined rejection printed "()". Confirmed; it now says
  "no error detail". Test added.
```

### * [#44] Address PR review round 10

```text
* [#44] Address PR review round 10

- Copilot: the SessionEnd note used singular wording for several
  children. Confirmed; plural form added, with a test.
- Copilot: a retry after a failed clear could signal a reused pid.
  Rejected: it needs a state write that fails now, works later, and a
  pid reused in between; before this PR every orphan-only failure kept
  the exited pid for a retry, so the exposure only shrinks.
```
