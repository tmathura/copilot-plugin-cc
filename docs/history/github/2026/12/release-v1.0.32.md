---
kind: "release"
id: 497154579
tag: "v1.0.32"
name: "v1.0.32"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-25T09:22:32Z"
published_at: "2026-12-25T09:27:06Z"
target: "6cab926d073ca41c4d0e063d08e83a4122312329"
tag_commit: "6cab926d073ca41c4d0e063d08e83a4122312329"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.32"
---

# Release v1.0.32

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-25T09:27:06Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.32

- Security: the shell no longer reads the text that you type after a `/copilot:*` command. Before, a
  `$(...)` or a backtick in typed or pasted text could run a command with your rights. Now it is only text.
- The shell no longer changes your text, so a `$VAR` in it stays as you typed it. The plugin still splits
  the text into words itself, and that step still uses up quotes and backslashes.
- The shell also no longer changes a `/copilot:rescue` request, so quotes, backslashes and line breaks
  in it reach Copilot.
- The plugin refuses text with a line that is only `COPILOT_ARGUMENTS` (`COPILOT_REQUEST` for
  `/copilot:rescue`), because that line would end the text early. `/copilot:status`, `/copilot:result` and
  `/copilot:cancel` also refuse three backticks in a row.
- On Windows, all the commands need Git Bash. Without it, `/copilot:status`, `/copilot:result` and
  `/copilot:cancel` now say so.

## What's Changed
* [#153] Export the history of #153 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/272
* [#271] Make the fix in release run step 7 visible to the Stop hook by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/273
* [#271] Export the history of #271 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/274
* [#115] Keep typed command text away from the shell by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/275


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.31...v1.0.32
