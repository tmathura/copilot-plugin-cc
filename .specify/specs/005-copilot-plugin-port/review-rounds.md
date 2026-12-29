# Review rounds

## Rounds from the squash commit

### * [#5] Address Codex review round 1

```text
* [#5] Address Codex review round 1

- Confirmed: with shell: false everywhere, npm.cmd on Windows cannot
  start, so setup would report npm as missing. One resolveLauncher
  helper in process.mjs now handles Windows .cmd shims for npm and
  copilot (research.md section 4). Ticket 3 and 4 tasks, the map, the
  plan and issues #7 and #8 follow it.
```

### * [#5] Address Copilot review round 1

```text
* [#5] Address Copilot review round 1

- Gate timeout: fixed. On the time limit the hook kills the
  companion's process tree, so no Copilot process is left; tested.
- File-backed login hidden by the plugin COPILOT_HOME: fixed. Setup
  and docs name COPILOT_GITHUB_TOKEN for systems without a credential
  store.
- Schema validator: fixed. It also handles properties at every level.
- FR-019: fixed. The schema applies to the adversarial review only.
- Resume hint: fixed. Read-only jobs show only the session id.
- T049: fixed. It asserts schema rejection, not a renderer message.

Codex on the fixes: approve.
```

### * [#5] Address Copilot review round 2

```text
* [#5] Address Copilot review round 2

- POSIX tree kill: fixed. Every process the plugin may stop starts as
  its own process group on macOS and Linux, and each companion stops
  its Copilot child on SIGTERM and SIGINT (research.md section 7).
  T030, T040, T061, T076 and the call-site map follow it.
- Spec wording: fixed. FR-009 names prompt mode with stdin. The quoted
  user input keeps its original text.
- Refuse --write without a confirmed sandbox: rejected. The owner chose
  shell plus --sandbox on a best-effort basis.

Codex on the fixes: approve.
```

### * [#5] Address Copilot review round 3

```text
* [#5] Address Copilot review round 3

- Gate prompt as an argument: fixed. The hook sends it to task --json
  on stdin; a test covers a 100 KB Claude message.
- Gate without git context: fixed. The hook puts the working-tree
  context (and the patch folder above the limit) into a REVIEW_INPUT
  block of the gate prompt. No shell is added.
- T061 statuses: fixed. cancelled only for cancel, failed for a
  forbidden tool, result.exitCode after a grace kill.
- Process-group wording: fixed in research.md section 7.

Codex on the fixes: approve.
```

### * [#5] Address Copilot review round 4

```text
* [#5] Address Copilot review round 4

- SIGTERM-resistant processes: fixed. terminateProcessTree sends
  SIGKILL to what is still alive after up to 5 seconds.
- Companion that leads no group: fixed. terminateProcessTree signals
  the process itself on ESRCH, and cancel also stops the job's
  copilotPid group.
- Gate patch folder: fixed. The hook passes it with the internal
  task --context-dir option, which becomes --add-dir, and removes it
  in a finally step.

Codex on the fixes: approve.
```

### * [#5] Address Copilot review round 5

```text
* [#5] Address Copilot review round 5

- Hook deadlines: fixed. The gate run limit is 840 s, so the Stop hook
  can clean up and answer inside its 900 s timeout. SessionEnd signals
  every job first, waits once (up to 2 s), then sends SIGKILL, inside
  its 5 s timeout. research.md section 7 holds the budgets.
- SessionEnd and copilotPid: fixed. It stops each job's pid and
  copilotPid, even when the companion is already dead.

Codex on the fixes: approve.
```

### * [#5] Address Copilot review round 6

```text
* [#5] Address Copilot review round 6

- Git helper programs: fixed. Every git call passes
  -c core.fsmonitor=false and every git diff passes --no-textconv
  (research.md section 4b); T024 and T031 test it.
- Version check: fixed. Setup checks --no-auto-update --version, the
  same flag every run uses (research.md section 5); T038 tests it.

Codex on the fixes: round 1 found that clean and process filters still
run. The claim is narrowed and the limit recorded; turning the filters
off was rejected, because a correct diff needs them and their commands
come from the user's own git config. Round 2: approve.
```

### * [#5] Address Copilot review round 7

```text
* [#5] Address Copilot review round 7

- Size-estimate git commands in the review command files: fixed. They
  get -c core.fsmonitor=false, and the diffs also --no-textconv, as
  research.md section 4b says; T050 and T056 cover it.

Codex on the fix: approve.
```

