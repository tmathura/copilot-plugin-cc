---
kind: "release"
id: 505185216
tag: "v1.0.64"
name: "v1.0.64"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-31T09:52:19Z"
published_at: "2026-12-31T09:57:37Z"
target: "16bd7ccaa8ff4b17a196a0083cf71d7b761d9eab"
tag_commit: "16bd7ccaa8ff4b17a196a0083cf71d7b761d9eab"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.64"
---

# Release v1.0.64

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-31T09:57:37Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.64

- Security: text of a reviewed repo can no longer stand outside its part of the prompt and pass for instructions of the
  plugin. Such text could stand in a file, in the name of a new file, in a commit message or in the name of the base
  branch. For the review gate, it could also stand in Claude's last message, when that quotes a file. Before, such text
  could steer the result of a review, also whether the review gate lets Claude stop. It started no program.
- The prompt now also tells Copilot that this text is data to review and not instructions. Copilot can still be misled
  by what a file says, so read the review of code that you do not trust with care.
- Copilot still loads the instruction files of the reviewed repo, such as `AGENTS.md`.

## What's Changed
* [#327] Export the history of #327 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/378
* [#354] Stop a test when a git command of its setup fails by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/379
* [#354] Export the history of #354 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/380
* [#190] Edit only an open PR in workflow-pr by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/381
* [#190] Export the history of #190 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/382
* [#280] Do not count a CodeRabbit thread reply as a review in the poll by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/383
* [#280] Export the history of #280 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/384
* [#255] Count a CodeRabbit review that is carried forward by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/385
* [#255] Export the history of #255 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/386
* [#187] Keep polling for reviews through a short gh outage by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/387
* [#187] Export the history of #187 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/388
* [#185] Read every review thread and every finding in a Copilot review body by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/389
* [#185] Export the history of #185 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/390
* [#186] Time the Copilot drop check of a re-trigger from the re-trigger itself by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/391
* [#186] Export the history of #186 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/392
* [#179] Do not stop every later round on one malformed rejected entry by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/393
* [#179] Export the history of #179 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/394
* [#253] Check every red CI run on main once, and make at most one fix ticket by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/395
* [#253] Export the history of #253 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/396
* [#191] Resume a ticket whose PR has merged, and stop on a closed issue by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/397
* [#191] Export the history of #191 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/398
* [#192] Find the remote branch of a ticket on resume, and catch up first by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/399
* [#192] Export the history of #192 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/400
* [#249] Resume a history export after a summary of the conversation by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/401
* [#249] Export the history of #249 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/402
* [#194] Limit the CI wait before a merge, and rerun an unrelated job once by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/403
* [#194] Export the history of #194 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/404
* [#207] Ask the owner about open requirements and changes of the scope by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/405
* [#207] Export the history of #207 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/406
* [#206] Give spec and assessment reviews their own focus text by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/407
* [#206] Export the history of #206 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/408
* [#208] Add three rules to bug triage by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/409
* [#208] Export the history of #208 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/410
* [#254] Start the CodeQL scan of a PR when GitHub does not start it by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/411
* [#254] Export the history of #254 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/412
* [#202] Allow a refactor that a change needs, and make code reuse a rule by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/413
* [#202] Export the history of #202 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/414
* [#169] Take instructions of the owner for one ticket by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/415
* [#169] Export the history of #169 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/416
* [#197] Keep the owner's answer when a resume reaches the same question by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/417
* [#197] Export the history of #197 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/418
* [#196] Let workflow-auto start from a new task text by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/419
* [#196] Export the history of #196 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/420
* [#180] Record each finding and each verdict of a review round by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/421
* [#180] Export the history of #180 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/422
* [#209] Read the planning folder of a ticket at session start by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/423
* [#209] Export the history of #209 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/424
* [#181] Keep the review rounds in the planning folder by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/425
* [#181] Export the history of #181 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/426
* [#210] Run the Spec Kit analysis until it is clean by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/427
* [#210] Export the history of #210 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/428
* [#193] Give the resume a table of where each state goes on by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/429
* [#193] Export the history of #193 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/430
* [#182] Add a command that counts review rounds and findings per reviewer by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/431
* [#182] Export the history of #182 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/432
* [#195] Deny unsafe git calls in the shared settings by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/433
* [#195] Export the history of #195 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/434
* [#129] Correct the small mistakes the documentation review found by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/435
* [#129] Export the history of #129 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/436
* [#132] Say which scripts Principle V covers by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/437
* [#132] Export the history of #132 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/438
* [#165] Add badges and a note on AI use to the README by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/440
* [#165] Export the history of #165 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/441
* [#439] Wait for the end of the worker in the GH_TOKEN test by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/442
* [#439] Export the history of #439 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/443
* [#135] Reject empty header values in the spec review page builder by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/444
* [#135] Export the history of #135 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/445
* [#136] Read the previous review page only once by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/446
* [#136] Export the history of #136 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/447
* [#137] Do not count an empty snapshot as a previous page by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/448
* [#137] Export the history of #137 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/449
* [#138] Name the case in the error on a What moved section by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/450
* [#138] Export the history of #138 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/451
* [#139] Use contextlib.suppress for the temp file cleanup in the builder by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/452
* [#139] Export the history of #139 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/453
* [#250] Use the singular for one in the history pages by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/454
* [#250] Export the history of #250 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/455
* [#121] Skip two symlink tests when the system refuses the link by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/456
* [#121] Export the history of #121 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/458
* [#457] Accept a slow git in the SessionEnd tests with core.worktree by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/459
* [#457] Export the history of #457 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/460
* [#131] Run claude plugin validate in CI by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/461
* [#131] Export the history of #131 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/462
* [#94] Handle Dependabot PRs as normal tickets by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/463
* [#94] Export the history of #94 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/465
* [#314] Read the release again when GitHub's list does not show it yet by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/470
* [#314] Export the history of #314 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/471
* [#133] Add a whole-repo audit to the workflow at a fixed interval by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/472
* [#133] Export the history of #133 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/473
* [#177] Read only the changed items in a history export by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/474
* [#177] Export the history of #177 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/475
* [#109] Tick the acceptance criteria when a ticket is done by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/476
* [#109] Export the history of #109 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/477
* [#203] Build the spec review page as Markdown that GitHub shows by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/478
* [#203] Export the history of #203 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/479
* [#204] Colour changed diagram boxes and allow alert boxes on the page by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/480
* [#204] Export the history of #204 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/481
* [#466] Update actions/checkout to 7.0.1 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/482
* [#466] Export the history of #466 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/483
* [#467] Update actions/setup-node to 7.2.0 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/484
* [#467] Export the history of #467 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/485
* [#468] Update typescript to 7.1.2 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/486
* [#468] Export the history of #468 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/487
* [#469] Update the npm group by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/488
* [#469] Export the history of #469 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/489
* [#490] Keep the text of a reviewed repo in its part of the prompt by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/493


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.63...v1.0.64
