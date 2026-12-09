---
kind: "issue"
number: 159
title: "Get a verdict when Copilot ends its last review turn with no answer"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-11-14T23:05:24Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/159"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,59]
---

# Issue #159: Get a verdict when Copilot ends its last review turn with no answer

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-11-14T23:05:24Z, https://github.com/tmathura/copilot-plugin-cc/issues/159

## Problem

`adversarial-review` still often ends with no verdict, because Copilot ends its last turn with no answer. Since #34 the plugin reports this clearly, but the caller must run the review again by hand, and a workflow that allows one retry can stop.

Evidence, from one `workflow-auto` run in `tmathura/claude-runway` on 2026-11-14 (Copilot plugin 1.0.26, Windows, `adversarial-review --wait --scope branch --base origin/main` with a focus text):

- 4 of 13 review calls ended with exit code 1 and this text:

  ```
  Copilot did not return valid structured JSON.
  - Parse error: Copilot ended its last turn without an answer, so the review has no verdict. Run the review again.
  ```

- In each failed call the log shows tool calls, then a turn that starts and completes with no assistant message, for example:

  ```
  [copilot] Tool grep completed.
  [copilot] Turn started (1).
  [copilot] Turn completed.
  ```

- Ticket 8 there: the first call of round 2 and the first call of round 3 failed, and the second call of each round gave `approve`.
- Ticket 10 there: both calls of round 2 failed in a row. The workflow rule "a call that failed twice makes the reviewer not ready" then held the ticket, and the owner had to tell the run to go on.
- The failed calls used a long focus text (about 600 characters, the same text that Codex got). In rounds 3 to 5 of ticket 10, a short focus text (about 300 characters) was used, and all 3 calls gave a verdict. That is 3 calls only, so it does not prove that the length is the cause.
- The `task` command (blind plans and plan reviews, 6 calls) never failed this way in that run.

The message comes from `scripts/copilot-companion.mjs`, where `parseStructuredOutput(result.lastTurnMessage, ...)` gets an empty last message with `result.status === 0`.

## Expected behaviour

A review that Copilot can finish gives a verdict in one call of the command. The caller does not have to run it again for an empty last turn.

## Solution requirements

- First find out why the last turn is empty: log what the Copilot session returned for that turn (no secrets, no prompt text), and check whether the length of the focus text or of the review input changes how often it occurs.
- Then pick the smallest fix. Possible fixes:
  - when the run ended with status 0 and the last turn has no message, send one more turn in the same session that asks only for the JSON verdict;
  - or run the review once more inside the command, at most one time, and say in the output that it did so.
- Keep the read-only guard as it is.
- Keep the clear error of #34 for the case that the second try also has no answer.
- A failed or stopped run (status not 0) still fails at once, with no second try.

## Acceptance criteria

- [ ] The PR gives the count of empty last turns in at least 20 review calls before the change and 20 after it.
- [ ] When the last turn has no message and the run ended with status 0, the command makes one more try and returns the verdict if that try gives one.
- [ ] When the second try also has no answer, the command exits with code 1 and the message of today.
- [ ] The output says when a second try was made.
- [ ] A test covers both cases with a fake Copilot session.
- [ ] `docs` or the command's help says that one second try is made.
