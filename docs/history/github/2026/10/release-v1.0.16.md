---
kind: "release"
id: 418251935
tag: "v1.0.16"
name: "v1.0.16"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-20T09:55:34Z"
published_at: "2026-10-20T10:02:11Z"
target: "24510281d4c8faee74b0d1215d90d9de3401fa00"
tag_commit: "24510281d4c8faee74b0d1215d90d9de3401fa00"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.16"
---

# Release v1.0.16

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-20T10:02:11Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.16

- `/copilot:adversarial-review` now reads Copilot's verdict when Copilot writes a line of text
  before or after its one fenced JSON block. Before, the review failed with "Copilot did not return
  valid structured JSON". An answer with two fenced blocks still fails.


## What's Changed
* [#99] Run stoppable background calls with exec by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/100
* [#95] Keep a record of rejected findings in the review round by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/101
* [#78] Read the review verdict when Copilot writes text around the JSON by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/102


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.15...v1.0.16
