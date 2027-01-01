---
kind: "release"
id: 506156249
tag: "v1.0.68"
name: "v1.0.68"
draft: false
prerelease: false
author: "tmathura"
created_at: "2027-01-01T05:14:49Z"
published_at: "2027-01-01T05:21:35Z"
target: "f41f8fb4ee0caf6ff1dbf999dfc33a27645ff532"
tag_commit: "f41f8fb4ee0caf6ff1dbf999dfc33a27645ff532"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.68"
---

# Release v1.0.68

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2027-01-01T05:21:35Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.68

- When `/copilot:review` fails, its report now first says that it failed, and then why. Before, the report started with
  the text that Copilot had sent up to then, so a failed review could look like a clean one. That text is still there,
  below the reason, under `Raw final message:`.
- The summary of such a job in `/copilot:status` now starts with `Review failed:` and gives the reason.
- The JSON output did not change.

## What's Changed
* [#505] Export the history of #505 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/515
* [#502] Say first that a review failed by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/516


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.67...v1.0.68
