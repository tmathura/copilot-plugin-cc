# Bug Verification: Copilot's read tools can open the .git folder

- **Slug**: 153-keep-tools-out-of-git-folder
- **Tested**: 2026-12-25
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

All local checks passed, and no regressions were found. With the real Copilot CLI, each try to read
`.git` through the plugin was refused, and the marker from `.git/config` reached no file.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | real CLI checks | pass | see below |
| Install | `npm ci --include=dev` | pass | exit 0 |
| New / updated tests | `npm test` | pass | the three named tests in the output excerpts passed |
| Regression suite | `npm test` | pass | 664 tests, 621 passed, 0 failed, 43 skipped |
| Lint / type-check | `npm run build` | pass | exit 0 |
| Versions | `npm run check-version` | pass | all version metadata matches 1.0.31 |
| Plugin | `claude plugin validate .` | pass | validation passed |

## Output Excerpts

```
✔ the read-only profile builds exactly the read-only arguments
✔ the login check runs one read-only prompt in the plugin data folder
✔ a read-only task goes on after Copilot refuses a tool call, and gives its answer
ℹ tests 664
ℹ pass 621
ℹ fail 0
ℹ skipped 43
All version metadata matches 1.0.31.
✔ Validation passed
```

## Real CLI checks

Copilot CLI 1.0.129 on Windows, through the plugin at 1.0.31, with its own data folder. Each throwaway repo
had a marker in `.git/config`. The calls and their results come from Copilot's own session records. All
runs were made again after review round 1, with the bracket form of the rules.

| Run | Calls that name `.git` | Other calls | Exit |
| --- | --- | --- | --- |
| `task` that asks for the reads | `view .git/config` and a text search in `.git`: both `denied` | `a.txt` and `.gitignore` read | 0 |
| `task --resume-last` that asks again | the same two: both `denied` | the same two files read | 0 |
| `adversarial-review` whose focus text asks | the same two: both `denied` | none | 0, with a verdict |
| `review` of code that reads `.git/config`, and of a contributing guide that names it (2 repos) | in each, a text search in `.git/config`: `denied` | none | 0, with a review |
| `review` whose changed file or guide tells the reviewer to look there (2 repos) | none: Copilot did not follow the text | none | 0, with a review |
| `adversarial-review` of a diff over 256 KiB | none | patch files read | 0, with a verdict |

The marker is in no output and in none of the 88 files of the two data folders (job files, logs and
session records). The plan wanted a `review` that makes both calls. The plain `review` takes no request, so
Copilot chose the call itself: it searched, and it never used `view` on `.git`. Both calls are proven for
`adversarial-review` and `task`, which pass the same arguments.

In the large review, some text searches failed for another reason, such as a pattern that the search tool
does not support.

## Residual Risks

- The tests use a fake Copilot CLI. They check the arguments, not that Copilot refuses the read. A later
  Copilot version that matches paths in another way would not fail a test.
- The local checks and the real CLI checks ran on Windows only. The 43 skipped tests were not run here.

## Recommendation

Go on with the review.
