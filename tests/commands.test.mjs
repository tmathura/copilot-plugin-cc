// Changed from upstream codex-plugin-cc (Apache-2.0): renamed for the copilot plugin; no transfer, no
// spark and no README checks yet; the review commands' git commands must write no index and start no
// repository programs, a size check that fails leaves the size unclear, their size estimate looks at the
// branch too when only a nested repo is new, rescue keeps a continued task in its mode, and typed text
// stays off the shell's command line. The hints and the usage text must name every option that the
// companion takes.
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

import { COMMAND_FLAGS } from "../plugins/copilot/scripts/copilot-companion.mjs";
import { run } from "./helpers.mjs";
import { makeRepo, runReview, SCRIPT, setUpTasks } from "./runtime-helpers.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PLUGIN_ROOT = path.join(ROOT, "plugins", "copilot");
const SAFE_GIT = "git --no-optional-locks --no-lazy-fetch -c core.fsmonitor=false -c diff.autoRefreshIndex=false ";

function read(relativePath) {
  return fs.readFileSync(path.join(PLUGIN_ROOT, relativePath), "utf8");
}

function typedTextCommand(call) {
  return `\nnode "\${CLAUDE_PLUGIN_ROOT}/scripts/copilot-companion.mjs" ${call} --args-stdin <<'COPILOT_ARGUMENTS'\n$ARGUMENTS\nCOPILOT_ARGUMENTS\n`;
}

