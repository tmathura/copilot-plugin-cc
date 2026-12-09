---
kind: "release"
id: 424996808
tag: "v1.0.19"
name: "v1.0.19"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-26T23:48:40Z"
published_at: "2026-10-27T03:12:42Z"
target: "48df75f20e39a6888637061a7e3dcd21fddfd7cc"
tag_commit: "48df75f20e39a6888637061a7e3dcd21fddfd7cc"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.19"
---

# Release v1.0.19

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-27T03:12:42Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.19

- A review or task no longer fails with "Failed to parse Copilot JSON output" when Copilot reads,
  quotes or writes text that holds a line separator (U+2028) or a paragraph separator (U+2029),
  for example text copied from a web page or a Word document.


## What's Changed
* [#141] Read the workflow rules after a summary and check rejected entries by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/142
* [#140] Report a dropped Copilot review request in the poll by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/143
* [#107] Split Copilot JSON events at LF only by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/144


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.18...v1.0.19
