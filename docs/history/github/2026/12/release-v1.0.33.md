---
kind: "release"
id: 497301577
tag: "v1.0.33"
name: "v1.0.33"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-25T12:23:37Z"
published_at: "2026-12-25T12:27:28Z"
target: "de72f5462689df6480026faa013abae7ac701eb8"
tag_commit: "de72f5462689df6480026faa013abae7ac701eb8"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.33"
---

# Release v1.0.33

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-25T12:27:28Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.33

- The focus text of `/copilot:adversarial-review` now reaches Copilot as you typed it. Before, the plugin
  removed backslashes and quotes and joined the lines, so `C:\repo\x` became `C:repox` and `it's` became
  `its`.
- Options must come before the text. The first word that is not an option of the command starts the text,
  so options after it are text too. For example, `/copilot:adversarial-review check auth --base main` no
  longer uses `main` as the base: write `--base main check auth`. The same holds for `/copilot:rescue`.
- Quotes around the focus text now stay in it.
- A backslash in an option value now stays, for example in `--cwd ".\worktrees\qa"`, when it stands
  before a letter, a digit, `_`, `.` or `-`, or at the end of the text.

## What's Changed
* [#115] Export the history of #115 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/276
* [#111] Keep focus text and one-string prompts unchanged by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/278


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.32...v1.0.33