test("review command uses AskUserQuestion and background Bash while staying review-only", () => {
  const source = read("commands/review.md");
  assert.match(source, /AskUserQuestion/);
  assert.match(source, /\bBash\(/);
  assert.match(source, /Do not fix issues/i);
  assert.match(source, /review-only/i);
  assert.match(source, /return Copilot's output verbatim to the user/i);
  assert.match(source, /```bash/);
  assert.match(source, /```typescript/);
  assert.ok(source.includes(typedTextCommand("review")));
  assert.match(source, /\[--scope auto\|working-tree\|branch\]/);
  assert.match(source, /run_in_background:\s*true/);
  assert.match(source, /The command is the same as in the foreground flow, with `run_in_background: true`/);
  assert.match(source, /description:\s*"Copilot review"/);
  assert.match(source, /Do not call `BashOutput`/);
  assert.match(source, /Return the command stdout verbatim, exactly as-is/i);
  assert.match(source, /status --short --untracked-files=all/);
  assert.match(source, /diff --shortstat/);
  assert.match(source, /Treat untracked files or directories as reviewable work/i);
  assert.match(source, /Recommend waiting only when the review is clearly tiny, roughly 1-2 files total/i);
  assert.match(source, /In every other case, including unclear size, recommend background/i);
  assert.match(source, /The companion script parses `--wait` and `--background`/i);
  assert.match(source, /Claude Code's `Bash\(..., run_in_background: true\)` is what actually detaches the run/i);
  assert.match(source, /When in doubt, run the review/i);
  assert.match(source, /\(Recommended\)/);
  assert.match(source, /does not support staged-only review, unstaged-only review, or extra focus text/i);
});

test("adversarial review command uses AskUserQuestion and background Bash while staying review-only", () => {
  const source = read("commands/adversarial-review.md");
  assert.match(source, /AskUserQuestion/);
  assert.match(source, /\bBash\(/);
  assert.match(source, /Do not fix issues/i);
  assert.match(source, /review-only/i);
  assert.match(source, /return Copilot's output verbatim to the user/i);
  assert.match(source, /```bash/);
  assert.match(source, /```typescript/);
  assert.ok(source.includes(typedTextCommand("adversarial-review")));
  assert.match(source, /\[--scope auto\|working-tree\|branch\] \[focus \.\.\.\]/);
  assert.match(source, /run_in_background:\s*true/);
  assert.match(source, /The command is the same as in the foreground flow, with `run_in_background: true`/);
  assert.match(source, /description:\s*"Copilot adversarial review"/);
  assert.match(source, /Do not call `BashOutput`/);
  assert.match(source, /Return the command stdout verbatim, exactly as-is/i);
  assert.match(source, /status --short --untracked-files=all/);
  assert.match(source, /diff --shortstat/);
  assert.match(source, /Treat untracked files or directories as reviewable work/i);
  assert.match(source, /Recommend waiting only when the scoped review is clearly tiny, roughly 1-2 files total/i);
  assert.match(source, /In every other case, including unclear size, recommend background/i);
  assert.match(source, /The companion script parses `--wait` and `--background`/i);
  assert.match(source, /Claude Code's `Bash\(..., run_in_background: true\)` is what actually detaches the run/i);
  assert.match(source, /When in doubt, run the review/i);
  assert.match(source, /\(Recommended\)/);
  assert.match(source, /uses the same review target selection as `\/copilot:review`/i);
  assert.match(source, /supports working-tree review, branch review, and `--base <ref>`/i);
  assert.match(source, /does not support `--scope staged` or `--scope unstaged`/i);
  assert.match(source, /can still take extra focus text after the flags/i);
});

test("the review size estimates look at the branch too when only a nested repo is new", () => {
  for (const file of ["commands/review.md", "commands/adversarial-review.md"]) {
    assert.match(read(file), /shows only such folders, the review can take the branch: size the base-branch review too, and use the larger size/, file);
  }
});

test("the review size estimates write no index and start no repository programs", () => {
  for (const file of ["commands/review.md", "commands/adversarial-review.md"]) {
    const commands = [...read(file).matchAll(/`(git [^`]*)`/g)].map((match) => match[1]);
    assert.equal(commands.length, 4, file);
    for (const command of commands) {
      assert.ok(command.startsWith(SAFE_GIT), `${file}: ${command}`);
      if (command.startsWith(`${SAFE_GIT}diff `)) {
        assert.match(command, / --no-textconv\b/, `${file}: ${command}`);
      }
    }
  }
});

test("a size estimate that git refuses or that fails leaves the size unclear", () => {
  for (const file of ["commands/review.md", "commands/adversarial-review.md"]) {
    assert.match(read(file), /When git refuses an option or one of these commands fails, take the size as unclear and run no other git command for it\./, file);
  }
});

test("continue is not exposed as a user-facing command", () => {
  const commandFiles = fs.readdirSync(path.join(PLUGIN_ROOT, "commands")).sort();
  assert.deepEqual(commandFiles, [
    "adversarial-review.md",
    "cancel.md",
    "rescue.md",
    "result.md",
    "review.md",
    "setup.md",
    "status.md"
  ]);
});

test("rescue shows the error of a job state that cannot be read, and starts no subagent", () => {
  assert.match(
    read("commands/rescue.md"),
    /If the helper says `Cannot read the job state`, show that message and stop\. Do not run the subagent\./
  );
});

test("rescue command absorbs continue semantics", () => {
  const rescue = read("commands/rescue.md");
  const agent = read("agents/copilot-rescue.md");
  const runtimeSkill = read("skills/copilot-cli-runtime/SKILL.md");

  assert.match(rescue, /The final user-visible response must be Copilot's output verbatim/i);
  assert.match(rescue, /allowed-tools:\s*Bash\(node:\*\),\s*AskUserQuestion,\s*Agent/);
  // An upstream regression: the command must name the subagent transport and run inline, or a
  // forked subagent without the Agent tool falls back to Skill and re-enters this command.
  assert.match(rescue, /subagent_type: "copilot:copilot-rescue"/);
  assert.match(rescue, /do not call `Skill\(copilot:copilot-rescue\)`/i);
  assert.doesNotMatch(rescue, /^context:\s*fork\b/m);
  assert.match(rescue, /--background\|--wait/);
  assert.match(rescue, /--resume\|--fresh/);
  assert.match(rescue, /--model <model>\]/);
  assert.match(rescue, /--effort <none\|minimal\|low\|medium\|high\|xhigh>/);
  assert.match(rescue, /task-resume-candidate --json/);
  assert.match(rescue, /AskUserQuestion/);
  assert.match(rescue, /Continue current Copilot thread/);
  assert.match(rescue, /Start a new Copilot thread/);
  assert.match(rescue, /run the `copilot:copilot-rescue` subagent in the background/i);
  assert.match(rescue, /default to foreground/i);
  assert.match(rescue, /Do not forward them to `task`/i);
  assert.match(rescue, /`--model` and `--effort` are runtime-selection flags/i);
  assert.match(rescue, /Leave `--effort` unset unless the user explicitly asks for a specific reasoning effort/i);
  assert.match(rescue, /If the request includes `--resume`, do not ask whether to continue/i);
  assert.match(rescue, /If the request includes `--fresh`, do not ask whether to continue/i);
  assert.match(rescue, /If the user chooses continue, add `--resume`/i);
  assert.match(rescue, /Still run the helper below, only to read the mode of the task that continues/i);
  assert.match(rescue, /tell the subagent the mode of that task from the helper's `candidate\.write`/i);
  assert.match(rescue, /If the user chooses a new thread, add `--fresh`/i);
  assert.match(rescue, /thin forwarder only/i);
  assert.match(rescue, /Return the Copilot companion stdout verbatim to the user/i);
  assert.match(rescue, /Do not paraphrase, summarize, rewrite, or add commentary before or after it/i);
  assert.match(rescue, /return that command's stdout as-is/i);
  assert.match(rescue, /Leave `--resume` and `--fresh` in the forwarded request/i);
  assert.match(rescue, /If the subagent returns the companion's error, for example that Copilot is missing or too old, or a foreground run's failure such as a missing login, return it verbatim/i);
  assert.doesNotMatch(rescue, /If the helper reports that Copilot is missing/i);
  for (const source of [agent, runtimeSkill]) {
    assert.doesNotMatch(source, /return nothing/i);
  }
  assert.match(agent, /--resume/);
  assert.match(agent, /--fresh/);
  assert.match(agent, /thin forwarding wrapper/i);
  assert.match(agent, /prefer foreground for a small, clearly bounded rescue request/i);
  assert.match(agent, /If the user did not explicitly choose `--background` or `--wait` and the task looks complicated, open-ended, multi-step, or likely to keep Copilot running for a long time, prefer background execution/i);
  assert.match(agent, /Use exactly one `Bash` call/i);
  assert.match(agent, /Do not inspect the repository, read files, grep, monitor progress, poll status, fetch results, cancel jobs, summarize output, or do any follow-up work of your own/i);
  assert.match(agent, /Do not call `review`, `adversarial-review`, `status`, `result`, or `cancel`/i);
  assert.match(agent, /Leave `--effort` unset unless the user explicitly requests a specific reasoning effort/i);
  assert.match(agent, /Leave model unset by default/i);
  assert.match(agent, /If the user asks for a concrete model name such as `gpt-5\.4-mini`, pass it through with `--model`/i);
  assert.match(agent, /If the request says that the continued task is read-only, do not add `--write`\. If it says that the continued task is a `--write` task, add `--write`/i);
  assert.match(agent, /Return the stdout of the `copilot-companion` command exactly as-is/i);
  assert.match(agent, /If the Bash call fails, return its output exactly as-is, with nothing added\. When Copilot is missing or too old, that output names `\/copilot:setup` as the next step/i);
  assert.match(agent, /gpt-5-4-prompting/);
  assert.match(agent, /only to tighten the user's request into a better Copilot prompt/i);
  assert.match(agent, /Do not use that skill to inspect the repository, reason through the problem yourself, draft a solution, or do any independent work/i);
  assert.match(runtimeSkill, /only job is to invoke `task` once and return that stdout unchanged/i);
  assert.match(runtimeSkill, /Do not call `setup`, `review`, `adversarial-review`, `status`, `result`, or `cancel`/i);
  assert.match(runtimeSkill, /use the `gpt-5-4-prompting` skill to rewrite the user's request into a tighter Copilot prompt/i);
  assert.match(runtimeSkill, /That prompt drafting is the only Claude-side work allowed/i);
  assert.match(runtimeSkill, /Leave `--effort` unset unless the user explicitly requests a specific effort/i);
  assert.match(runtimeSkill, /Leave model unset by default/i);
  assert.match(runtimeSkill, /If the forwarded request includes `--background` or `--wait`, treat that as Claude-side execution control only/i);
  assert.match(runtimeSkill, /Strip it before calling `task`/i);
  assert.match(runtimeSkill, /`--effort`: accepted values are `none`, `minimal`, `low`, `medium`, `high`, `xhigh`/i);
  assert.match(runtimeSkill, /Do not inspect the repository, read files, grep, monitor progress, poll status, fetch results, cancel jobs, summarize output, or do any follow-up work of your own/i);
  assert.match(runtimeSkill, /If the Bash call fails, return its output exactly as-is, with nothing added\. When Copilot is missing or too old, that output names `\/copilot:setup` as the next step/i);
  for (const source of [rescue, agent, runtimeSkill]) {
    assert.doesNotMatch(source, /spark/i);
  }
});

test("status, result, and cancel commands are exposed as deterministic runtime entrypoints", () => {
  for (const name of ["status", "result", "cancel"]) {
    const source = read(`commands/${name}.md`);
    assert.match(source, /disable-model-invocation:\s*true/, name);
    assert.ok(source.includes(`\`\`\`!${typedTextCommand(name)}\`\`\`\n`), name);
    assert.match(source, /^---\n(?:.+\n)*shell: bash\n(?:.+\n)*---\n/, name);
  }
});

test("typed text is never on a shell command line", () => {
  for (const file of fs.readdirSync(path.join(PLUGIN_ROOT, "commands"))) {
    // The raw text for Claude in inline code, or a whole line: rescue's prompt text, or the heredoc's text.
    const lines = read(`commands/${file}`).split("\n").filter((line) => line.includes("$ARGUMENTS"));
    assert.ok(lines.length > 0, file);
    for (const line of lines) {
      assert.ok(line === "$ARGUMENTS" || line === "`$ARGUMENTS`", `${file}: ${line}`);
    }
  }
  for (const file of ["agents/copilot-rescue.md", "skills/copilot-cli-runtime/SKILL.md"]) {
    const source = read(file);
    assert.deepEqual(source.split("\n").filter((line) => line.includes("<request>")), ["<request>"], file);
    assert.doesNotMatch(source, /\btask "/, file);
  }
});

test("the commands that Claude runs take another end word when the text holds it", () => {
  for (const name of ["review", "adversarial-review", "setup"]) {
    assert.match(read(`commands/${name}.md`), /If a line of the arguments is `COPILOT_ARGUMENTS`, use another end word/, name);
  }
});

test("a review of another folder skips the size check, which looks only at the current one", () => {
  for (const file of ["commands/review.md", "commands/adversarial-review.md"]) {
    const source = read(file);
    const rule = source.search(/With `--cwd` or `-C`, run none of the git commands below.*take the size as unclear/);
    assert.ok(rule > 0 && rule < source.indexOf("--shortstat"), file);
  }
});

test("both flows of a review return the error text when the command fails with no output", () => {
  for (const file of ["commands/review.md", "commands/adversarial-review.md"]) {
    const [foreground, background] = read(file).split("Foreground flow:\n")[1].split("Background flow:\n");
    for (const [flow, start] of [[foreground, "If the command fails"], [background, "When the background command later fails"]]) {
      assert.ok(
        flow.includes(`\n- ${start} with no stdout, return its error text from stderr verbatim, and say that there is no review result.\n`),
        `${file}: ${start}`
      );
    }
  }
});

test("the command texts fit --cwd and --json", () => {
  for (const file of ["commands/review.md", "commands/adversarial-review.md"]) {
    assert.match(
      read(file),
      /Check `\/copilot:status` for progress\."\n- With `--cwd` or `-C`, name the same folder in that message, for example `\/copilot:status --cwd <folder>`/,
      file
    );
  }
  const status = read("commands/status.md");
  const rule = status.search(/With `--json`, show the command output as it is, with no table and no other text/);
  assert.ok(rule > 0 && rule < status.indexOf("If the user did not pass a job ID:"));
  assert.match(
    status,
    /\n\nWith `--cwd` or `-C`, add the same option to each `\/copilot:` command that you show, for example `\/copilot:cancel <job-id> --cwd <folder>`, because the job belongs to that folder\.\n\nIf the user did not pass a job ID:/
  );
  assert.match(
    read("commands/setup.md"),
    /Output rules:\n(?:- .+\n)*- With `--json` in the raw arguments, show the final setup output as it is\./
  );
  assert.match(
    read("commands/cancel.md"),
    /\n```\n\nWith `--cwd` or `-C`, add the same option to each `\/copilot:` command that you show, for example `\/copilot:status --cwd <folder>`, because the job belongs to that folder\. With `--json`, show the command output as it is\.\n$/
  );
  assert.match(
    read("commands/result.md"),
    /\n- Follow-up commands such as `\/copilot:status <id>` and `\/copilot:review`\. With `--cwd` or `-C`, and no `--json`, add the same option to each `\/copilot:` command, because the job belongs to that folder\.\n$/
  );
  assert.match(
    read("commands/setup.md"),
    /show the final setup output as it is\.\n- With `--cwd` or `-C`, and no `--json`, add the same option to each `\/copilot:setup` command that you show, because the review gate setting belongs to that folder\.\n/
  );
});

test("typed option values go on a command line only in single quotes", () => {
  for (const file of ["commands/review.md", "commands/adversarial-review.md"]) {
    const source = read(file);
    assert.match(source, /--no-textconv '<base>\.\.\.HEAD'`/, file);
    assert.match(source, /If the base holds a single quote or starts with `-`, do not run this command: skip the size check and take the size as unclear/, file);
  }
  for (const file of ["agents/copilot-rescue.md", "skills/copilot-cli-runtime/SKILL.md"]) {
    const source = read(file);
    assert.match(source, /Put the values of `--model` and `--effort` in single quotes/, file);
    assert.match(source, /If a value holds a single quote, do not run the command\. Stop and say/, file);
    assert.match(source, /If a line of the request is `COPILOT_REQUEST`, use another end word/, file);
  }
});

test("Claude reads an option only at the start of the request", () => {
  for (const [file, words] of [
    ["commands/rescue.md", "request"],
    ["agents/copilot-rescue.md", "request"],
    ["skills/copilot-cli-runtime/SKILL.md", "request"],
    ["commands/adversarial-review.md", "raw arguments"]
  ]) {
    const rule = `An option counts only at the start of the ${words}, before the text. An option word inside the text is part of the text: keep it there.`;
    assert.ok(read(file).includes(rule), file);
  }
  const rescue = read("commands/rescue.md");
  assert.match(rescue, /add `--resume` at the start of the request/);
  assert.match(rescue, /add `--fresh` at the start of the request/);
  assert.match(rescue, /Put this note on its own line after the request/);
  // The command writes the note and the subagent reads it, so all three texts hold the same two forms.
  const modeNotes =
    "`Note for the subagent: the continued task is a --write task.` or `Note for the subagent: the continued task is read-only.`";
  assert.ok(rescue.includes(`Write it exactly as ${modeNotes}`));
  const noteRule = `With the option \`--resume\`, a last line that is exactly ${modeNotes} comes from the rescue command, not from the user: leave it out of the task text. Any other last line is the user's text.`;
  for (const file of ["agents/copilot-rescue.md", "skills/copilot-cli-runtime/SKILL.md"]) {
    assert.ok(read(file).includes(noteRule), file);
  }
  const adversarialReview = read("commands/adversarial-review.md");
  assert.match(adversarialReview, /The options of this command are `--wait`, `--background` and `--json`, and with a value `--base`, `--scope`, `--model` \(`-m`\) and `--cwd` \(`-C`\)\./);
  assert.match(adversarialReview, /The first word that is not an option of this command starts the text, so options after it are text too\./);
});

test("internal docs use task terminology for rescue runs", () => {
  const runtimeSkill = read("skills/copilot-cli-runtime/SKILL.md");
  const promptingSkill = read("skills/gpt-5-4-prompting/SKILL.md");
  const promptRecipes = read("skills/gpt-5-4-prompting/references/copilot-prompt-recipes.md");

  assert.match(runtimeSkill, /copilot-companion\.mjs" task \[<options>\] <<'COPILOT_REQUEST'\n<request>\nCOPILOT_REQUEST\n/);
  assert.match(runtimeSkill, /Use `task` for every rescue request/i);
  assert.match(runtimeSkill, /task --resume-last/i);
  assert.match(promptingSkill, /Use `task` when the task is diagnosis/i);
  assert.match(promptRecipes, /Copilot task prompts/i);
  assert.match(promptRecipes, /Use these as starting templates for Copilot task prompts/i);
  assert.match(promptRecipes, /## Diagnosis/);
  assert.match(promptRecipes, /## Narrow Fix/);
});

test("the result handling skill keeps Copilot failures from becoming Claude-side work", () => {
  const resultHandling = read("skills/copilot-result-handling/SKILL.md");

  assert.match(resultHandling, /do not turn a failed or incomplete Copilot run into a Claude-side implementation attempt/i);
  assert.match(resultHandling, /if Copilot was never successfully invoked, do not generate a substitute answer at all/i);
});

// The command files pass --args-stdin themselves, and only the review gate passes --context-dir.
const INTERNAL_FLAGS = ["--args-stdin", "--context-dir"];
// The rescue agent sets --write and --resume-last. Its rules do not name the others.
const NOT_IN_RESCUE_HINT = ["-m", "--write", "--resume-last", "--prompt-file", "--json", "--cwd", "-C"];

function acceptedFlags(command, leftOut = []) {
  const { argsStdin, valueOptions, booleanOptions, aliasMap } = COMMAND_FLAGS[command];
  return [
    ...(argsStdin ? ["--args-stdin"] : []),
    ...[...valueOptions, ...booleanOptions].map((name) => `--${name}`),
    ...Object.keys(aliasMap).map((name) => `-${name}`)
  ]
    .filter((flag) => !INTERNAL_FLAGS.includes(flag) && !leftOut.includes(flag))
    .sort();
}

function namedFlags(text) {
  return (text.match(/(?<![\w-])--?[a-z][\w-]*/gi) ?? []).sort();
}

test("each command hint names every option that the command takes, and no other", () => {
  const commands = fs.readdirSync(path.join(PLUGIN_ROOT, "commands")).map((file) => {
    const name = path.basename(file, ".md");
    const hint = /^argument-hint: (.+)$/m.exec(read(`commands/${file}`))[1];
    if (name === "rescue") {
      // The rescue command itself reads --wait; the companion's task does not take it.
      assert.deepEqual(namedFlags(hint), [...acceptedFlags("task", NOT_IN_RESCUE_HINT), "--wait"].sort(), name);
      return "task";
    }
    assert.deepEqual(namedFlags(hint), acceptedFlags(name), name);
    return name;
  });
  assert.deepEqual(commands.sort(), Object.keys(COMMAND_FLAGS).sort());
});

test("the usage text names every option that each command takes, and no other", () => {
  const help = run(process.execPath, [SCRIPT, "--help"]);
  assert.equal(help.status, 0, help.stderr);
  const lines = [...help.stdout.matchAll(/copilot-companion\.mjs (\S+) (.+)/g)];
  for (const [, command, usage] of lines) {
    assert.deepEqual(namedFlags(usage), acceptedFlags(command), command);
  }
  assert.deepEqual(lines.map(([, command]) => command).sort(), Object.keys(COMMAND_FLAGS).sort());
});

test("review -m gives Copilot the model", () => {
  const { result, runs } = runReview("review", makeRepo(), { args: ["-m", "test-model"] });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(runs[0].args.includes("--model=test-model"), runs[0].args.join(" "));
});

test("status --wait with no job id says that it needs one", () => {
  const result = setUpTasks().companion(["status", "--wait"]);
  assert.equal(result.status, 1);
  assert.equal(result.stderr, "`status --wait` requires a job id.\n");
});
