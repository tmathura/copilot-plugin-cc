---
kind: "release"
id: 506110712
tag: "v1.0.67"
name: "v1.0.67"
draft: false
prerelease: false
author: "tmathura"
created_at: "2027-01-01T04:00:03Z"
published_at: "2027-01-01T04:06:56Z"
target: "a669792826935def363c60d48f11a46935f1998a"
tag_commit: "a669792826935def363c60d48f11a46935f1998a"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.67"
---

# Release v1.0.67

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2027-01-01T04:06:56Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.67

- On Windows, `/copilot:cancel` or the end of a Claude session could very rarely leave a running job alone. The reason is
  that Windows can give a list of running things that misses one. Now the plugin looks a second time before it takes a job
  as ended.

## What's Changed
* [#504] Export the history of #504 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/513
* [#505] Look twice before a missing pipe means an ended process by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/514


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.66...v1.0.67
