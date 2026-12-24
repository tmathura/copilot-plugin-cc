---
kind: "release"
id: 495500424
tag: "v1.0.28"
name: "v1.0.28"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-24T01:56:39Z"
published_at: "2026-12-24T02:00:41Z"
target: "0a37994335b285537380a7bc075c8478bfe6474d"
tag_commit: "0a37994335b285537380a7bc075c8478bfe6474d"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.28"
---

# Release v1.0.28

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-24T02:00:41Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.28

- Reviews and read-only tasks no longer stop when Copilot searches text under the name `rg`. Before,
  the run ended with "Copilot started the tool "rg", which a read-only run does not allow", and its
  answer was lost. Copilot uses this name for its search tool with some models.
- Security: a read-only run no longer passes the variable `RIPGREP_CONFIG_PATH` to Copilot. So a
  ripgrep config file cannot make a text search run a program. The other settings in that file, such
  as extra ignore rules, no longer apply to these searches either. A `--write` task still gets the
  variable.

## What's Changed
* [#227] Export the history of #227 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/257
* [#258] Build the spec review page once, just before each push by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/259
* [#258] Export the history of #258 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/260
* [#215] Let read-only Copilot runs use the search tool named rg by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/261


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.27...v1.0.28
