---
kind: "release"
id: 506067308
tag: "v1.0.66"
name: "v1.0.66"
draft: false
prerelease: false
author: "tmathura"
created_at: "2027-01-01T02:39:49Z"
published_at: "2027-01-01T02:54:52Z"
target: "f14a8b64282a44057e3458aad589461c7e6faaff"
tag_commit: "f14a8b64282a44057e3458aad589461c7e6faaff"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.66"
---

# Release v1.0.66

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2027-01-01T02:54:52Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.66

- On Windows, a long session no longer ends with Bash refusing each command. Before, the plugin added its two session
  variables again each time Claude Code ran its session start hook, for example after a summary, and Claude Code puts
  them in front of each Bash command. In the end, the command was too long. Now each variable is there once.
- A session that is already open is cleaned the next time this hook runs.
- When another plugin leaves the last line of the file with these variables without a line end, that line now stays
  intact.

## What's Changed
* [#503] Export the history of #503 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/511
* [#504] Write each session variable once to the env file by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/512


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.65...v1.0.66
