---
kind: "release"
id: 410867039
tag: "v1.0.2"
name: "v1.0.2"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-12T17:51:17Z"
published_at: "2026-10-12T17:51:46Z"
target: "a1db4229f4824811cba8f7b0d8a9fd8439917d0b"
tag_commit: "a1db4229f4824811cba8f7b0d8a9fd8439917d0b"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.2"
---

# Release v1.0.2

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-12T17:51:46Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.2

- A companion that is stopped while it takes the state lock no longer leaves an empty lock file.
  Before, every later command waited 5 seconds and then failed with "The lock has no readable
  owner", until you deleted the file by hand.


## What's Changed
* [#31] Fix the quickstart wording and record the 2026-10-11 manual run by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/32
* [#26] Make the workflow and release docs match the owner's workflow by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/36
* [#33] Create the state lock with its owner already written by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/37


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.1...v1.0.2
