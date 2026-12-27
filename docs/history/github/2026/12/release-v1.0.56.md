---
kind: "release"
id: 499075065
tag: "v1.0.56"
name: "v1.0.56"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-27T01:51:47Z"
published_at: "2026-12-27T01:57:52Z"
target: "2f86f82c32fd15ea1b3596789caeeb64a47accea"
tag_commit: "2f86f82c32fd15ea1b3596789caeeb64a47accea"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.56"
---

# Release v1.0.56

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-27T01:57:52Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.56

- On Windows, when the state folder is on a volume without hard links, such as an exFAT disk, the error now
  comes at once and says so. Before, you got an unclear system error, or each command waited 5 seconds and
  told you to delete a lock file that did not exist.
- The error names the folder and tells you to move the state to another volume.

## What's Changed
* [#298] Export the history of #298 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/358
* [#125] Name a volume without hard links in the lock error by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/359


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.55...v1.0.56
