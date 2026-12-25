---
kind: "release"
id: 497746508
tag: "v1.0.36"
name: "v1.0.36"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-25T21:30:25Z"
published_at: "2026-12-25T21:35:06Z"
target: "bc4a9756af7255d66b247547a13daf82270d207a"
tag_commit: "bc4a9756af7255d66b247547a13daf82270d207a"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.36"
---

# Release v1.0.36

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-25T21:35:06Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.36

- `/copilot:cancel` now stops the processes of a job also when its job file cannot be written, for example
  on a full disk. Before, the cancel failed and the processes went on.
- A background worker that stops early now leaves its job `failed`, not `running`, also when the job file
  cannot be written.
- Both need the job state to be written. When that fails too, the cancel still fails and stops nothing.

## What's Changed
* [#217] Export the history of #217 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/288
* [#286] Skip a rate-limited CodeRabbit in the review poll by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/289
* [#286] Export the history of #286 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/290
* [#173] Check the staged copy of bug notes before a commit by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/291
* [#173] Export the history of #173 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/292
* [#189] Stop a push when a change of the ticket is not committed by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/293
* [#189] Export the history of #189 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/294
* [#283] Stop a job when its job file cannot be written by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/295


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.35...v1.0.36
