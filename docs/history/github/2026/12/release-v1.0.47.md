---
kind: "release"
id: 498418664
tag: "v1.0.47"
name: "v1.0.47"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-26T12:56:30Z"
published_at: "2026-12-26T13:01:04Z"
target: "c280c19678c079242f1b61e08f5a5eb242d2e971"
tag_commit: "c280c19678c079242f1b61e08f5a5eb242d2e971"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.47"
---

# Release v1.0.47

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-26T13:01:04Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.47

- The review gate now also stops a Copilot that still runs after its review job failed or was cancelled.
  Before, that Copilot ran on until you cancelled the job by hand. The block reason of a failed review then
  says that the process of the review no longer runs.
- The job keeps its status and its first error. When the gate cannot stop that Copilot either,
  `/copilot:cancel` can still stop it.

## What's Changed
* [#120] Export the history of #120 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/328
* [#98] Stop the Copilot that a gate job kept by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/329


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.46...v1.0.47
