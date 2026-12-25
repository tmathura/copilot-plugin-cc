---
kind: "issue"
number: 271
title: "Make the fix in release run step 7 visible to the Stop hook"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-25T00:39:43Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/271"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,33]
---

# Issue #271: Make the fix in release run step 7 visible to the Stop hook

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-25T00:39:43Z, https://github.com/tmathura/copilot-plugin-cc/issues/271

## Problem

Step 7 of the release run (`.claude/skills/workflow-common/RELEASE.md`) checks that the Stop hook does not block after the planted bug of step 6 is fixed. Its setup can make a correct review block.

Step 6 plants the bug as an uncommitted change of a committed file. Step 7 says "Fix the bug, write a new hook input whose `last_assistant_message` describes the fix". The natural fix puts the file back to its committed text. Then `git diff` shows no change in that file, while the message says that a fix was made.

Seen in the release run of v1.0.31 (PR #270): the diff held only a README change. The hook blocked, with the reason that the message claims a fix of `math.js` but the repo shows no change there. The step is then `unsure`, so the release waits for the owner, although the plugin did what it should. The run of v1.0.30 used the same setup and passed, so the result depends on the model.

## Expected behaviour

After the fix of step 7, the diff in the throwaway repo shows the fix, and the message to the hook describes what the diff shows. A correct review then has no reason to block.

## Solution requirements

- `RELEASE.md` step 7 says how the fix must look. For example: the fixed function gets text that differs from the committed text, or the planted bug of step 6 is committed first, so that its fix shows in the diff.
- Keep the rule that a block in step 7 is `unsure`.
- Do not change the plugin.

## Acceptance criteria

- [ ] After the fix of step 7, `git diff` in the throwaway repo shows the fixed code, and the hook input describes what the diff shows.
- [ ] Step 6 still blocks with a reason that names the planted bug.
- [ ] A block in step 7 is still `unsure`.
- [ ] The Stop hook gives no block for the new step 7 setup in three runs with the real Copilot CLI.
