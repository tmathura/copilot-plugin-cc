---
kind: "issue"
number: 34
title: "Get a verdict when a Copilot review ends without valid JSON"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-11T22:05:31Z"
updated_at: "2026-10-13T19:51:06Z"
closed_at: "2026-10-12T19:06:27Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/34"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,42]
---

# Issue #34: Get a verdict when a Copilot review ends without valid JSON

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-11T22:05:31Z, https://github.com/tmathura/copilot-plugin-cc/issues/34

## Problem

`/copilot:adversarial-review` sometimes ends with "Copilot did not return valid structured JSON" and no verdict. Codex makes its answer follow the review schema. Copilot has no such control: the plugin only asks for JSON in `plugins/copilot/prompts/adversarial-review.md` ("Return only valid JSON matching the provided schema.") and checks the answer afterwards in `copilot-companion.mjs`.

Two runs on 2026-10-11 (Copilot plugin 1.0.1, Windows, branch review of PR #32) ended this way:

1. The last turn had no assistant message. The plugin keeps the last non-empty message (`assistant.message` in `scripts/lib/copilot.mjs`), so it showed an earlier one, "Need to check what setup prints.", as the raw output. The reasoning said Copilot would approve.
2. Copilot called a tool named `json` to return its answer. The read-only guard stopped the run: `Copilot started the tool "json", which a read-only run does not allow. The run was stopped.` The words "the provided schema" may make Copilot think a tool exists for this.

Both runs found no problems, but the user gets no verdict.

## Expected behaviour

A review that Copilot finishes gives a verdict, or a clear error that says why it could not.

## Solution requirements

- First, collect more examples: how often it happens, and in which form (no final message, a tool call, or other text).
- Then pick the smallest fix. Possible fixes:
  - Change the prompt to ask for the JSON as plain text in the final message, with no tool call.
  - When the answer is not valid JSON, ask the same Copilot session once more for only the JSON.
- Either fix changes a prompt or a flow copied from upstream, so add it to "Differences from the Codex plugin" in the README.
- Add tests with the fake Copilot CLI for each form that the fix handles.
- A change under `plugins/copilot/` is a patch release with a `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] The issue records the examples collected and the fix chosen.
- [ ] A review where Copilot ends with no final message, or calls a `json` tool, gives a verdict or a clear error.
- [ ] Tests cover each case that the fix handles; `npm test` passes.
- [ ] The README differences list and `CHANGELOG.md` are updated.

Bug notes: .specify/bugs/034-verdict-without-valid-json/

***

**Comment** by `tmathura`, 2026-10-12T18:47:14Z, https://github.com/tmathura/copilot-plugin-cc/issues/34#issuecomment-6130502137

## Examples collected (2026-10-12)

The overnight ticket run used `/copilot:adversarial-review` (plugin 1.0.1, Copilot CLI 1.0.95, Windows) as a reviewer for #26, #33, #17, #28 and #18. These are the runs that ended without a verdict:

| # | Run | Form | Detail |
| --- | --- | --- | --- |
| 1 | #26 branch review | tool call `bash` | The focus text named `gh issue view 26`, so Copilot tried to run it. The read-only guard stopped the run. |
| 2 | #26 PR fix review (working tree) | answer not an object | "The JSON does not match the review schema: The review output must be of type object." The reasoning said "approve". |
| 3 | #33 branch review | tool call `_` | `Copilot started the tool "_"` |
| 4 | #33 branch review, rerun | tool call `json` | `Copilot started the tool "json"`. The reasoning said it would report one finding. |

With the original prompt ("Return only valid JSON matching the provided schema."), 4 of 7 runs had no verdict, plus the 2 runs in the issue text (no final message, and a `json` tool call).

After that, the focus text of every Copilot review got one more line: "Return your answer as JSON text in your final message; do not call any tool to return it." With it, 9 of 9 runs gave a valid verdict (#33 twice, #17, #28 three times, #18 three times). The "no final message" form did not appear again.

## Fix chosen

1. Change the prompt (the first fix in the issue). It now asks for the JSON as plain text in the final message, refers to `<output_schema>` instead of "the provided schema", and says not to call a tool for it or end without that message.
2. Use only the answer from Copilot's last turn. If the last turn has no message, the review fails with "Copilot ended its last turn without an answer, so the review has no verdict. Run the review again." It no longer shows an earlier message such as "Need to check what setup prints." as the answer.

A `json` tool call that still happens stops the run with the clear error that already exists: `Copilot started the tool "json", which a read-only run does not allow. The run was stopped.` The second fix in the issue (ask the same session again for only the JSON) is not needed for now: the prompt change alone removed the failures in tonight's runs.
