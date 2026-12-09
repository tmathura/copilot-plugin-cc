---
kind: "release"
id: 410902292
tag: "v1.0.5"
name: "v1.0.5"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-12T18:41:17Z"
published_at: "2026-10-12T18:41:33Z"
target: "839df3a6db1cfbe7a54e1cb054cc3146deceb725"
tag_commit: "839df3a6db1cfbe7a54e1cb054cc3146deceb725"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.5"
---

# Release v1.0.5

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-12T18:41:33Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.5

- `/copilot:result <job id>` with the full id of a queued or running job says that the job is still
  queued or running. Before, it could show the result of another job whose id starts with the same
  text, or say that no job was found.


## What's Changed
* [#18] Match an explicit result reference against all jobs first by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/41


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.4...v1.0.5
