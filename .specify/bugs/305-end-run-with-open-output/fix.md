# Bug Fix: A run hangs when a child of Copilot keeps its output open

- **Slug**: 305-end-run-with-open-output
- **Fixed**: 2026-12-26
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The exit of Copilot now starts a timer with the grace time plus 1 second, so 6 seconds by default. When the output is
still open at the end of that time, the run waits until no output has come for 100 ms. It does this wait at most 10
times, about 1 second in all. It then ends with the exit code of Copilot, also when output still comes. A time limit
that fires in that wait does nothing when there is a good result. Patch release 1.0.52.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/prompt-mode.mjs` | modified | `spawn()` listens to `exit` and starts the timer, then waits for 100 ms with no output, at most 10 times; the time limit checks for a good result; `finish()` clears the timer; the notice at the top |
| `tests/fake-copilot-fixture.mjs` | modified | the new behaviour `open-output`, with `FAKE_COPILOT_CHILD_LINE`, `FAKE_COPILOT_CHILD_GATE`, `FAKE_COPILOT_CHILD_REPEAT` and `FAKE_COPILOT_EXIT` |
| `tests/prompt-mode.test.mjs` | tests added | ten tests, see below; `startFake` also passes on a time limit and a stop |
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
- "a run with a good result ends while another process keeps writing events to the open output".
- "a run ends with the error of a line that is not JSON while another process keeps writing such lines".
- "a hanging Copilot that is stopped at its time limit ends the run while its child holds the output open".

In `tests/runtime-task.test.mjs`:

- "a task gives its answer while a child of the exited Copilot still holds the output open".

The tests were written before the code that they check. On the old code, the first tests failed: each run ended only when
the child ended, after 30 seconds. Three tests came later:

- The test on the unread result failed on the first version of this fix, because the run ended with no result.
- The two tests with a process that keeps writing failed on the version with no limit on the quiet waits. Each run ended
  only when the child ended, 30 seconds after the exit of Copilot.

## Local Verification

Run again after code review round 1:

- `node --test tests/prompt-mode.test.mjs` → 30 pass, 0 fail, 1 skipped (not for Windows)
- `node --test tests/runtime-task.test.mjs` → 25 pass, 0 fail
- `npm run build` → exit 0
- `git diff --check` → exit 0

Run before that round, and not again:

- `npm run check-version` → exit 0, "All version metadata matches 1.0.52."
- The script of the assessment: Copilot exited after 0.1 seconds, and the run ended after 2.2 seconds with exit code 0 and
  no error. The child holds the output for 20 seconds.

All checks ran on Windows. The results of the full checks are in `test.md`.

## Deviations from Assessment

- The timer does not start when the run has already ended, for example after a stop that failed. Otherwise it would keep
  the companion alive for 6 more seconds.
- 2026-12-26, after an early review: the end of the timer does not end the run at once. Node runs a due timer before it
  reads more output. When an event handler blocked for longer than the timer, the run ended before it read the last
  output, and the result was lost. The run now waits until no output has come for 100 ms. This version had no upper
  limit, see the entry on code review round 1.
- 2026-12-26, after an early review: the test in `tests/runtime-task.test.mjs` now also checks that the task takes less
  than 20 seconds. On Linux, a child that has ended can still look alive, so the test could pass after a wait of 30
  seconds.
- 2026-12-26, code review round 1: the wait for 100 ms with no output now has an upper limit of 10 waits, about 1 second
  in all. The entry on the early review said that no limit was needed, because output that is not JSON ends the run
  already. That was wrong. After the exit of Copilot, such output does not end the run: it still has to wait for the
  output to close or for the timer. Each piece of output started the wait again, also output that the run ignores and
  output with no line end. So a process that kept writing held the run for as long as it wrote, also after the time
  limit.
- 2026-12-26, checks after code review round 1: in a full test run on a busy computer, the test "a run with a good result
  does not fail at a time limit that ends while another process holds the output open" failed. Copilot exited after 4.3
  seconds, but the time limit was 3 seconds and counts from the start of the run. So the limit ended before the exit. The
  fix itself was right. The three tests with such a time limit now use a limit and a grace time of 8 seconds. The test
  with a hanging Copilot now has a limit of 8 seconds, not 2, because its child must start before the limit.
- 2026-12-26, PR review round 1: `docs/operations.md` now says that a cancel cannot stop the other process. The changelog no
  longer says that the answer stays the same, because output that comes after the wait is not read. The test helper clears
  `FAKE_COPILOT_CHILD_REPEAT` from the shell, like the other variables of `open-output`.

## Follow-ups

None.
