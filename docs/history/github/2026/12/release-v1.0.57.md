---
kind: "release"
id: 499114455
tag: "v1.0.57"
name: "v1.0.57"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-27T02:50:14Z"
published_at: "2026-12-27T02:56:44Z"
target: "5ee9ddddcd57cf1831e8c4fbbc6eb2f034f3929c"
tag_commit: "5ee9ddddcd57cf1831e8c4fbbc6eb2f034f3929c"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.57"
---

# Release v1.0.57

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-27T02:56:44Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.57

- The hint that you see when you type a command now shows all the options that you can use. Before, some were
  missing, such as `--model` for the two reviews and `--poll-interval-ms` for `/copilot:status`.
- The options themselves work as before.
- When you review another folder with `--cwd`, Claude no longer estimates the size from the current folder. It could
  say that there is nothing to review.
- After a background review with `--cwd`, Claude now names that folder in the `/copilot:status` command to use. The other
  commands also name the folder of `--cwd` in the commands that they show.
- With `--json`, Claude shows the output of `/copilot:status`, `/copilot:cancel` and `/copilot:setup` as it is.

## What's Changed
* [#125] Export the history of #125 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/360
* [#123] Name every accepted option in hints and usage by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/361


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.56...v1.0.57
