---
kind: "release"
id: 499238578
tag: "v1.0.60"
name: "v1.0.60"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-27T06:03:43Z"
published_at: "2026-12-27T06:10:28Z"
target: "b1541f3965fc698c39cc0d2da8debb9dacd1b612"
tag_commit: "b1541f3965fc698c39cc0d2da8debb9dacd1b612"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.60"
---

# Release v1.0.60

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-27T06:10:28Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.60

- When you cancel a review of a large change, the plugin now deletes the folder with the diff as soon as the
  job's processes have stopped. Before, the folder could stay on Windows until 50 newer jobs had finished, and
  it holds your code.
- When a process cannot be stopped, the folder stays, because the review may still use it. If
  the cancel tells you to run it again, the next cancel that stops the process deletes the folder.
- When another program has the folder open, the cancel still succeeds. The plugin deletes the folder later, with
  the job's other files.

## What's Changed
* [#226] Export the history of #226 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/366
* [#127] Remove the patch folder when a review is cancelled by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/367


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.59...v1.0.60