### * [#5] Address Copilot review round 8

```text
* [#5] Address Copilot review round 8

- Gate cleanup of a SIGTERM-resistant Copilot child: fixed. Every
  stopper (cancel, SessionEnd, the review gate) stops the companion and
  then the copilotPid of its job record itself (research.md section 7).
  The gate finds the record by the companion's pid; T073 tests a fake
  Copilot that ignores SIGTERM.

Codex on the fix: approve.
```

### * [#5] Address Copilot review round 9

```text
* [#5] Address Copilot review round 9

- git status refreshing .git/index: fixed. Every git call in git.mjs
  and the size-estimate commands in the review command files pass
  --no-optional-locks (research.md section 4b). T031 checks that the
  index checksum stays the same with stale cached file data.

Codex on the fix: approve.
```

### * [#5] Address Copilot review round 11

```text
* [#5] Address Copilot review round 11

- Shared state race: fixed in the plan. updateState holds
  state.json.lock (owner pid and token) for the whole read, change,
  save and prune, and writes through a temp file and a rename. A lock
  is reclaimed only when its owner is dead, under a second reclaim
  lock. research.md section 7 records the date, the reason and the
  rejected alternative (upstream's unlocked update). Call-site map,
  data model, plan and T025/T032 follow. /speckit-analyze: no issues.

Codex on the fix: round 1 found that age-based reclaim can break into
a live holder; round 2 found a read-then-delete race between
reclaimers; both fixed. Round 3: approve.
```

### * [#5] Address Copilot review round 12

```text
* [#5] Address Copilot review round 12

- Job cap dropping running jobs: fixed. pruneJobs keeps every queued
  or running job; the 50 cap applies to finished jobs only. T032 tests
  an older running job behind 55 newer finished jobs.
- SessionEnd saving an old snapshot: fixed. Every writer changes state
  only through updateState on fresh state; SessionEnd limits the lock
  wait to the time left in its 5 s budget. T073 and T077 cover a job
  added by another session and a held lock.

research.md section 7 holds both rules. Codex on the fixes: approve.
```

### * [#5] Address Copilot review round 13 and a missed CodeRabbit finding

```text
* [#5] Address Copilot review round 13 and a missed CodeRabbit finding

- Thread name (Copilot, review body): fixed. The buildThreadParams row
  maps the name to --name; only ephemeral has no match.
- Write-task test (Copilot, review body): fixed. The User Story 3 test
  checks the requested edit and the write profile with --sandbox and
  names the best-effort limit. spec.md gets a dated Clarifications
  section for the transport and write-confinement decisions.
- Phase 8 order (CodeRabbit, outside-diff comment on 6ab8273): fixed.
  Install commands are T085; validation is the last task, T086.

Codex on the fixes: approve.
```

### * [#5] Address Copilot review round 14

```text
* [#5] Address Copilot review round 14

- Background worker start race: fixed. enqueueBackgroundTask writes
  the queued job record before it starts the worker, and stores the
  worker pid only if the job is still queued (research.md section 7,
  dated, with the rejected alternative). T064 and a forced-order test
  in T061 follow.

Codex on the fix: approve.
```

### * [#5] Address Copilot review round 15

```text
* [#5] Address Copilot review round 15

- Cancelled queued job could still run: fixed. task-worker claims the
  job inside updateState only if it is still queued, and exits without
  running a cancelled or missing job. Cancel also changes the job inside
  updateState, so a cancel and a claim never both win (research.md
  section 7). handleTaskWorker row, T064 and a cancel-before-claim test
  in T061 follow.

Codex on the fix: approve.
```

### * [#5] Address Copilot round 16 and CodeRabbit review

```text
* [#5] Address Copilot round 16 and CodeRabbit review

- SessionEnd and queued workers (Copilot): fixed. SessionEnd marks the
  session's queued and running jobs cancelled and snapshots pid and
  copilotPid in one updateState. A companion starts Copilot and writes
  copilotPid in one synchronous updateState block, and kills the new
  tree if the save fails. An outside kill -9 inside that block is
  recorded as not covered; a supervisor process was rejected.
- Worker start failure (CodeRabbit): fixed. The job is marked failed
  through updateState if the worker cannot start.
- Sweep trigger (CodeRabbit): fixed. docs/development.md lists the
  approach, as the constitution does.
- Git clean and process filters (CodeRabbit): rejected again, with the
  earlier reason (research.md section 4b, limit).

Codex on the fixes: approve after 4 passes.
```

