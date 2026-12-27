---
kind: "release"
id: 499548110
tag: "v1.0.62"
name: "v1.0.62"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-27T12:44:37Z"
published_at: "2026-12-27T12:50:47Z"
target: "92cfbf51d71934cab620c7fbfb1ef81d70d6b9c1"
tag_commit: "92cfbf51d71934cab620c7fbfb1ef81d70d6b9c1"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.62"
---

# Release v1.0.62

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-27T12:50:47Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.62

- A review from a subfolder now shows the right changes when `GIT_WORK_TREE` is a relative path, such as `..`.
  Before, it read the parent folder of your repo, showed your files as deleted, and could miss the text of new
  files. The review gate had the same fault.

## What's Changed
* [#124] Export the history of #124 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/370
* [#128] Keep each fact in one doc and shorten the README by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/371
* [#128] Export the history of #128 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/372
* [#130] Add the docs a new contributor and a user need by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/373
* [#130] Export the history of #130 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/374
* [#317] Review the right folder with a relative GIT_WORK_TREE by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/375


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.61...v1.0.62
