---
kind: "release"
id: 410934136
tag: "v1.0.7"
name: "v1.0.7"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-12T19:26:31Z"
published_at: "2026-10-12T19:26:47Z"
target: "1e29b929be29682e3d836a9a4ed8cb57eb007735"
tag_commit: "1e29b929be29682e3d836a9a4ed8cb57eb007735"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.7"
---

# Release v1.0.7

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-12T19:26:47Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.7

- On Windows, `/copilot:cancel` during Copilot's start reports the job cancelled. Before, it often
  failed with "The process with PID ... could not be terminated" for short-lived children that had
  already exited, and asked you to run it again.


## What's Changed
* [#25] Accept a taskkill failure for children that already exited by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/43


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.6...v1.0.7
