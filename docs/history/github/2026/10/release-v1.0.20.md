---
kind: "release"
id: 425042916
tag: "v1.0.20"
name: "v1.0.20"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-27T04:36:53Z"
published_at: "2026-10-27T04:44:16Z"
target: "757e52bb3bcabed55e02aaf2c5c550d48dc1cacf"
tag_commit: "757e52bb3bcabed55e02aaf2c5c550d48dc1cacf"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.20"
---

# Release v1.0.20

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-27T04:44:16Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.20

- A process that was killed while it freed the state lock of an ended process no longer blocks every
  later change of the state. Before, each `/copilot:*` command, the SessionEnd hook and a job's last
  write failed with "... .reclaim belongs to process N, which is no longer running. Delete ... and
  retry" until the file was deleted by hand. The plugin now goes past such a file.
- When a change of the state times out because the lock's holder has ended, the message now says
  which process is freeing that lock ("Process N is freeing the lock of ended process M; retry when
  it finishes"), or "Process M has ended; retry". Before, it could say "Process M holds the lock",
  or advise deleting a file that a running process held.


## What's Changed
* [#117] Go past a reclaim lock whose owner is dead by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/145


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.19...v1.0.20
