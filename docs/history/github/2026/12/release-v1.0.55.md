---
kind: "release"
id: 499045228
tag: "v1.0.55"
name: "v1.0.55"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-27T01:08:23Z"
published_at: "2026-12-27T01:12:56Z"
target: "cec1f874a20b69b1c649b296e57d2f4694c50c4b"
tag_commit: "cec1f874a20b69b1c649b296e57d2f4694c50c4b"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.55"
---

# Release v1.0.55

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-27T01:12:56Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.55

- In a review above 256 KB, the text of the new (untracked) files is now in parts of at most 20 KB, so
  Copilot can read each part in one step. Before, it was in one long file, and Copilot could stop after
  the first piece and miss the other new files.
- One new file is never divided, so a new file with more text than that has a larger part of its own.

## What's Changed
* [#297] Export the history of #297 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/353
* [#351] Ask Node, not a process number, if a program has ended by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/355
* [#351] Export the history of #351 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/356
* [#298] Split the text of new files into parts Copilot can read by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/357


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.54...v1.0.55
