---
kind: "release"
id: 499583707
tag: "v1.0.63"
name: "v1.0.63"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-27T13:23:25Z"
published_at: "2026-12-27T13:29:52Z"
target: "3996036c010208fabaf57f4a24190a6bcd32afd0"
tag_commit: "3996036c010208fabaf57f4a24190a6bcd32afd0"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.63"
---

# Release v1.0.63

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-27T13:29:52Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.63

- A command with a `--cwd` folder that does not exist, or that is a file, now stops with an error that names the
  path. Before, a review said that git is not installed, a status showed no jobs, and a task could run in the repo
  around the missing folder and change files there.
- `/copilot:status`, `/copilot:result` and `/copilot:cancel` with `--cwd` for a deleted subfolder of a repo now stop
  with this error too. Give the root of the repo to reach its jobs. A deleted folder that has jobs of its own and
  was in no other repo still works with these three commands.

## What's Changed
* [#317] Export the history of #317 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/376
* [#327] Stop when the --cwd folder does not exist by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/377


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.62...v1.0.63
