---
kind: "release"
id: 498222281
tag: "v1.0.44"
name: "v1.0.44"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-26T08:55:39Z"
published_at: "2026-12-26T09:00:22Z"
target: "3b1cb6d617d8c03ae09039ff56100dae21b7b337"
tag_commit: "3b1cb6d617d8c03ae09039ff56100dae21b7b337"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.44"
---

# Release v1.0.44

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-26T09:00:22Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.44

- A review of a large change now keeps its result when its patch folder cannot be deleted, for example
  because another program on Windows has a file there open. Before, that error replaced the review.
- The job log names the folder that stays, because it holds the whole diff. The plugin tries to delete it
  again when it removes the job.
- When a run failed and its Copilot still runs, `/copilot:cancel` can now stop that Copilot also when the
  patch folder cannot be deleted.
- The review gate no longer blocks because a patch folder cannot be deleted. A later gate tries again.

## What's Changed
* [#221] Export the history of #221 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/321
* [#268] Keep the review when its patch folder cannot be removed by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/322


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.43...v1.0.44
