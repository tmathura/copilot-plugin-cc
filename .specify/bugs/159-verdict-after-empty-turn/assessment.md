# Bug Assessment: An adversarial review ends with no verdict after an empty last turn

- **Slug**: 159-verdict-after-empty-turn
- **Created**: 2026-12-24
- **Source**: pasted text (issue #159)
- **Verdict**: valid
- **Severity**: high

## Report (summarized)

`/copilot:adversarial-review` often ended with exit 1 and this message, and no verdict: "Copilot ended
its last turn without an answer, so the review has no verdict. Run the review again." In one run on
version 1.0.26, 4 of 13 calls ended this way. The issue asks for the cause first, and whether the length
of the focus text or of the input matters. Then it asks for one second try inside the command.

## Symptom

Copilot finishes the review with exit code 0, but its last turn holds no text. The command fails, and
the user must start the whole review again. Expected: the command asks once more by itself, and says so.

## Reproduction

1. Run an adversarial review with a model that sometimes ends a run with an empty turn.
2. Copilot reads files, starts one more turn, and sends an assistant message with no text and no tool call.
3. The command exits 1 with the message above.

The model decides when this happens. The affected model is no longer offered, so the failure could not be
made again on 2026-12-24. The fake Copilot CLI has a similar case (`no-final-message`), but it sends
reasoning and no empty message. The fix adds the real order of events.

## Measurements

The source is Copilot's own session record of each past adversarial review on the owner's machine
(2026-10-21 to 2026-12-24). Only counts, lengths and event types were read out.

| Model | Reviews that ended with status 0 | Empty last turn |
| --- | --- | --- |
| `gemini-4-argon` | 215 | 27 (13%) |
| all other models, also the present default | 898 | 0 |

- **What the last turn holds.** All 27 end in the same way: `assistant.turn_start`, an
  `assistant.message` with empty content, no tool request and no reasoning, then `assistant.turn_end`.
  No error is recorded, and Copilot reports success.
- **When.** Half of the 27 stopped in their second turn, right after the first group of tool calls. An
  answered review of the same model has 9 turns (median). So an empty turn often comes before the
  review is complete.
- **Focus text.** The counts show no steady link with its length. 10 of 25 reviews with less than 200
  characters were empty, 2 of 30 with 200 to 499, 11 of 96 with 500 to 999, 3 of 62 with 1000 to 1999,
  and 1 of 2 above that.
- **Review input.** The counts show no steady link with its size either. The median prompt is 36877
  characters for the empty reviews and 36614 for the answered ones. By prompt size, 1 of 69 reviews below
  20000 characters were empty, 7 of 32 with 20000 to 34999, 15 of 48 with 35000 to 49999, 2 of 39 with
  50000 to 99999, and 2 of 27 above that. These are past reviews of different changes, not a controlled
  test, so a small effect is still possible.
- **Copilot CLI version.** It happened with 1.0.109, 1.0.112 and 1.0.114, which also gave answers.

A live test on 2026-12-24 resumed a finished read-only session with a second prompt, on two models. Both
times the session still knew the schema, a repo file and a file in the `--add-dir` folder, and gave JSON
that matches the schema.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/copilot.mjs` `applyTurnEvent()`: clears `lastTurnMessage` at each turn
  start and ignores a message with no text. This is correct (#34).
- `plugins/copilot/scripts/copilot-companion.mjs` `executeReviewRun()`: parses the empty
  `lastTurnMessage` of a run with status 0, and fails with no second try.

## Root Cause Hypothesis

The model ended the run with an empty message, and Copilot CLI reports that as success. The plugin finds
it, but gives up at once. Confidence: high for both, from the 27 records. Why the model did it is not
known, and the plugin cannot change it.

## Proposed Remediation

**Preferred**: in `executeReviewRun()`, when the first run has status 0 and an empty `lastTurnMessage`,
run one more turn in the same session (`resumeSessionId`, which the adapter already has). Do it inside
`withReviewPatches`, so that the patch folder still exists. The prompt says that the last turn had no
answer, asks Copilot to finish the review, and asks for only the JSON as plain text. It says "finish",
because many empty turns came before the review was complete.

- The second run uses the same adapter call: read-only arguments, model, `--add-dir` folder and start
  guard. So a cancel between the two runs stops the second one.
- The result of the second run goes through the present checks. A second empty turn gives today's message
  and exit 1. A failed second run gives its own error.
- A first run that failed or was stopped (status not 0), or that gave text that is not a valid verdict,
  gets no second try.
- The output says that a second try was made: a line in the text, `secondTry: true` in the `--json`
  payload, and a progress line. The reasoning of the first run is kept, before that of the second.
- The second run can also throw, for example when the version check fails, when the job was cancelled
  between the two runs, or when Copilot cannot be stopped. The command then fails with that error, as for
  a first run, and with no review output. The error text first says that the second try failed. The
  same error object is thrown on, because the job uses it to keep the pid of a Copilot that still runs.

**Alternatives**:
- Run the whole review again: it costs the full review a second time, and drops what Copilot has read.
- Permanent log lines about the last turn: Copilot's own session record already holds these facts.

**Files likely to change**:
- `plugins/copilot/scripts/copilot-companion.mjs`, `plugins/copilot/scripts/lib/render.mjs`
- `tests/fake-copilot-fixture.mjs`, `tests/runtime-review-safety.test.mjs`
- `README.md`, `docs/architecture.md`
- the version files and `plugins/copilot/CHANGELOG.md` (patch release)

**Tests to add or update**:
- Empty, then a valid verdict: exit 0, two runs, the same session, both read-only, the patch folder is
  there in the second run, and the text and the JSON say that a second try was made.
- Empty twice: exit 1, today's message, exactly two runs, and the note.
- Empty, then a second run that fails: exit 1 with that run's error, and the note.
- Empty, then valid JSON that does not match the schema: exit 1, today's schema error, the note, two runs.
- Empty, then a Copilot that cannot be stopped in the second run: the error names the second try, and the
  failed job keeps the pid of that Copilot, so that a later cancel can stop it.
- Empty, then a job that is marked cancelled before the second run starts: one run only, an error that
  names the second try, the job stays cancelled, and the patch folder is gone. The test changes only the
  job state, because a real cancel also stops the companion, which can then end before it reaches the
  start guard.
- The reasoning of both runs is in the output, in order, also after a second run that ends with a status
  other than 0. (After a second run that throws, there is no review output; the job log has the reasoning.)
- The fake CLI sends the events of the 27 records: an `assistant.message` with empty content, then
  `assistant.turn_end`. An earlier message in that run holds a valid verdict, which must not count.
- A failed run, a stopped run and an answer that is not JSON: exactly one run and no note.

After the fix, at least 20 real reviews are run and counted. The PR gives, for each model, how many calls
were made, how many first runs ended with status 0, how many of those had an empty last turn, how many
second tries gave a verdict, and how many reviews had none. The count before the change is the table
above. The present models gave no empty turn in the past reviews, so 20 calls can show that normal
reviews still work, but not that the second try helps. The tests and the live resume show that.

## Risks & Considerations

- A second try costs one more request and more time, only after an empty turn.
- Copilot can give a verdict in the second try without finishing the review. The prompt asks it to
  finish, and the note tells the reader.
- `/copilot:review`, tasks and the review gate are not changed. They keep the last text of any turn, and
  the issue is only about the adversarial review.

## Open Questions

None.

## Constitution Check

- **I. Upstream parity**: met. The second try differs from upstream for correctness, because Codex
  makes its answer match a schema and Copilot cannot. The README section "Differences from the Codex
  plugin" lists it.
- **II. Only reviewed code**: met. The code is written in this repo, with no new dependency.
- **III. Copilot CLI through documented interfaces only**: met. The second turn uses `--resume` through
  the adapter, as a resumed task does. No other module builds arguments.
- **IV. Safe by default**: met. The second run has the same read-only arguments. A test checks them.
- **V. Cross-platform**: met. No platform-specific code. CI runs the tests on Windows and Linux.
- **VI. Tested, including failure paths**: met. The tests above cover the empty turn, the second empty
  turn, a failed second run, and the cases with no second try.
