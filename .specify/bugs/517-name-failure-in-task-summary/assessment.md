# Bug Assessment: The summary of a failed task reads like a success

- **Slug**: 517-name-failure-in-task-summary
- **Created**: 2027-01-01
- **Source**: pasted text (issue #517)
- **Verdict**: valid
- **Severity**: low. The status is right, but the text next to it is misleading.

## Report (summarized)

A task can fail after Copilot has sent some text. The summary of its job is then the first line of that text, and does not say that the task
failed.

## Reproduction

On 2027-01-01, on commit 941606d1, with the fake Copilot:

| Behaviour | Answer of Copilot | Exit code | Job | Summary |
| --- | --- | --- | --- | --- |
| `fail` | "I fixed the null check." | 1 | `failed` | "I fixed the null check." |
| `fail-silent` (no error text) | "I fixed the null check." | 1 | `failed` | "I fixed the null check." |
| `fail` | none | 1 | `failed` | "fake copilot: model request failed" |
| `ok` | "I fixed the null check." | 0 | `completed` | "I fixed the null check." |

Expected: the summary of each failed task says that it failed, and why.

## Suspected Code Paths

- `plugins/copilot/scripts/copilot-companion.mjs`, `executeTaskRun`: `summary` takes the first line of the answer, and uses the reason of
  the failure only when there is no answer. It does not look at the status.
- `plugins/copilot/scripts/lib/tracked-jobs.mjs`: it saves that summary, but takes the stop error when Copilot cannot be stopped. This stays.

`/copilot:status`, `/copilot:result` and `task-resume-candidate --json` show the saved summary. No code reads its text to decide something.

## Root Cause Hypothesis

`executeTaskRun` builds the summary with no look at the status of the run. Confidence: high, it is reproduced.

## Proposed Remediation

**Preferred**: when the status is not 0, the summary is `Task failed: ` and the first line of the reason that `explainFailedRun` gives. This
is the form of a failed review (`Review failed: ...`), with the word for a task. `payload.failureMessage` has this reason already, so both use
one constant. When the status is 0, the present expression stays as it is, also its use of a warning on stderr when the answer says nothing.

- A failed task with no answer also gets `Task failed: ` in front of its reason. The issue asks for it: the summary of a failed task says
  that it failed.
- The review gate runs its review as a task, so the summary of a gate review that failed starts with `Task failed: ` too. The gate does not read it.
- What the `task` command prints does not change, with and without `--json`. `status` and `status --json`, `result` and
  `task-resume-candidate --json` show the saved summary, so they show the corrected text. Their fields stay the same.

**Alternatives**:

- A shared function for the summary of a failed review and a failed task: it would hold one line for two callers.
- The title of the task in front (`Copilot Task failed: `): `/copilot:status` shows the kind of the job already, and the review has the short form.

**Upstream**: codex-plugin-cc builds the summary in the same way. No code is taken from there.

**Files likely to change**: `plugins/copilot/scripts/copilot-companion.mjs`, `tests/runtime-task.test.mjs`, `docs/operations.md` ("Status and
result"), one row in the README section "Differences from the Codex plugin", `plugins/copilot/CHANGELOG.md` and the version files (1.0.70, patch).

**Tests to add**, in `tests/runtime-task.test.mjs`, written first. They must fail before the fix:

- Behaviour `fail` with an answer: exit 1, the job is `failed`, its summary is `Task failed: fake copilot: model request failed`, and
  the printed output still has the answer and then the reason. `status <job id>` shows this summary.
- Behaviour `fail-silent` with an answer: the summary is `Task failed: Copilot reported a failed run (exit code 2).`
- Behaviour `fail` with no answer: the summary is `Task failed: fake copilot: model request failed`.

These tests are there already and stay as they are: the summary of a task that succeeded (`tests/runtime-review.test.mjs`, "a review's job
summary skips headings..."), and a Copilot that cannot be stopped (`tests/runtime-jobs.test.mjs`, `failed.summary` equals `failed.errorMessage`).

**Checks**: `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .`.

## Risks & Considerations

- A script that compares the summary of a failed job with a fixed text sees another text. The summary is a text for people, and the
  status field is there for scripts.

## Open Questions

None.

## Constitution Check

- I. Upstream parity: met. The difference gets its row in the README with its reason (correctness).
- II. Only reviewed code: met. The code is written here, and the normal review loops run.
- III. Copilot CLI through documented interfaces only: not relevant. No Copilot call changes.
- IV. Safe by default: met. The first line of the reason now also goes to the job list and to the status. It is the same text that the task
  prints and that its job file holds today, and a failed task with no answer has it in its summary already. The plugin puts no token in it.
- V. Cross-platform: met. No path or process code changes.
- VI. Tested: met by the plan. The proof is still to come: the tests above at the merge, and the release run on Windows before the release. The
  failure path is a run with a non-zero exit, with and without an error text.

Mode: bug triage
