# Bug Assessment: A damaged job list looks like an empty one

- **Slug**: 507-report-damaged-job-list
- **Created**: 2027-01-01
- **Source**: pasted text (issue #507)
- **Verdict**: valid
- **Severity**: medium. A running job seems to be gone, and nothing says why.

## Report (summarized)

When the state file of a workspace cannot be read, `listJobs` returns an empty list with no error. `/copilot:status`, `/copilot:result` and
`/copilot:cancel` use this list, so they say that there are no jobs.

## Reproduction

On 2027-01-01, on commit 42b5fc73, with a `state.json` that holds `{ broken`:

| Command | Exit code | Answer |
| --- | --- | --- |
| `status` | 0 | "No jobs recorded yet." |
| `result` | 1 | "No finished Copilot jobs found for this repository yet." |
| `cancel` | 1 | "No active Copilot jobs to cancel." |
| each of the three with a job id | 1 | "No job found for ..." |
| `task-resume-candidate --json` | 0 | `available` is `false` |

Expected: the file and the reason, and no empty list. With no state file, the answers of today are right.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/state.mjs`, `listJobs`: it calls `loadState` with no `strict`. `loadState` then gives the empty default for
  each failed read. With `strict`, it gives the empty default only for a file that does not exist, and an error for all else.

All callers of `listJobs`:

- `lib/job-control.mjs`: `buildStatusSnapshot`, `buildSingleJobSnapshot`, `resolveResultJob`, `resolveCancelableJob`. An error from there
  reaches `main` of the companion, which prints it to stderr and ends with exit 1.
- `copilot-companion.mjs`, `resolveLatestTrackedTaskThread` and `handleTaskResumeCandidate`: the same.
- `copilot-companion.mjs`, `hasOwnJobs`: it decides if a deleted `--cwd` folder still has jobs.
- `stop-review-gate-hook.mjs`, `main`: it reads the config strictly and catches the error. Then it reads the same file again with
  `listJobs`, outside that `try`.

## Root Cause Hypothesis

`listJobs` hides each read error. Confidence: high, it is reproduced.

## Proposed Remediation

**Preferred**: `listJobs` reads with `strict: true`. The error text is the one of `loadState`:
`Cannot read the job state <file> (<reason>). It was not changed. Fix or delete it and retry.` No new text and no new error handling.
Changed on 2027-01-01, in review round 1: when the file could not be opened (a system error), the text now ends with
`Make it readable and retry; do not delete it.`, because the file can be good.

Two callers need a change:

- `hasOwnJobs` reads with `loadState(folder).jobs`, not strictly. The issue asks that a deleted `--cwd` folder keeps its behaviour. So with a
  damaged list, the answer stays "The --cwd folder does not exist or is not a folder".
- The review gate takes the config and the jobs from its one strict read. If not, a file that becomes unreadable between the two reads
  would end the hook with an error and without its note.

In the same file, `main` has an option `timeoutMs`, with the comment that tests pass a short limit. Since #518, no test passes one, and the
hook itself never did. The option and its comment go away. The limit stays `STOP_REVIEW_TIMEOUT_MS`.

**Effects that come with it**:

- `task-resume-candidate` gives the same error, with exit 1. Before, it said `available: false`.
- `/copilot:rescue` calls it first, and its text has no rule for an error. It gets one line: when the helper says `Cannot read the job state`,
  show that message and stop. No task can start with such a file, as today: each task first saves its job, and that read is strict already.
- `task --resume-last` changes only when the file becomes unreadable after the job is saved. It then gives this error, and not the text that
  there is no task to continue.
- `/copilot:setup` uses `getConfig`, which does not change. It still shows its report.

**Alternatives**:

- A catch in each command: more code, and a later caller can miss it.
- An option `strict` for `listJobs`: each caller but `hasOwnJobs` would pass it.
- A strict read in `hasOwnJobs` too: it changes what the issue asks to keep.

**Upstream**: codex-plugin-cc reads its list in the same way, with no error. No code is taken from there.

**Files likely to change**: `plugins/copilot/scripts/lib/state.mjs`, `plugins/copilot/scripts/copilot-companion.mjs`,
`plugins/copilot/scripts/stop-review-gate-hook.mjs`, `plugins/copilot/commands/rescue.md`, `tests/runtime-jobs.test.mjs`, `tests/state.test.mjs`,
`tests/runtime-cwd.test.mjs`, `tests/commands.test.mjs`, `docs/operations.md` (the part on "Cannot read the job state", and the part on a cancel that finds no job), one
row in the README section "Differences from the Codex plugin", `plugins/copilot/CHANGELOG.md` and the version files (1.0.69, patch).

**Tests to add**:

- `tests/runtime-jobs.test.mjs`, written first, must fail before the fix: with a damaged state file, `status`, `result` and `cancel`, each
  with and without a job id, and `task-resume-candidate --json` end with exit 1, print nothing to stdout, and give the whole error text with
  the file and the reason. The file is unchanged.
- `tests/state.test.mjs`: `listJobs` gives `[]` with no state file, and an error for a file that holds no JSON or no JSON object. The
  second part must fail before the fix.
- `tests/runtime-jobs.test.mjs`: `setup --json` with a damaged state file ends with exit 0 and gives its report. It passes before the fix
  too, and guards what must stay.
- `tests/runtime-cwd.test.mjs`: with a damaged list, a deleted `--cwd` folder gets the answer of today. It passes before the fix too.
- `tests/commands.test.mjs`: the text of `/copilot:rescue` has the rule for this error. It must fail before the fix.

The test "the gate says why it did not run when the job state cannot be read" in `tests/runtime-hooks.test.mjs` is there already: exit 0, no
block, and the note. It stays as it is. So do the tests in that file for a gate that blocks a stop and for one that allows it: with a good state
file, the gate does what it did. No test shows a file that becomes damaged between two reads, because the gate then has only one.

**Checks**: `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .`.

The present tests stay as they are.

## Risks & Considerations

- A script that calls `status --json` with a damaged file now gets exit 1 and no JSON, where it got empty lists. Every other error of
  the companion has this form (`docs/companion-cli.md`), and the issue asks for it.

## Open Questions

None.

## Constitution Check

- I. Upstream parity: met. The difference gets a row in the README with its reason (correctness).
- II. Only reviewed code: met. The code is written here, and the normal review loops run.
- III. Copilot CLI through documented interfaces only: not relevant. No Copilot call changes.
- IV. Safe by default: met. The state file is only read, and the error names a path of the user's own computer, as the strict read does today.
- V. Cross-platform: met. No path or process code changes.
- VI. Tested: met by the plan. The proof is still to come: the tests above at the merge, and the release run on Windows before the release. The
  failure path is the damaged file. The gate has its tests for a stop that it allows, one that it blocks, and a state file that it cannot read.

Mode: bug triage
