---
kind: "issue"
number: 277
title: "Stop a state lock test from failing on a slow computer"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-25T10:31:57Z"
updated_at: "2026-12-30T22:42:47Z"
closed_at: "2026-12-25T14:23:30Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/277"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,45]
---

# Issue #277: Stop a state lock test from failing on a slow computer

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-25T10:31:57Z, https://github.com/tmathura/copilot-plugin-cc/issues/277

## Problem

`tests/state.test.mjs:864`, "a reclaimer whose read of a passed level is stale backs off when the level was released", fails now and then with:

`Error: Timed out after 200 ms waiting for the state lock <temp folder>\state.json.lock. The state was not changed. Process 999999 has ended; retry.`

The test expects that `updateState` gets the lock, but it gives it only `lockTimeoutMs: 200` of real time. On a slow or busy computer the next try comes too late. The other tests in the file that use 200 ms expect the timeout, so a slow computer does not fail them.

Seen twice on Windows in December 2026, in a full `npm test`: once while the build ran at the same time (#115), and once in a run that took 175 s where 108 s is usual (#111). The file passed when it ran alone after the second failure, and the next full run passed after the first one.

## Expected behaviour

The test passes on a slow computer, and still fails when a reclaimer does not take the freed level.

## Solution requirements

- Only the "released" case changes. The "taken by a live reclaimer" case still needs its timeout to end the call.
- No sleep and no retry in the test.
- No change under `plugins/copilot/`.

## Acceptance criteria

- [x] The "released" case does not depend on 200 ms of real time.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

Codex, Copilot and Claude each made a plan before they saw another one.

- **Same in all:** the two cases of the test share a timeout of 200 ms of real time. The "released" case expects success, and on a slow computer the 200 ms are over before the second try. Only that case changes; the "taken by a live reclaimer" case keeps its 200 ms. Nothing under `plugins/copilot/` changes.
- **Different:** Codex replaces the clock and the wait with mocks, so that the case uses no real time. Copilot and Claude give the case a longer limit, 20 seconds, in one line.
- **Taken:** the longer limit. It is one line, another test in the file uses the same value for the same reason, and the case still ends as soon as the lock is free. The mocks would tie the test to how the lock code waits.

Plan review: 1 round, last result Codex `needs-attention`, Copilot `needs-attention`. Both found that the planned check, that the test still fails when no reclaimer takes the freed level, was wrong. The check now makes each later link to that level fail. No finding was rejected.

loop ended: no finding changed a requirement or a contract