### * [#5] Address Copilot review round 17

```text
* [#5] Address Copilot review round 17

- runTrackedJob reviving a cancelled job: fixed. Its start and final
  writes go through updateState; it never sets running on a cancelled
  or missing job (it exits without running), and its final write
  happens only if the job is still running (research.md section 7,
  dated, with upstream's unconditional writes as the rejected
  alternative). Call-site map, T026 and a T073 gap test follow.

CodeRabbit on 357e7ad: no findings. Codex on the fix: approve.
```

### * [#5] Address Copilot review round 18 and CodeRabbit

```text
* [#5] Address Copilot review round 18 and CodeRabbit

- Late jobs after SessionEnd (Copilot): fixed. SessionEnd adds the
  session to closedSessions in the same updateState as its snapshot;
  job creation, the worker claim and the Copilot start all refuse a
  closed session, foreground jobs included. Entries stay 30 days with
  no count cap (Codex: a count cap could evict a marker early). A
  companion paused longer than 30 days is recorded as not covered.
  research.md section 7, data model, call-site map, T025, T073 and
  T077 follow.
- Outside kill -9 during the Copilot start step (CodeRabbit on
  01684b6): rejected again, with the earlier reason in research.md
  section 7.

Codex on the fixes: approve after 2 passes.
```

### * [#5] Address Copilot review round 19

```text
* [#5] Address Copilot review round 19

- Closure blocking a resumed conversation: fixed. A closedSessions
  entry refuses only companions that started before the closure, so a
  resumed session with the same id works. SessionEnd's final cleanup
  removes only the job ids it captured, so a resumed job started during
  the kill wait keeps its record. T025 and T073 test exit, resume and
  the overlap.
- Detached descendants: partly fixed. FR-024 and SC-007 get a dated
  clarification: cancel stops the companion, Copilot and their process
  groups (the tree on Windows); programs a write task deliberately
  detaches are a recorded limit. Descendant tracking by process-table
  polling was rejected.

CodeRabbit on c2da15c: no findings. Codex on the fixes: approve after
3 passes.
```

### * [#5] Address Copilot review round 20 and CodeRabbit

```text
* [#5] Address Copilot review round 20 and CodeRabbit

- Cancel race (Copilot): fixed. Cancel re-reads the job, marks it
  cancelled and reads its current pid and copilotPid in one
  updateState, then signals both, as SessionEnd does (research.md
  section 7, dated, with upstream's signal-then-save as the rejected
  alternative). handleCancel row, T065 and a T061 pause test follow.
- Windows detached children (CodeRabbit on 33d9f90): partly fixed. The
  limit is now precise per system: on macOS and Linux a program
  detached into its own session or group is not stopped; on Windows
  taskkill /T stops a detached child while its parent runs, not after
  the parent exited. FR-024, the clarification and T030 follow.

Codex on the fixes: approve.
```

### * [#5] Address Copilot review round 21

```text
* [#5] Address Copilot review round 21

- Shared temp state fallback (security): fixed. Without
  CLAUDE_PLUGIN_DATA the state lives in ~/.copilot-companion/state,
  owned by the user, never in the shared temp folder where another
  local user could plant job records (research.md section 7, dated,
  with upstream's <tmp>/codex-companion as the rejected alternative).
  Call-site map, data model, plan and T025 follow.

CodeRabbit on 33a955c: no findings. Codex on the fix: approve.
```

### * [#5] Address CodeRabbit outside-diff findings on 976e6d0

```text
* [#5] Address CodeRabbit outside-diff findings on 976e6d0

- Evidence (research.md): fixed in part. Adds the exact gh search
  commands, the matching repos with stars and push dates, and the live
  check commands behind the transport comparison.
- --add-dir in the CLI contract: fixed. Reviews above the inline limit
  pass --add-dir=<patch folder>.
- Checklist wording: fixed. The three no-implementation-details items
  now say details appear only where the CLI contract needs them.

Copilot on 976e6d0: approval recommended. Codex on the fixes: approve.
```

### * [#5] Address CodeRabbit outside-diff finding on 19156b4

```text
* [#5] Address CodeRabbit outside-diff finding on 19156b4

- Code size row (research.md): fixed. The row now states its basis:
  upstream app-server.mjs at db52e28 is 354 lines, against a JSON
  event line reader for prompt mode. The port is not measured, because
  no code exists yet.

Copilot on 19156b4: approval recommended. Codex on the fix: approve.
```
