---
kind: "release"
id: 499145503
tag: "v1.0.58"
name: "v1.0.58"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-27T03:38:22Z"
published_at: "2026-12-27T03:44:27Z"
target: "383d63b14f277bcbb8eb14fe6f00ff397d1102ea"
tag_commit: "383d63b14f277bcbb8eb14fe6f00ff397d1102ea"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.58"
---

# Release v1.0.58

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-27T03:44:27Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.58

- A background task that fails before it is in the job list, for example because its Claude session has closed,
  no longer leaves its job file and its log behind. Before, they stayed for good, and the job file holds the
  text of your request. A file that cannot be deleted at that moment still stays.

## What's Changed
* [#123] Export the history of #123 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/362
* [#119] Remove the files of a background launch that fails by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/363


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.57...v1.0.58
