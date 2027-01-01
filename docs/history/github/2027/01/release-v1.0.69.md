---
kind: "release"
id: 506249165
tag: "v1.0.69"
name: "v1.0.69"
draft: false
prerelease: false
author: "tmathura"
created_at: "2027-01-01T07:46:04Z"
published_at: "2027-01-01T07:51:43Z"
target: "8c555a577e282f8c7ef89fc45d6ebbfdcb3e5601"
tag_commit: "8c555a577e282f8c7ef89fc45d6ebbfdcb3e5601"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.69"
---

# Release v1.0.69

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2027-01-01T07:51:43Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.69

- When the plugin cannot read its job list, for example because the file is damaged, `/copilot:status`,
  `/copilot:result` and `/copilot:cancel` now say so. They name the file and the reason. Before, they said that there
  are no jobs, so a running job seemed to be gone.
- When the file is only in use by another program, the message now says not to delete it.
- `/copilot:rescue` now shows this message too, and then stops. Before, it first started its subagent, which then
  failed.
- A script that runs `status` with such a file now gets exit code 1 and the message. Before, it got an empty list.

## What's Changed
* [#518] Stop fixed times in two test files from failing a slow PC by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/519
* [#518] Export the history of #518 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/520
* [#507] Report a damaged job list instead of an empty one by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/521


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.68...v1.0.69
