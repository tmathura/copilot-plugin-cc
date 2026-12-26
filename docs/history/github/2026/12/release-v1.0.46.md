---
kind: "release"
id: 498325673
tag: "v1.0.46"
name: "v1.0.46"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-26T11:07:02Z"
published_at: "2026-12-26T11:11:37Z"
target: "d69fe1f8f87d81790214798e55e47316f9ec45e8"
tag_commit: "d69fe1f8f87d81790214798e55e47316f9ec45e8"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.46"
---

# Release v1.0.46

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-26T11:11:37Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.46

- A review or task now keeps its answer when Copilot has reported success but its process cannot be stopped.
  Before, only the error was shown and the answer was lost.
- The job is still marked failed. `/copilot:result` shows the answer and the error, `/copilot:status`
  names the process, and `/copilot:cancel` can stop it.

## What's Changed
* [#61] Export the history of #61 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/325
* [#120] Keep the answer when Copilot cannot be stopped by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/326


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.45...v1.0.46
