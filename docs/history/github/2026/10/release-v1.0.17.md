---
kind: "release"
id: 418276460
tag: "v1.0.17"
name: "v1.0.17"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-20T10:26:59Z"
published_at: "2026-10-20T10:32:05Z"
target: "829d37fec00fef39df98ba9dd4049ccca7885e24"
tag_commit: "829d37fec00fef39df98ba9dd4049ccca7885e24"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.17"
---

# Release v1.0.17

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-20T10:32:05Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.17

- The active jobs table in `/copilot:status` keeps a value that holds `\|`, such as a job summary,
  in its own cell. Before, depending on the Markdown viewer, the `|` ended the cell or the backslash
  was lost.


## What's Changed
* [#93] Escape backslashes in status table cells by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/104


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.16...v1.0.17
