---
kind: "issue"
number: 527
title: "End the review gate when its review process cannot be stopped"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2027-01-01T11:37:07Z"
updated_at: "2027-01-01T11:37:08Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/527"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,36]
---

# Issue #527: End the review gate when its review process cannot be stopped

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-01T11:37:07Z, https://github.com/tmathura/copilot-plugin-cc/issues/527

## Problem

The stop-time review gate starts a companion process for its review. When the review runs out of time, the hook stops that process, cancels its job, and gives its answer ("block", with the reason).

When both the stop and the cancel fail, the companion still runs. `runCompanionTask` in `plugins/copilot/scripts/stop-review-gate-hook.mjs` then returns the errors, but it keeps the process and its three pipes open. Node does not exit while they are open. So the hook has given its answer, but it stays alive until the companion ends, or until Claude Code ends the hook at 900 seconds.

It is seen in a small program of the same form on Windows: a child that is not stopped kept its parent alive until the child ended, 6.5 seconds later. When the parent closed the pipes and let go of the child, it ended after 1 ms. In the same try, it did not help when the child had never read its input. No run of the real hook was seen to do this. A review of #506 found it in the code.

`releaseChild` in `plugins/copilot/scripts/lib/prompt-mode.mjs` does this already for a Copilot process that cannot be stopped.

## Expected behaviour

After the gate has given its answer, the hook ends soon, also when its review process cannot be stopped.

## Solution requirements

- After the stop and the cancel, the hook closes the pipes of a companion that still runs, and lets go of it.
- Use the code that is there (`releaseChild`) and do not write it a second time.
- The answer of the gate does not change, and it still names each failed stop.
- It also holds when the review was stopped by a signal.
- Patch release.

## Acceptance criteria

- [ ] When the stop and the cancel both fail, the hook prints its answer with both errors, and its process ends within a few seconds while the companion still runs.
- [ ] A test runs the hook as a process of its own and shows this. It fails without the fix, and it leaves no process behind.
- [ ] The present tests of the gate pass with no change.
