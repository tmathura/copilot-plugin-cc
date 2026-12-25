---
kind: "release"
id: 497590088
tag: "v1.0.35"
name: "v1.0.35"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-25T18:04:37Z"
published_at: "2026-12-25T18:09:27Z"
target: "c9012ec9ee340475fa238d581c964c8058a90f65"
tag_commit: "c9012ec9ee340475fa238d581c964c8058a90f65"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.35"
---

# Release v1.0.35

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-25T18:09:27Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.35

- A run no longer fails when its job log cannot be written, for example on a full disk or when another
  program holds the file. The run goes on and gives its result.
- When a progress line cannot be written to the log, a run that shows its progress says so once, with the
  reason. The plugin still tries to write each later line.

## What's Changed
* [#219] Export the history of #219 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/285
* [#217] Keep a run going when its job log cannot be written by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/287


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.34...v1.0.35
