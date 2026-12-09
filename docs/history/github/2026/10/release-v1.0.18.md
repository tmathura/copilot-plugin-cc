---
kind: "release"
id: 424571782
tag: "v1.0.18"
name: "v1.0.18"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-26T17:37:58Z"
published_at: "2026-10-26T17:44:24Z"
target: "2309776b3fd670d67b59183b2506597464de0e43"
tag_commit: "2309776b3fd670d67b59183b2506597464de0e43"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.18"
---

# Release v1.0.18

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-26T17:44:24Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.18

- A review now gives Copilot the whole diff in its prompt up to 256 KB, whatever the number of
  changed files. Before, a change of more than 2 files went to one patch file, which Copilot could
  read only in parts.
- Above 256 KB, a review gives Copilot one patch file per changed file, with a list that gives
  each file's line count and the change it holds. This also holds for the review gate.


## What's Changed
* [#105] Add the spec review page to the ticket workflow by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/106
* [#108] Give Copilot reviews the whole diff of a large change by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/134


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.17...v1.0.18
