---
kind: "release"
id: 507017238
tag: "v1.0.74"
name: "v1.0.74"
draft: false
prerelease: false
author: "tmathura"
created_at: "2027-01-01T23:14:46Z"
published_at: "2027-01-01T23:22:32Z"
target: "1c04fbfa0df51544d0a633dd0debc336ec8bdb9b"
tag_commit: "1c04fbfa0df51544d0a633dd0debc336ec8bdb9b"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.74"
---

# Release v1.0.74

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2027-01-01T23:22:32Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.74

- When the review gate cannot stop its review, for example at its time limit, its hook now ends right after its answer.
  Before, Claude could wait for the hook until its 15-minute limit.

## What's Changed
* [#508] Export the history of #508 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/534
* [#528] Keep time-limited tests from failing on a slow computer by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/535
* [#528] Export the history of #528 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/536
* [#529] Show how the commands of a failed test ended by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/537
* [#529] Export the history of #529 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/538
* [#527] End the gate hook when its review cannot be stopped by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/539


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.73...v1.0.74
