---
kind: "release"
id: 498470648
tag: "v1.0.48"
name: "v1.0.48"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-26T13:53:14Z"
published_at: "2026-12-26T13:57:17Z"
target: "9519e4660d3766df2c31942529b7d174c3fd584d"
tag_commit: "9519e4660d3766df2c31942529b7d174c3fd584d"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.48"
---

# Release v1.0.48

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-26T13:57:17Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.48

- A queued background task whose Claude session has closed no longer starts, and is no longer marked failed.
  Before, it could still start Copilot when the session closed before the task's worker had started.
- The job stays queued and its log says why. `/copilot:cancel` removes it from the queue.

## What's Changed
* [#98] Export the history of #98 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/330
* [#118] Leave a queued job alone when its session has closed by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/331


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.47...v1.0.48
