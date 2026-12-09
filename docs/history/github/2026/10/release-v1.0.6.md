---
kind: "release"
id: 410920090
tag: "v1.0.6"
name: "v1.0.6"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-12T19:06:26Z"
published_at: "2026-10-12T19:06:42Z"
target: "c2552e6d91016204d4927add83d1b665ca63456f"
tag_commit: "c2552e6d91016204d4927add83d1b665ca63456f"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.6"
---

# Release v1.0.6

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-12T19:06:42Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.6

- `/copilot:adversarial-review` asks Copilot for its JSON as plain text in the final message, not
  through a tool. Before, Copilot sometimes called a tool named `json`, and the review stopped with
  no verdict.
- A review whose last Copilot turn has no answer now says so. Before, it showed an earlier message,
  such as "Need to check what setup prints.", as the answer.


## What's Changed
* [#34] Get a verdict when a Copilot review ends without valid JSON by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/42


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.5...v1.0.6
