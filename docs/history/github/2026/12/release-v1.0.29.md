---
kind: "release"
id: 496126196
tag: "v1.0.29"
name: "v1.0.29"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-24T13:01:10Z"
published_at: "2026-12-24T13:05:30Z"
target: "eb042c652a90a7e661d62bcbc2eb81457f0edc87"
tag_commit: "eb042c652a90a7e661d62bcbc2eb81457f0edc87"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.29"
---

# Release v1.0.29

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-24T13:05:30Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.29

- `/copilot:cancel` and the end of a Claude session no longer stop another program. Before, when a
  job's companion was killed, the job kept its process id. If the system gave that id to another
  program, a later cancel or the end of the session stopped that program and all that it started.
  Now the plugin checks that the process still belongs to the job. Cancel says when it does not.
- This also covers jobs that an older version saved. If the plugin cannot check a process, it does
  not stop it. The job keeps the process id, and you can run the cancel again. For a job that an older
  version had already cancelled, the plugin can often not tell. Cancel then names the process id, so
  that you can look at the process and end it by hand.
- A state lock whose owner has ended is now freed also when another program has the owner's process
  id. Before, each job command failed until that program ended.

## What's Changed
* [#215] Export the history of #215 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/262
* [#103] Tell a stopped process from a new one with the same pid by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/263
* [#103] Export the history of #103 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/264
* [#114] Stop only processes that still belong to the job by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/265


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.28...v1.0.29
