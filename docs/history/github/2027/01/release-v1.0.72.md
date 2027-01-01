---
kind: "release"
id: 506481736
tag: "v1.0.72"
name: "v1.0.72"
draft: false
prerelease: false
author: "tmathura"
created_at: "2027-01-01T12:55:16Z"
published_at: "2027-01-01T13:03:52Z"
target: "9f1992dd131f0fa646899482198ed60cf56f9334"
tag_commit: "9f1992dd131f0fa646899482198ed60cf56f9334"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.72"
---

# Release v1.0.72

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2027-01-01T13:03:52Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.72

- When a task or a review ends with an error, for example because the Copilot CLI is too old, its summary in
  `/copilot:status` now says that it failed, and why. Before, it was the text of the request, or the name of the review.
- When Copilot could not be stopped, the summary names that process.
- What the command itself prints did not change.

## What's Changed
* [#506] Export the history of #506 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/530
* [#524] Name the error in the summary of a job that ended with an error by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/531


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.71...v1.0.72
