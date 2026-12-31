---
kind: "issue"
number: 163
title: "Fill the history record from what is left on the first PC"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-11-15T00:28:57Z"
updated_at: "2026-12-31T16:10:06Z"
closed_at: "2026-12-31T16:09:21Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/163"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Sensitive information","Plan comparison"]
body_text: true
body_lines: [10,89]
---

# Issue #163: Fill the history record from what is left on the first PC

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-11-15T00:28:57Z, https://github.com/tmathura/copilot-plugin-cc/issues/163

## Problem

#162 backfills the history of each change from what git and GitHub hold. Some facts are in neither. They exist only on the PC that did most of the work on this repo, in Claude Code's own folder for the project (`~/.claude/projects/<project>/`):

- the memory files (`memory/`): short notes on how the owner wants the work done, corrections the owner gave, and pointers to resources;
- the session transcripts (`*.jsonl`): the full text of each chat. Only they hold an idea that was dropped in chat, and the reason, when no ticket recorded it. Example: on 2026-11-15, the choice to use the PR body and a decisions file, not a hand-written devlog file, was made in chat before #162 recorded it.

Neither is in git, and neither reaches another machine. On a second PC the memory folder for this project is empty. Claude Code can also remove old transcripts after a time, so this source gets smaller. On 2026-12-31 the oldest transcript left on the first PC is from 2026-11-16. The ones from before that date are gone. The prompt history of Claude Code (`~/.claude/history.jsonl`) still goes back to 2026-10-11, but it holds only what the owner typed, not the answers.

After #162, the record marks each fact it could not find as "not recorded" and lists those gaps.

Depends on #162

## Expected behaviour

The facts that the first PC still holds are in the repo: each gap of #162 that a source left there can fill is filled, each decision that had no ticket has an entry, and each memory note that is still true is in the project guidance. Nothing secret or private is copied.

## Solution requirements

- Run this ticket on the PC that did the original work. First check that the prompt history there holds prompts for this repo from before 2026-11-13. If it does not, stop and report: this is the wrong machine. Missing transcripts from before that date are expected and do not stop the ticket.
- Use the sources that are left: the memory files, the prompt history, and the transcripts that still exist when the ticket runs. Take only the prompts and transcripts of this repo.
- Memory: read each memory file. Check that it is still true against the current files. Move a note that still applies into `CLAUDE.md` or the doc it belongs to. Do not copy a note that the repo already states.
- Gaps: take the list of "not recorded" facts from `docs/history/gaps.md`. On 2026-12-31 it has four, all from October tickets: #26, #51, #64 and #66. For each one, search the prompt history, the memory files and any transcript of that ticket that is left. A transcript names its branch and its dates, so the sessions of ticket `<n>` are those on the branch `<type>/<n>-<slug>`. Fill the fact in the entry of that ticket, in the field #162 gave it. When no source that is left gives the fact, the field stays "not recorded", and the PR says that the transcripts are gone.
- Decisions with no ticket: search the transcripts and the prompt history for an idea that was proposed and dropped, a choice between options, and a limit the owner set, where no issue, PR, spec or bug note records it. Write each as a decision record (ADR), one file in `docs/decisions/`, in the template #162 chose, with the date of the session. Then bring the index up to date as #162 says.
- Mark each added fact with its source, "session transcript", "prompt history" or "memory", and the date. Do not change a fact that #162 took from git or GitHub. If a source disagrees with it, keep both and say so.
- Write each entry in your own words, short. Never paste transcript text, prompt text, tool output or a file that was pasted into a chat.
- Check each added line for a token, password, signed URL, email address or other private detail before the commit (constitution, Principle IV). The transcripts and the prompt history hold everything that was typed or pasted, so check with more care than for the GitHub sources.
- Do not commit a transcript, the prompt history or a memory file, and do not copy them to another machine.
- Keep guesses apart from facts. A reason that the source does not state stays "not recorded".
- Say in the PR how many gaps were filled, how many stay open, the dates that the transcripts cover, and which sessions could not be read.
- Do not change a file under `plugins/copilot/` or `.claude-plugin/marketplace.json` (this is not a release).

## Acceptance criteria

- [x] The PR says that the first PC ran the ticket (not its name), how many transcripts, prompts and memory files it read, and the dates they cover.
- [x] Each memory note is in the project guidance, or the PR says why it was left out (not true any more, already stated, or private).
- [x] Each "not recorded" gap from #162 is filled with its source, or is listed in the PR as still open, with the reason.
- [x] Each decision with no ticket that the search found has an entry with its date and its source.
- [x] No entry holds pasted transcript or prompt text, and a check finds no token, password, signed URL or private detail.
- [x] No transcript, prompt history or memory file is in the commit.
- [x] `npm run build`, `npm test`, `npm run check-version` and `claude plugin validate .` pass.

## Sensitive information

