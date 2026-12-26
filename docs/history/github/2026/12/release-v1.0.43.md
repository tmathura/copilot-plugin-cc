---
kind: "release"
id: 498184888
tag: "v1.0.43"
name: "v1.0.43"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-26T08:06:27Z"
published_at: "2026-12-26T08:10:45Z"
target: "8e209f9cb0296270514f07190ef50707d3fa26c9"
tag_commit: "8e209f9cb0296270514f07190ef50707d3fa26c9"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.43"
---

# Release v1.0.43

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-26T08:10:45Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.43

- A new (untracked) folder that is a git repo of its own no longer counts as a change when a review chooses
  what to review. Before, when it was the only change, the review was empty and missed the commits of the branch.
- The notes of 1.0.42 left out one fix: a review with `--base` or `--scope branch` no longer reads the working
  tree to choose what to review. Before, an error there stopped the review.

## What's Changed
* [#113] Export the history of #113 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/319
* [#221] Pick a review target that has something to review by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/320


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.42...v1.0.43
