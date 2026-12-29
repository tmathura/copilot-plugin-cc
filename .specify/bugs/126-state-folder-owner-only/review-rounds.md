# Review rounds

## Rounds from the squash commit

### * [#126] Address review round 1

```text
* [#126] Address review round 1

Codex: approve, no findings.

Copilot: restoring an unset variable stored the string "undefined":
fixed with a useEnv helper that deletes it.

code-review:
- CHANGELOG and README claimed an existing state folder is tightened:
  fixed, they name the workspace and jobs folders only.
- A ticket id in a test comment: removed.
- The docs left out that jobs stays open when its workspace folder is
  a link or cannot be checked: added.
- A duplicate test of the existing state folder's mode: removed.
- The docs named the folder state/<workspace>: now
  state/<repo folder name>-<hash>.

rejected: code-review: ensureStateDir runs two lstat calls on every call; cache the checked folders: two system calls next to the mkdirSync main already runs each time, and a cache would miss a folder that changes while the process runs

rejected: code-review: lstat then chmod can follow a link swapped in between, and a log link takes the job's output; use O_NOFOLLOW: the jobs folder is owner-only, so only the owner can plant a link there, and the race is an accepted limit in assessment.md
```

### * [#126] Address review round 2

```text
* [#126] Address review round 2

Codex: approve, no findings.

code-review:
- fix.md said an older version's log is tightened; job ids are new,
  so in practice it keeps its mode: fixed.
- The existing state/ check was listed as failing on the old code:
  moved to the guard list.
- The README repeated the folder list: it now links to Folders in
  docs/configuration.md, which also fixes the long line.
- The docs named the folder state/<repo folder name>-<hash>, but
  the name is cleaned and can come from a folder that is no repo:
  now state/<name>-<hash>, named after the workspace folder.
- The move from finally to t.after was not a listed deviation: added.
- The one-line useDataDir wrapper: inlined into setUp.

rejected: copilot: the 18 mode tests have never run, and other rename or lstat calls could hit the mocked paths: no other rename or lstat call reaches the mocked paths (workspace.mjs reads only .git entries), and the merge waits for CI on Ubuntu and macOS, which runs the tests
```

### * [#126] Address review round 3

```text
* [#126] Address review round 3

Codex: approve, no findings.

Copilot: the failure-path tests never checked that the mocked failure
was reached, so a mock that missed its path would pass: failFor now
counts its hits, and each of those tests asserts one. They now fail on
the old code, which fix.md records as a deviation.

code-review:
- The round 2 change of the folder name in the docs had no deviation
  entry: added.
- The README claimed all state and job files are owner-only: it now
  says state folders and new job files, and links the limits.
- The existing state/ check was listed as passing on the old code,
  but its test fails there: fix.md now says so.
```

### * [#126] Address review round 4

```text
* [#126] Address review round 4

Codex: approve, no findings.

Copilot: approve, no findings.

code-review: the failFor comment said it returns the number of failed
calls, but it returns a function that gives it: fixed.
```

### * [#126] Record the CI run of the mode tests

```text
* [#126] Record the CI run of the mode tests

PR review round 1: Copilot and CodeRabbit found nothing. CI run
40563294064 ran the 18 mode tests on Ubuntu and macOS, and all passed,
so test.md records the run and sets the result to verified, as Copilot
asked in code review round 5.

Codex and Copilot (working tree): approve, no findings.

code-review: review.html still showed the old result: refreshed in
the next commit.
```
