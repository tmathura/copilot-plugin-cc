---
kind: "release"
id: 411087857
tag: "v1.0.12"
name: "v1.0.12"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-12T23:56:41Z"
published_at: "2026-10-12T23:56:58Z"
target: "871329de310308fa373007c97da6178886f6ea49"
tag_commit: "871329de310308fa373007c97da6178886f6ea49"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.12"
---

# Release v1.0.12

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-12T23:56:58Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.12

- On Windows, when `/copilot:cancel` cannot stop a child process that the job does not track, and
  whose parent has already exited, it names that process and says that a new cancel cannot reach
  it. Before, it only asked you to
  run cancel again.


## What's Changed
* [#44] Name a child that a cancel cannot reach after its parent exits by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/50


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.11...v1.0.12
