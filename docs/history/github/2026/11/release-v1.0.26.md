---
kind: "release"
id: 439551189
tag: "v1.0.26"
name: "v1.0.26"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-11-09T19:28:40Z"
published_at: "2026-11-09T19:34:43Z"
target: "23adb5b5866d206cad037826c080a697a08070f4"
tag_commit: "23adb5b5866d206cad037826c080a697a08070f4"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.26"
---

# Release v1.0.26

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-11-09T19:34:43Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.26

- Setup, reviews and read-only tasks now find a `copilot login` whose token is in the system
  credential store on systems where Copilot finds it only through the account names in its own
  `config.json`, such as Linux with GNOME Keyring and Copilot CLI 1.0.105. Before, setup said
  "not logged in". Before each such run, the plugin copies the `host` and `login` of each
  logged-in account from your own Copilot folder into its own one, never a token, and removes them
  there after a logout.
- When Copilot is not logged in, the setup step about `COPILOT_GITHUB_TOKEN` now says when it
  applies: when `copilot login` asked to store the token in a plaintext config file.


## What's Changed
* [#156] Copy the logged-in account names into the plugin's Copilot folder by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/157


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.25...v1.0.26
