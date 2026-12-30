---
kind: "issue"
number: 31
title: "Fix the quickstart wording and record the 2026-10-11 manual run"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-10-11T21:40:38Z"
updated_at: "2026-10-13T20:03:02Z"
closed_at: "2026-10-11T22:01:15Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/31"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,34]
---

# Issue #31: Fix the quickstart wording and record the 2026-10-11 manual run

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-11T21:40:38Z, https://github.com/tmathura/copilot-plugin-cc/issues/31

## Problem

The 2026-10-11 manual run of `specs/005-copilot-plugin-port/quickstart.md` on Windows found three places where the docs no longer match what happens:

- **Wrong wording in a failure check.** The quickstart expects `/copilot:setup` to say "not installed" when `copilot` is not on the PATH. It actually says `copilot: not found`, then gives the npm install command.
- **Out-of-date task note.** T083 in `specs/005-copilot-plugin-port/tasks.md` lists "the owner's own run" as still open. The owner ran steps 1 to 6 by hand with the installed 1.0.1 plugin on 2026-10-11, and all passed. The same day, Claude ran every step, 3b and both failure checks, and all passed. Step 7 used the read-only fallback, because Copilot's sandbox does not run on this Windows version.
- **A notice that looks like a failure.** In step 8, Claude Code labels the gate's block "Stop hook error occurred". The hook is correct: it prints a valid `decision: "block"` and exits with 0. Someone who runs the check could still think it failed.

## Expected behaviour

The quickstart and T083 match what the plugin does and what is still open.

## Solution requirements

- Change "not installed" to `copilot: not found` in the quickstart's failure checks.
- Add one line to step 8: Claude Code shows the block as "Stop hook error occurred", and that is expected.
- Update the T083 note: the owner's run and the full Windows run are done (2026-10-11). Only steps 2 and 3 on macOS or Linux are left. T083 stays unticked.
- Docs only. No change under `plugins/copilot/`, so no release.

## Acceptance criteria

- [ ] The quickstart failure check says `copilot: not found`.
- [ ] Step 8 in the quickstart says the "Stop hook error occurred" notice is expected.
- [ ] The T083 note names only macOS or Linux steps 2 and 3 as open.
- [ ] `npm test` passes.
