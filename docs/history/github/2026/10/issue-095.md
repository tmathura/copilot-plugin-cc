---
kind: "issue"
number: 95
title: "Stop code-review from raising new points on each review round fix"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-19T21:25:42Z"
updated_at: "2026-10-20T06:00:18Z"
closed_at: "2026-10-20T06:00:18Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/95"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,35]
---

# Issue #95: Stop code-review from raising new points on each review round fix

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-19T21:25:42Z, https://github.com/tmathura/copilot-plugin-cc/issues/95

## Problem

In the Step 7 review round, `code-review` gets only a commit range (`<sha>^..HEAD` after the first round), so it does not see the findings that earlier rounds rejected. On PR #88 (#80), Codex approved every round and Copilot from round 3, but `code-review` raised new wording points on the same bug form field in rounds 3 to 9. The round 8 fix it asked for was wrong, and round 9 reversed it. The rules in REFERENCE.md "Checking review findings" (since #86) reject repeats, but they do not stop new small points on each small fix. #82 (PR #85) had the same pattern: new findings in 9 of 10 rounds.

## Expected behaviour

The review round ends in a few rounds once Codex and Copilot approve. A `code-review` finding that an earlier round already decided does not come back in new words.

## Solution requirements

- Give `code-review` the rejected findings of earlier rounds (with their reasons) as context, or limit its later rounds, for example to findings of a stated severity or to the lines the last round changed.
- Change only the workflow skills (`.claude/skills/workflow-*`) and REFERENCE.md. Do not edit the managed `code-review` skill.
- Keep the constitution rule that every finding is fixed or rejected with a reason.

## Acceptance criteria

- [ ] REFERENCE.md "Code review round" says how earlier rejected findings reach `code-review`, or how its later rounds are limited.
- [ ] `workflow-manual` Step 7 follows that rule.
- [ ] The PR names the round counts of the next ticket that uses the rule, or says it was not tried yet.


## Plan comparison

- **Agree:** Claude, Codex and Copilot find the same root cause: `code-review` keeps no state between rounds and sees only a commit range. Codex and Copilot both pass the earlier rejected findings, with their reasons, to `code-review` in later rounds, rebuilt from the round commit bodies so the list survives a resume. Every finding is still checked. Codex also notes that the text about the range claims too much. Taken.
- **Differ:** Copilot also limits later rounds to the lines the last round changed. Codex calls a severity limit the simpler option. Claude adds a severity limit from round 3 on: a finding that is wording only (its fix would change no fact, rule or step) is rejected with a standing reason. The comments on this issue show that new wording points on the latest fix, not repeats, keep the loop going. So the record alone would not stop the churn, and a changed-lines limit would not help either, because the new points were on exactly those lines.
- **Plan review (7 rounds):** a round that only rejects makes an empty commit, so its rejections stay in the branch; each rejection is one `rejected:` entry; the list is rebuilt from those commit bodies at the start of every round; the round number counts those commits; the docs check gets the list too. A test showed that `code-review` reads the inline list after the range and skips the listed points.

***

**Comment** by `tmathura`, 2026-10-19T23:57:52Z, https://github.com/tmathura/copilot-plugin-cc/issues/95#issuecomment-6280001218

More evidence from #60 (PR #96), a 3-file workflow change:

- Plan review: 7 rounds. Codex approved from round 4; Copilot raised new points each round, often repeats of points rejected before.
- Code review round: 5 rounds. Codex and Copilot approved in rounds 1, 2, 4 and 5. `code-review` raised 9, 6, 8, 7 and 6 findings. Each round's findings were about the sentence that the last round's fix had changed (the install failure rule). Round 4 ended it by removing the sentence instead of refining it.

***

**Comment** by `tmathura`, 2026-10-20T00:39:16Z, https://github.com/tmathura/copilot-plugin-cc/issues/95#issuecomment-6280554810

More evidence from #84 (PR #97), a small plugin fix with tests:

- Plan review: 3 rounds.
- Code review round: 6 rounds. Codex approved every round; Copilot approved rounds 1, 3, 5 and 6. `code-review` raised 9, 6, 4, 2, 5 and 0 findings. From round 2 on, nearly all of them were about notes and wording (comment line width, `fix.md` and `test.md` text), or repeated points rejected in earlier rounds with the same evidence.

***

**Comment** by `tmathura`, 2026-10-20T04:56:37Z, https://github.com/tmathura/copilot-plugin-cc/issues/95#issuecomment-6283720530

More evidence from #99 (PR #100), a 2-file workflow docs change:

- Plan review: 6 rounds. Code review round: 15 rounds. Codex approved every code review round.
- From round 5 on, nearly every `code-review` and Copilot finding was about how to word the one paragraph that says which shell forms a background call may use. Lists of forbidden forms always missed a case, and a closed list of allowed arguments was too strict for the real calls. Some rounds asked to add back what the round before had asked to remove (the forbidden-forms sentence: added in round 6, removed in 7, back in 8, removed in 9 and 14, asked back in 15).
- Copilot raised the same rejected point ("exec is unverified on Windows") in 8 rounds, with the same evidence each time.
