---
kind: "release"
id: 413079803
tag: "v1.0.14"
name: "v1.0.14"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-14T18:57:54Z"
published_at: "2026-10-14T19:03:57Z"
target: "6d4e36b4b82ef3f7a5528e42a5955649fb09b2f2"
tag_commit: "6d4e36b4b82ef3f7a5528e42a5955649fb09b2f2"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.14"
---

# Release v1.0.14

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-14T19:03:57Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.14

- On Windows, when a Claude session ends, a slow or stuck `taskkill` can no longer make the hook
  pass its 5-second limit. Each `taskkill` now ends by the hook's deadline. A job whose stop did not
  finish in time keeps its process ids, so you can run `/copilot:cancel <job id>` again.
- On Windows, `/copilot:cancel` gives up on a `taskkill` that takes more than 5 seconds and says
  that the stop failed, so you can run it again. Before, it could wait with no end. The stop of
  Copilot after a run has the same 5-second limit.


## What's Changed
* [#76] Keep the SessionEnd hook inside its timeout when taskkill is slow by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/77


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.13...v1.0.14
