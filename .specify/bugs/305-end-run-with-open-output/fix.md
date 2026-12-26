# Bug Fix: A run hangs when a child of Copilot keeps its output open

- **Slug**: 305-end-run-with-open-output
- **Fixed**: 2026-12-26
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The exit of Copilot now starts a timer with the grace time plus 1 second, so 6 seconds by default. When the output is
still open at the end of that time, the run waits until no output has come for 100 ms. It then ends with the exit code
of Copilot. A time limit that fires in that wait does nothing when there is a good result. Patch release 1.0.52.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/prompt-mode.mjs` | modified | `spawn()` listens to `exit` and starts the timer, then waits for 100 ms with no output; the time limit checks for a good result; `finish()` clears the timer; the notice at the top |
| `tests/fake-copilot-fixture.mjs` | modified | the new behaviour `open-output`, with `FAKE_COPILOT_CHILD_LINE`, `FAKE_COPILOT_CHILD_GATE` and `FAKE_COPILOT_EXIT` |
| `tests/prompt-mode.test.mjs` | tests added | eight tests, see below; `startFake` also passes on a time limit and a stop |
| `tests/runtime-task.test.mjs` | test added | one test, see below |
| `docs/operations.md` | modified | the wait for the output of a Copilot that is gone |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.52 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.52 |

## Tests Added or Updated

No existing test changed. In `tests/prompt-mode.test.mjs`:

- "a result that comes just after the exit is kept when another process holds the output open".
- "a result that is unread when an event handler blocks past the exit wait is kept".
- "a run with no result ends with Copilot's exit code when another process holds the output open".
- "a run with no result fails at a time limit that ends while another process holds the output open".
- "a run with a failed result fails at a time limit that ends while another process holds the output open".
- "a run with a good result does not fail at a time limit that ends while another process holds the output open".
- "a line that is not JSON ends the run with its error when another process holds the output open".
- "a hanging Copilot that is stopped at its time limit ends the run while its child holds the output open".

In `tests/runtime-task.test.mjs`:

- "a task gives its answer while a child of the exited Copilot still holds the output open".

The tests were written first. On the old code, all of them but the one on the unread result failed: each run ended only
when the child ended, after 30 seconds. The test on the unread result came later. It failed on the first version of this
fix, because the run ended with no result.

## Local Verification

- `node --test tests/prompt-mode.test.mjs` → 28 pass, 0 fail, 1 skipped (not for Windows)
- `node --test tests/runtime-task.test.mjs` → 25 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.52."
- `git diff --check` → exit 0
- The script of the assessment: Copilot exited after 0.1 seconds, and the run ended after 2.2 seconds with exit code 0 and
  no error. The child holds the output for 20 seconds.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- The timer does not start when the run has already ended, for example after a stop that failed. Otherwise it would keep
  the companion alive for 6 more seconds.
- 2026-12-26, after an early review: the end of the timer does not end the run at once. Node runs a due timer before it
  reads more output. When an event handler blocked for longer than the timer, the run ended before it read the last
  output, and the result was lost. The run now ends only when no output has come for 100 ms. There is no upper limit:
  output that is not JSON ends the run already.
- 2026-12-26, after an early review: the test in `tests/runtime-task.test.mjs` now also checks that the task takes less
  than 20 seconds. On Linux, a child that has ended can still look alive, so the test could pass after a wait of 30
  seconds.

## Follow-ups

None.
