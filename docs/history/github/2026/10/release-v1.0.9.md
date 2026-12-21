---
kind: "release"
id: 410969335
tag: "v1.0.9"
name: "v1.0.9"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-12T20:21:51Z"
published_at: "2026-10-12T20:22:08Z"
target: "9bf0ce4c9b6c6b200bd1a8fedccae2e3593784c7"
tag_commit: "9bf0ce4c9b6c6b200bd1a8fedccae2e3593784c7"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.9"
---

# Release v1.0.9

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-12T20:22:08Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.9

- A run that fails because Copilot is not logged in now names `/copilot:setup` after Copilot's
  own error, in a task, a review, `/copilot:result` and the review gate.
- The review gate's message for a failed run gives the reason. Before, it showed the task's raw
  JSON output.


## What's Changed
* [#45] Name /copilot:setup when a Copilot run fails without a login by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/47


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.8...v1.0.9
