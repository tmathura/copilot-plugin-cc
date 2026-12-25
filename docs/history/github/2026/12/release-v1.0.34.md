---
kind: "release"
id: 497509540
tag: "v1.0.34"
name: "v1.0.34"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-25T16:27:05Z"
published_at: "2026-12-25T16:33:26Z"
target: "751a330ed5a671192b805c73a057b441d3e675b3"
tag_commit: "751a330ed5a671192b805c73a057b441d3e675b3"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.34"
---

# Release v1.0.34

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-25T16:33:26Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.34

- A finished job no longer stays `running` when its job file cannot be written, for example on a full
  disk. `/copilot:status` shows its final status, and `/copilot:cancel` no longer acts on its old process
  ids.
- `/copilot:result` then says that the result could not be saved. It also gives the path of the job
  log, which can have the result.
- When a run fails, its Copilot process cannot be stopped and the job file is damaged, the new job file
  now keeps the id of that process.

## What's Changed
* [#111] Export the history of #111 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/279
* [#277] Stop a state lock test from failing on a slow computer by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/281
* [#277] Export the history of #277 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/282
* [#219] Save the final job status when the job file cannot be written by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/284


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.33...v1.0.34
