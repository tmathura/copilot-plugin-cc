---
kind: "release"
id: 498667436
tag: "v1.0.50"
name: "v1.0.50"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-26T17:17:10Z"
published_at: "2026-12-26T17:22:09Z"
target: "7ff5f66eb2ce5e6aef9e92e4cc27b6485677b69e"
tag_commit: "7ff5f66eb2ce5e6aef9e92e4cc27b6485677b69e"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.50"
---

# Release v1.0.50

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-26T17:22:09Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.50

- Security: a branch review no longer starts the program that the git config of the reviewed repo names to
  check commit signatures. Before, a repo with `log.showSignature=true` and its own `gpg.program` could run
  its own program with your rights when you started a review. The commit list of a review now never shows
  signature checks, also when your own git config turns them on.

## What's Changed
* [#218] Export the history of #218 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/334
* [#335] Start no signature program in a branch review by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/336


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.49...v1.0.50
