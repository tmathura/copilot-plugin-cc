---
kind: "issue"
number: 225
title: "Use one job list for a workspace that is opened by another name"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T15:29:53Z"
updated_at: "2026-12-26T05:38:53Z"
closed_at: "2026-12-26T05:38:53Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/225"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,49]
---

# Issue #225: Use one job list for a workspace that is opened by another name

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-22T15:29:53Z, https://github.com/tmathura/copilot-plugin-cc/issues/225

## Problem

`resolveStateDir` (`plugins/copilot/scripts/lib/state.mjs:64`) takes the hash from the real path, but the readable part of the folder name from the path as given. For a folder outside git, a link or a short Windows name then gives a second state folder, so jobs seem to be missing.

Reproduced on 2026-12-22: the folder `real` and a junction `alias` to it give `real-40ee6fc957a839e1` and `alias-40ee6fc957a839e1`.

The readable part also has no length limit. With a workspace folder name of about 239 characters or more, the system refuses the state folder.

Found while the same code was ported in tmathura/antigravity-plugin-cc (PR #14), where it is fixed. The code here is unchanged since `5fef77a` (version 1.0.26).

## Expected behaviour

One workspace has one state folder, whatever name it is opened by. A very long folder name works.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Take the readable part from the real path too, and limit its length.
- Existing installs can have a state folder with the old name. Decide what happens to those jobs, and say so in the changelog.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A test proves that a link and its target use the same state folder.
- [ ] A test proves that a folder name of 250 characters works.
- [ ] Jobs of an older version are kept, or the changelog says why not.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: the readable part comes from the real path and has a length limit of 64 characters; a test with a link and a test with a name of 250 characters.
- They differ on the jobs of an older version. Codex leaves them behind and says so in the changelog. Copilot merges the folders. The merged plan does neither: when the new folder does not exist, an old folder with the same hash is used as it is. So no job is lost, and nothing is moved.
- Taken from the plan review: the folder is chosen once for each process, so an update cannot change folders halfway (Codex, Copilot); the old folder of the real name comes before one with a link name (Codex); clear rules for a missing `state` folder, for an error of the list, and for links (Codex, Copilot).
- Not taken: another version number (Codex, Copilot): 1.0.39 is for #224, which comes first.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/225-one-job-list-per-workspace/
