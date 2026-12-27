---
kind: "release"
id: 499204603
tag: "v1.0.59"
name: "v1.0.59"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-27T05:10:53Z"
published_at: "2026-12-27T05:16:42Z"
target: "804f4eadbf1ff56e2a6d6a0240d321aa03237e5c"
tag_commit: "804f4eadbf1ff56e2a6d6a0240d321aa03237e5c"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.59"
---

# Release v1.0.59

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-27T05:16:42Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.59

- When a file of an old job cannot be deleted, for example because another program has it open on Windows,
  the plugin now tries again later until the file is gone. Before, the file stayed for good, and it can hold
  your request, Copilot's answer or your code.
- Files stay when an older version already removed their job. They also stay when an older version, for
  example in a session that is still open, saves the job list after a failed delete. You can delete these files
  by hand.

## What's Changed
* [#119] Export the history of #119 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/364
* [#226] Delete the files of a removed job later when they are in use by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/365


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.58...v1.0.59
