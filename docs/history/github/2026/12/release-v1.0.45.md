---
kind: "release"
id: 498261767
tag: "v1.0.45"
name: "v1.0.45"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-26T09:45:59Z"
published_at: "2026-12-26T09:51:07Z"
target: "1ac268825c561dba5795e4b7c420825ba895f13a"
tag_commit: "1ac268825c561dba5795e4b7c420825ba895f13a"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.45"
---

# Release v1.0.45

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-26T09:51:07Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.45

- A review now shows Copilot the exact end of a new (untracked) text file of at most 24 KB: spaces, empty
  lines, and whether the last line has a new line. Before, these were removed, so Copilot could not see such
  mistakes.
- The git settings `color.ui=always` and `color.diff=always` no longer put colour codes in a review. Before,
  they also stopped the split of a large diff into one file per changed file.
- The first line of the diff stat in a branch review keeps its leading space.

## What's Changed
* [#268] Export the history of #268 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/323
* [#61] Show the review context as git and the disk have it by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/324


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.44...v1.0.45
