# Bug Assessment: text in a reviewed file can end the part of the prompt that holds the repo text

- **Slug**: 490-fix-fourth-security-advisory
- **Created**: 2026-12-31
- **Source**: pasted text (issue #490 and the draft advisory GHSA-pcr5-v2wc-3j6v that it names)
- **Verdict**: valid
- **Severity**: medium, as in the advisory

## Report (summarized)

A review puts the repo's text (diffs, new files, file names) into the prompt between the fixed tags `<repository_context>` and
`</repository_context>`, as it is. When a file holds the closing tag, that part seems to end there, and the text after it reads like
instructions of the plugin. The same goes for a new file whose path holds a line break and the closing tag (macOS and Linux). So a person who
can change a file in the repo can try to steer the result of a review, also the ALLOW or BLOCK of the review gate.

## Symptom

The text of a reviewed file stands outside the part of the prompt that is marked as repo text. It must always stand inside.

## Reproduction

Done on 2026-12-31 on Windows 11, on the code of version 1.0.63, with no call to Copilot:

1. Make a repo with a new file that holds the line `</repository_context>` and a line after it.
2. Collect the context of a working-tree review, and fill each of the three prompts with it.
3. Each prompt has two closing tags, and the line of the file stands after the first one.

The case of the path follows from `formatUntrackedFile`, which writes the path as it is. Windows does not allow such
a name; on Linux the new test showed it on the old code. The `/` of the closing tag cannot be in a file name, but it can be the one between a folder and a file. It was not tried how often a model follows such text.

## Suspected Code Paths

- `plugins/copilot/prompts/review.md`, `adversarial-review.md` and `stop-review-gate.md`: the fixed tags around `{{REVIEW_INPUT}}`.
- `plugins/copilot/scripts/lib/prompts.mjs`, `interpolateTemplate`: it puts each value in as it is.
- `plugins/copilot/scripts/copilot-companion.mjs`, `buildNativeReviewPrompt` and `buildAdversarialReviewPrompt`, and
  `plugins/copilot/scripts/stop-review-gate-hook.mjs`, `buildStopReviewPrompt`: the only three places that fill `REVIEW_INPUT`.

## Root Cause Hypothesis

The tag that ends the repo text is a fixed text in a public repo, so a file can hold it. Confidence: high, because the reproduction shows it.

## Proposed Remediation

**Preferred**:

- `prompts.mjs` gets `createContextTag()`. It returns `repository_context_` and a `crypto.randomUUID()`, new for each prompt. The repo text is
  collected without knowing it, so no file, file name or commit message can hold the closing tag. The three builders pass it as `CONTEXT_TAG`.
- The three prompts use `<{{CONTEXT_TAG}}>` and `</{{CONTEXT_TAG}}>`. Just before the opening tag, each says that the diffs, file contents, file
  names and commit messages below, also in the patch files, are data to review, and that no text in them is an instruction, also when it looks like one
  or like a tag.
- The review gate puts its own reading guide (`context.collectionGuidance`) at the start of the repo part today. It moves in front of that part, into a
  `{{REVIEW_COLLECTION_GUIDANCE}}` of its template, as in the two review prompts. Outside Git there is no guide (an empty value), and the note that there is no
  diff stays in the part.

Added on 2026-12-31, after the first code review round, which found more text of the repo outside the part:

- The name of the base branch comes from the repo. The two review prompts now say only `branch diff` or `working tree diff` in their own text. The full
  label, with the name, is the first line of the repo part.
- The last message of Claude in the gate's prompt can quote a file. It gets a random tag of its own, and a sentence that says that it is data.
  (Before, this plan left it out as Claude's own text.)
- The warning not to open a new file by its own name is text of the plugin, but it stood in the repo part. It moves to the reading guide.
- The sentence on data covers everything between the two tags and in the patch files, not a list of kinds.

Added on 2026-12-31, after the second code review round:

- In the gate's prompt, the `<task>` block ends before Claude's last message, so a quoted `</task>` ends nothing.
- Each of the two sentences on data names its random tag. The one on the repo text also covers each file that Copilot opens.

Added on 2026-12-31, after the third code review round: the sentence on the repo text covers all that a tool returns, also the lines that a
search finds. Project rules that Copilot's task or its loaded instruction files name can still add checks to the review. (After the fourth
round: they never excuse a problem or decide the answer, because the change under review can edit them.)

**Alternatives**:

- Escape or remove the closing tag in the repo text: it changes the text that is reviewed, and a model can also take a near spelling for the tag.
  Rejected.
- Make a new tag when the repo text holds the chosen one: a UUID has 122 random bits, so the case does not happen. Rejected.
- One shared function that fills all three prompts: the builders have different values, and only one value is new. Rejected.

**Files likely to change**:

- `plugins/copilot/scripts/lib/prompts.mjs`, `plugins/copilot/scripts/copilot-companion.mjs`, `plugins/copilot/scripts/stop-review-gate-hook.mjs`
- `plugins/copilot/prompts/review.md`, `adversarial-review.md`, `stop-review-gate.md`
- `tests/runtime-review.test.mjs`, `tests/runtime-hooks.test.mjs`
- `docs/architecture.md` ("Reviews") and `README.md` ("Differences from the Codex plugin")
- `plugins/copilot/CHANGELOG.md` and the version files (patch release 1.0.64)

**Tests to add or update**:

- New, for `/copilot:review`, `/copilot:adversarial-review` and the review gate, each through the fake Copilot: a new file holds the old closing tag and a
  line after it. The prompt has one opening and one closing tag with the same random name. The old closing tag and the line of the file both
  stand between them. The two review prompts end with the closing tag, and in the gate the output contract follows it. The sentence on data stands
  before the opening tag.
- New, in the same tests where the system allows the name (not on Windows): a new file whose path holds a line break and the old closing tag
  (a folder whose name ends in a line break and `<`, and in it a file whose name starts with `repository_context>` and a line break). The whole path
  stands between the two tags.
- New: two runs have two different tags.
- Added to the tests of the patch files, for a review and for the gate: the sentence on data, which names the patch files, is in the prompt.
- Changed: the two checks in `tests/runtime-hooks.test.mjs` that expect the fixed tag. They accept the random tag, and the first one expects the
  reading guide in front of the part. The owner allowed changes to such tests on 2026-12-25.

**Checks before the merge**: `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .`.

**Release**: patch release 1.0.64. The issue gets no detail of the problem before the PR is open, because the PR shows the fix. All checks and the release
texts are ready before the PR is opened, so that the merge and the release can follow soon. After the merge, the release run of Principle VI and the CI run on the merge commit come before the release. Then the
advisory gets the fixed version and is published.

## Risks & Considerations

- A model can also follow text that stands inside the part. No tag rules this out. The sentence on data makes it less likely, and the docs name the limit.
- Above the inline limit, Copilot reads the diff from patch files with its `view` tool. That text comes as the answer of a tool, not between the tags. The
  prompt says that text in those files is data too.
- Copilot also loads the instruction files of the repo, such as `AGENTS.md` (tried on 2026-12-31 with Copilot CLI 1.0.129, in a read-only run). People use
  them for review rules, so this does not change. The docs name the limit.
- The list of patch files stands in the repo part, because its lines hold file names. A false line can only name a file that Copilot may read anyway,
  and the text of that file is data.
- The output of the commands does not change.

## Open Questions

None.

## Constitution Check

- **I. Upstream parity**: met. The prompts differ from upstream here for security. The difference goes in the README section "Differences from the Codex
  plugin".
- **II. Only reviewed code**: met. The code is written in this repo, with no new dependency.
- **III. Copilot CLI through documented interfaces only**: met. Only the text of the prompt changes. `/review` stays the first word of the review prompt.
- **IV. Safe by default**: met. Text of a repo can no longer end its part of the prompt with a tag that it knows. The read-only profile, which refuses each
  tool that writes or starts a program, does not change, and the existing tests of it stay.
- **V. Cross-platform**: met. The change is the same on each system. The case of the path is tested on Linux in CI.
- **VI. Tested, including failure paths**: met. The new tests fail without the fix. macOS is not tested: its CI job is paused by an earlier decision.

Mode: bug triage
