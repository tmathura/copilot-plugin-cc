---
kind: "release"
id: 506301759
tag: "v1.0.70"
name: "v1.0.70"
draft: false
prerelease: false
author: "tmathura"
created_at: "2027-01-01T09:02:45Z"
published_at: "2027-01-01T09:10:11Z"
target: "b99d454bc5b60d1f6ac4c3af9e7cb4209174e1ee"
tag_commit: "b99d454bc5b60d1f6ac4c3af9e7cb4209174e1ee"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.70"
---

# Release v1.0.70

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2027-01-01T09:10:11Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.70

- When a task fails, its summary in `/copilot:status` now starts with `Task failed:` and gives the reason. Before, it was
  the first line of the text that Copilot had sent up to then, so a failed task could look like a finished one.
- What the task itself prints did not change.

## What's Changed
* [#507] Export the history of #507 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/522
* [#517] Name the failure in the summary of a failed task by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/523


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.69...v1.0.70
