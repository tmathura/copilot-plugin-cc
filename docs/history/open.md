# Open issues and PRs

Built by `npm run history`. Do not edit. The state is that of the last export.

## Issues

- [#94 Handle Dependabot PRs as normal tickets](github/2026/10/issue-094.md) (`enhancement`)
- [#109 Tick the acceptance criteria when a ticket is done](github/2026/10/issue-109.md) (`enhancement`)
- [#121 Skip the symlink tests when the OS refuses to create a symlink](github/2026/10/issue-121.md) (`enhancement`)
- [#129 Correct the small mistakes the documentation review found](github/2026/10/issue-129.md) (`documentation`)
- [#131 Run claude plugin validate in CI](github/2026/10/issue-131.md) (`enhancement`)
- [#132 Say which scripts Principle V covers](github/2026/10/issue-132.md) (`documentation`)
- [#133 Add a whole-repo audit to the workflow at a fixed interval](github/2026/10/issue-133.md) (`enhancement`, `question`): waits for the owner
- [#135 Reject empty header values in the spec review page builder](github/2026/10/issue-135.md) (`bug`)
- [#136 Read the previous spec review page once when --out names the same file](github/2026/10/issue-136.md) (`enhancement`)
- [#137 Decide whether a page with an empty snapshot counts as a previous page](github/2026/10/issue-137.md) (`enhancement`, `question`): waits for the owner
- [#138 Say in the delta error which kind of previous page the builder found](github/2026/10/issue-138.md) (`bug`)
- [#139 Use contextlib.suppress for the temp file cleanup in the builder](github/2026/10/issue-139.md) (`enhancement`)
- [#163 Fill the history record from the first PC's memory and session transcripts](github/2026/11/issue-163.md) (`documentation`, `duplicate`)
- [#165 Add badges and a note on AI use to the README](github/2026/11/issue-165.md) (`documentation`)
- [#169 Let workflow-auto take an issue number with instructions from the owner](github/2026/11/issue-169.md) (`enhancement`)
- [#177 Read only the changed items in a history export](github/2026/12/issue-177.md) (`enhancement`)
- [#179 Do not stop every later round on one malformed rejected entry](github/2026/12/issue-179.md) (`enhancement`)
- [#180 Record the reviewer and the outcome of every review finding in the round commits](github/2026/12/issue-180.md) (`enhancement`)
- [#181 Keep every review record of a spec or bug folder in a review-rounds.md file](github/2026/12/issue-181.md) (`enhancement`)
- [#182 Add a command that counts review rounds and findings per reviewer](github/2026/12/issue-182.md) (`enhancement`)
- [#185 Read every review thread and every finding in a Copilot review body](github/2026/12/issue-185.md) (`enhancement`)
- [#186 Time the Copilot drop check of a re-trigger from the re-trigger itself](github/2026/12/issue-186.md) (`bug`)
- [#187 Keep polling for reviews through a short gh outage](github/2026/12/issue-187.md) (`enhancement`)
- [#190 Make workflow-pr look only for an open PR on the branch](github/2026/12/issue-190.md) (`bug`)
- [#191 Resume a ticket whose PR has merged, and stop on a closed issue](github/2026/12/issue-191.md) (`enhancement`)
- [#192 Find a ticket's remote branch on resume and catch up with it first](github/2026/12/issue-192.md) (`enhancement`)
- [#193 Give workflow-manual resume a table of where each ticket state resumes](github/2026/12/issue-193.md) (`enhancement`)
- [#194 Bound the CI wait before a merge, and rerun an unrelated failed job in a manual run](github/2026/12/issue-194.md) (`enhancement`)
- [#195 Deny pushes to main, force-pushes and edits of Spec Kit managed files in the shared settings](github/2026/12/issue-195.md) (`enhancement`)
- [#196 Let workflow-auto start from a new task text](github/2026/12/issue-196.md) (`enhancement`)
- [#197 Keep the owner's answer to a hold when a later resume reaches the same question](github/2026/12/issue-197.md) (`enhancement`)
- [#202 Allow a refactor that a change needs, and make code reuse a rule](github/2026/12/issue-202.md) (`documentation`)
- [#203 Build the spec review page as Markdown that GitHub shows](github/2026/12/issue-203.md) (`enhancement`)
- [#204 Colour the changed diagram boxes and add alert boxes to the spec review page](github/2026/12/issue-204.md) (`enhancement`)
- [#206 Give the spec and assessment reviews their own focus text, and have reviewers read large spec files directly](github/2026/12/issue-206.md) (`enhancement`)
- [#207 Ask the owner about open requirements, drift and scope-changing findings, and hold in workflow-auto](github/2026/12/issue-207.md) (`enhancement`)
- [#208 Add the reproducing test, the move to the spec flow and the test.md order to bug triage](github/2026/12/issue-208.md) (`enhancement`)
- [#209 Read the ticket's spec or bug notes at session start and after a summary](github/2026/12/issue-209.md) (`enhancement`)
- [#210 Run speckit-analyze until it is clean, and stop to ask after three passes](github/2026/12/issue-210.md) (`enhancement`)
- [#249 Resume a history export after a summary of the conversation](github/2026/12/issue-249.md) (`enhancement`)
- [#250 Use the singular for a count of one in the history pages and the export message](github/2026/12/issue-250.md) (`bug`)
- [#253 Check every red CI run on main once, and make at most one fix ticket](github/2026/12/issue-253.md) (`enhancement`)
- [#254 Start the CodeQL scan of a PR when GitHub does not start it](github/2026/12/issue-254.md) (`enhancement`)
- [#255 Count a CodeRabbit review that is carried forward in the review poll](github/2026/12/issue-255.md) (`bug`)
- [#280 Do not count a CodeRabbit thread reply as a review in the poll](github/2026/12/issue-280.md) (`bug`)
- [#314 Read the release again when GitHub's list does not show it yet](github/2026/12/issue-314.md) (`bug`)

## PRs

- [#89 Bump actions/checkout from 6.0.2 to 7.0.1](github/2026/10/pull-089.md) (`dependencies`, `github_actions`)
- [#176 build(deps): bump actions/setup-node from 6.3.0 to 7.2.0](github/2026/12/pull-176.md) (`dependencies`, `github_actions`)
- [#178 Bump @types/node from 25.9.9 to 26.6.12](github/2026/12/pull-178.md) (`dependencies`, `javascript`)
- [#211 Bump typescript from 6.0.3 to 7.1.2](github/2026/12/pull-211.md) (`dependencies`, `javascript`)
