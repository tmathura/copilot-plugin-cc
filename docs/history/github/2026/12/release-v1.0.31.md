---
kind: "release"
id: 496816318
tag: "v1.0.31"
name: "v1.0.31"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-25T00:35:53Z"
published_at: "2026-12-25T01:49:55Z"
target: "d814688df741f3cc20fc5ea3996a363433480240"
tag_commit: "d814688df741f3cc20fc5ea3996a363433480240"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.31"
---

# Release v1.0.31

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-25T01:49:55Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.31

- Security: in reviews and read-only tasks, Copilot can no longer read the `.git` folder. Before, it
  could open `.git/config`, where a remote URL can hold a token, and quote it in its answer, which the
  plugin saves in the job files. Copilot now refuses such a read, and the run goes on.
- A `--write` task can still read `.git`.
- The rule goes by the name `.git`. It does not cover a bare repo or a git folder with another name.
- A read-only task from an older version that has already read `.git` can still quote it when you
  resume it. Start a new task instead.

## What's Changed
* [#159] Export the history of #159 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/269
* [#153] Keep Copilot's read tools out of the .git folder by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/270


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.30...v1.0.31
