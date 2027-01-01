---
kind: "release"
id: 506419756
tag: "v1.0.71"
name: "v1.0.71"
draft: false
prerelease: false
author: "tmathura"
created_at: "2027-01-01T11:34:01Z"
published_at: "2027-01-01T11:47:38Z"
target: "2e57a2c21f1c3f16514d5b2d12640e04d0c3caf1"
tag_commit: "2e57a2c21f1c3f16514d5b2d12640e04d0c3caf1"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.71"
---

# Release v1.0.71

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2027-01-01T11:47:38Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.71

- On a busy Windows computer, `taskkill`, the Windows command that stops a process, can need more than 5 seconds. The
  plugin now gives it up to 12 seconds, so that a slow stop that works does not count as failed. The clean-up at the
  end of a Claude session keeps its own, shorter limit.
- The review gate now ends its review 20 seconds earlier, after 13 minutes and 40 seconds, so that its stops still fit
  in its time.

## What's Changed
* [#517] Export the history of #517 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/525
* [#506] Give a slow taskkill more time on Windows by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/526


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.70...v1.0.71