The repo is public, and git keeps each commit for good. A session transcript holds everything that was typed, pasted or printed by a tool, so it is the source with the highest risk. The prompt history also holds everything that was typed, and it covers other projects too. This section is a hard rule for the whole ticket. It uses the rule and the patterns that #162 put in the repo.

What counts:

- secrets: a password, an API key, a token (GitHub, Copilot, OpenAI, Anthropic, a cloud provider), a private key, a connection string, a signed URL, a session cookie, a value from an `.env` file;
- private details: an email address, a phone number, a home folder path that holds a user name, a machine name, and a name or data of an employer, a customer or another project.

The rule:

- Check each added line before each commit, with the pattern search from #162 and a read of the text, because a plain password matches no pattern.
- A find stops the commit and the push. Replace the value with `[removed: <kind>]`, then check again.
- Never print a found value: not in chat, a commit message, a PR, an issue or a log. Report only its kind and where it was.
- Tell the owner about every find, in a transcript, the prompt history, a memory file or the text this ticket writes. No find is fixed in silence.
  - How: keep a list of finds in a file outside the repo (the scratchpad). For each find give the kind and the exact place (the session file and its date, the date of the prompt, or the memory file). Never give the value. Show the full list in chat at the end of the run.
  - A secret (the first group above) stays on that PC and is not copied. It may still be in use, so tell the owner at once, with a notification if the session can send one, so that the owner can revoke it. The run can go on, because these sources are not public.
  - The PR and the issue get only the number of finds by kind, and the words "reported to the owner".
  - Do not edit or delete a transcript, the prompt history or a memory file. The owner decides that.
- Do not send transcript, prompt or memory text to an outside service. Read the files on that PC only.
- If GitHub push protection blocks a push, stop and report. Never bypass the block.

Add to the acceptance criteria:

- [ ] The PR says which checks ran on the added text and how many finds there were by kind, with no value and no place shown.
- [ ] The owner got the full list of finds in chat, with the kind and the exact place of each, or the words "no finds".

Scope change, 2026-12-31: the transcripts from before 2026-11-16 are gone, so the first check could never pass. The ticket now uses the sources that are left, adds the prompt history, and lets a gap stay open when no source can fill it.

## Plan comparison

- **Agree:** Codex, Copilot CLI and Claude all search the memory files, the prompt history and the transcripts that are left once and by hand, with no new tool in the repo. A gap is filled only where a source gives the fact, and each decision with no ticket gets a record. The built pages come from `npm run history -- build`.
- **Differ:** Codex and Copilot CLI had not read the local sources, so they could not say what the search gives. Claude read them first. Result: no source that is left gives the missing fact of #26, #51, #64 or #66, so the four fields stay "not recorded". Two decisions have no ticket. Three memory notes hold a rule that the repo does not state.
- **Taken from their plans:** a full list of what happened to each memory note, in the PR; and a second build that must change nothing.
- **Added by Claude:** the note line of the four entries says that the local sources were searched on 2026-12-31, so that nobody searches again.
- **Not done:** an importer for local files. It would run once, and it could copy private text.

Plan review: 1 round, Codex needs-attention, Copilot CLI needs-attention; exit: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-12-09T09:49:41Z, https://github.com/tmathura/copilot-plugin-cc/issues/163#issuecomment-7547050706

Duplicate of #162. This PC did the original work, so the work of this ticket is now Part 5 of #162, on the owner's request.

***

**Comment** by `tmathura`, 2026-12-21T21:10:30Z, https://github.com/tmathura/copilot-plugin-cc/issues/163#issuecomment-7926674838

Reopened: #162 merged in #212 without Part 5 (the transcripts and memory files), as the owner decided on #162. That part is this ticket's work.

***

**Comment** by `tmathura`, 2026-12-31T15:41:41Z, https://github.com/tmathura/copilot-plugin-cc/issues/163#issuecomment-8258505961

Plan review round 1 (2026-12-31): Codex needs-attention, 5 findings; Copilot CLI needs-attention, 4 findings

fixed: Codex: the plan leaves out the check of the first PC and the counts that the PR must give (the check was done before the plan and passed)

fixed: Copilot CLI: the plan leaves out the check of the first PC

fixed: Copilot CLI: the plan leaves out the counts that the PR must give

fixed: Codex: the plan does not say what happens after a find of sensitive text or a push that GitHub blocks

fixed: Copilot CLI: the plan does not say what happens after a find of sensitive text or a push that GitHub blocks

fixed: Codex: both decision records repeat what PRs already record; each one now holds only what no PR says, and names the PRs

fixed: Copilot CLI: the rules that come from memory notes have no source and date

fixed: Codex: the build and the check accept a decision record with a missing part, so each record is compared with the template by hand

rejected: Codex: the rule on follow-up work is stated already: wrong: only workflow-auto has it for the tickets that a run finds itself, and the memory note is about all tickets

loop ended: no finding changed a requirement or a contract
