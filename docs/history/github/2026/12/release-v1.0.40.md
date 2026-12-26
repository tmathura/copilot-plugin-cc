---
kind: "release"
id: 498086490
tag: "v1.0.40"
name: "v1.0.40"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-26T05:38:51Z"
published_at: "2026-12-26T05:42:55Z"
target: "03763053d39539b05078173f6d92e2b3a91cd8ea"
tag_commit: "03763053d39539b05078173f6d92e2b3a91cd8ea"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.40"
---

# Release v1.0.40

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-26T05:42:55Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.40

- A folder outside git now has one job list, also when you open it by a link or by a short Windows name.
  Before, each name had its own list, so jobs seemed to be missing.
- A folder with a very long name can now run jobs. Before, the plugin could not make the folder for its job
  state. The readable part of that folder's name now has at most 64 characters.
- Jobs of an older version are kept. When there is only a list from a link or a short name, the plugin goes on
  with that list. When there is also a list from the real name, the plugin uses that one, also when it is empty. The
  other list stays on disk, but its jobs are not shown, its review gate setting does not count, and the end of a
  session does not stop its jobs. If you opened such a folder by both names: stop its running jobs before the
  update, and after it, look with `/copilot:setup` if the review gate is still on.

## What's Changed
* [#224] Export the history of #224 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/304
* [#247] Check the release tag again just before each publish by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/306
* [#247] Export the history of #247 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/307
* [#251] Push the release tag before the release is made by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/308
* [#251] Export the history of #251 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/309
* [#248] Hold the run while a release waits by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/310
* [#248] Export the history of #248 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/311
* [#225] Use one job list for a workspace opened by another name by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/312


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.39...v1.0.40
