// The text that a user types after a command: the command files' own shell text runs in bash, against a
// stand-in companion or the fake copilot CLI, and the hook refuses text that would end that shell text.
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";

import { makeTempDir, run } from "./helpers.mjs";
import { makeRepo, PLUGIN_ROOT, readJobs, REVIEW_JSON, SCRIPT, setUpTasks } from "./runtime-helpers.mjs";

const HOOK = path.join(PLUGIN_ROOT, "scripts", "typed-text-hook.mjs");
const SELF_RUN = ["status", "result", "cancel"];
const CLAUDE_RUN = ["review", "adversarial-review", "setup"];
const COMMANDS = [...SELF_RUN, ...CLAUDE_RUN];
const FENCE = "```";
const MARKERS = "$(>marker) `>marker` $HOME";

const read = (...parts) => fs.readFileSync(path.join(PLUGIN_ROOT, ...parts), "utf8");

// Every shell block of the file that calls the companion with a heredoc, and its end word.
function heredocs(source) {
  return [...source.matchAll(/^```(?:bash|!)\n(node [^\n]*<<'(\w+)'\n[^\n]*\n\2)\n```$/gm)].map((match) => ({
    command: match[1],
    endWord: match[2]
  }));
}

function commandTexts(name) {
  const found = heredocs(read("commands", `${name}.md`));
  assert.equal(found.length, name === "setup" ? 2 : 1, name);
  return found;
}

function rescueForms() {
  return [read("agents", "copilot-rescue.md"), read("skills", "copilot-cli-runtime", "SKILL.md")].map((source) => {
    const found = heredocs(source);
    assert.equal(found.length, 1);
    return found[0];
  });
}

// A `bash` on the Windows PATH can be the one of WSL, which has no access to this Node.
function findBash() {
  if (process.platform !== "win32") {
    return "bash";
  }
  const execPath = run("git", ["--exec-path"]).stdout.trim();
  return path.join(execPath, "..", "..", "..", "bin", "bash.exe");
}

const BASH = findBash();

// The command goes through a file, because Windows programs do not agree on how to quote an argument.
function runBash(command, { pluginRoot = PLUGIN_ROOT, ...options }) {
  const script = path.join(makeTempDir(), "command.sh");
  fs.writeFileSync(script, command.replaceAll("${CLAUDE_PLUGIN_ROOT}", () => pluginRoot.replaceAll("\\", "/")));
  const result = run(BASH, [script], options);
  assert.equal(result.error, undefined);
  return result;
}

const withText = (command, text) => command.replace("$ARGUMENTS", () => text);

function runHook(command, text) {
  return run(process.execPath, [HOOK], {
    input: JSON.stringify({ hook_event_name: "UserPromptExpansion", command_name: `copilot:${command}`, command_args: text })
  });
}

function assertRefused(result, reason) {
  assert.equal(result.status, 2, result.stderr);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, reason);
}

function assertPasses(result) {
  assert.deepEqual([result.status, result.stdout, result.stderr], [0, "", ""]);
}

test("the hook refuses the end word on its own line", () => {
  const endWords = [
    ...COMMANDS.map((name) => [name, commandTexts(name)[0].endWord]),
    ...rescueForms().map(({ endWord }) => ["rescue", endWord])
  ];
  for (const [name, endWord] of endWords) {
    for (const text of [endWord, `a\n${endWord}\nb`, `a\n \t${endWord} \nb`, `a\r\n${endWord}\r\nb`]) {
      assertRefused(runHook(name, text), new RegExp(`\\b${endWord}\\b`));
    }
    assertPasses(runHook(name, `a ${endWord} b\n${endWord}S`));
  }
});

test("the hook refuses three backticks only for the commands that Claude Code runs itself", () => {
  for (const text of [`a\n${FENCE}\nb`, `a ${FENCE} b`]) {
    for (const name of SELF_RUN) {
      assertRefused(runHook(name, text), /three backticks/);
    }
    for (const name of [...CLAUDE_RUN, "rescue"]) {
      assertPasses(runHook(name, text));
    }
  }
});

test("the hook lets other text through", () => {
  assertPasses(runHook("status", ""));
  assertPasses(runHook("status", `${MARKERS} \`\` ' " \\`));
});

test("the hook refuses an input that it cannot read", () => {
  const inputs = [
    "",
    "{",
    "null",
    JSON.stringify({ command_name: "copilot:status" }),
    JSON.stringify({ command_name: "copilot:status", command_args: 1 }),
    JSON.stringify({ command_args: "a" }),
    JSON.stringify({ command_name: "copilot:other", command_args: "a" }),
    JSON.stringify({ command_name: "constructor", command_args: "a" })
  ];
  for (const input of inputs) {
    assertRefused(run(process.execPath, [HOOK], { input }), /could not check/);
  }
});

test("the hook runs for the plugin's seven commands and for no other name", () => {
  const entries = JSON.parse(read("hooks", "hooks.json")).hooks.UserPromptExpansion;
  assert.equal(entries.length, 1);
  assert.deepEqual(entries[0].hooks, [
    { type: "command", command: 'node "${CLAUDE_PLUGIN_ROOT}/scripts/typed-text-hook.mjs"', timeout: 5 }
  ]);
  const matcher = new RegExp(entries[0].matcher);
  const files = fs.readdirSync(path.join(PLUGIN_ROOT, "commands")).map((file) => path.basename(file, ".md"));
  assert.deepEqual(files.sort(), [...COMMANDS, "rescue"].sort());
  for (const name of files) {
    assert.match(`copilot:${name}`, matcher);
    for (const other of [name, `copilot:${name}s`, `copilot:${name}-x`, `my-copilot:${name}`]) {
      assert.doesNotMatch(other, matcher);
    }
  }
});

test("bash hands the typed text of each command to the companion with no character changed", () => {
  const pluginRoot = makeTempDir();
  fs.mkdirSync(path.join(pluginRoot, "scripts"));
  fs.writeFileSync(
    path.join(pluginRoot, "scripts", "copilot-companion.mjs"),
    'import fs from "node:fs";\nconsole.log(JSON.stringify({ args: process.argv.slice(2), stdin: fs.readFileSync(0, "utf8") }));\n'
  );
  const cwd = makeTempDir();
  for (const name of COMMANDS) {
    for (const { command } of commandTexts(name)) {
      for (const text of ["", `${MARKERS} \\n it's "x"\n\n  C:\\src\\app.cs !x\nlast \\`]) {
        const result = runBash(withText(command, text), { pluginRoot, cwd });
        assert.equal(result.status, 0, result.stderr);
        assert.deepEqual(JSON.parse(result.stdout), {
          args: [name, ...(name === "setup" ? ["--json"] : []), "--args-stdin"],
          stdin: `${text}\n`
        });
      }
    }
  }
  assert.deepEqual(fs.readdirSync(cwd), []);
});

test("typed text runs nothing in any command", () => {
  const cwd = makeRepo();
  const { env, runs } = setUpTasks("ok", { cwd, env: { FAKE_COPILOT_ANSWER: REVIEW_JSON } });
  const text = `'${MARKERS}' \\n "a b"\nlast \\`;
  const results = Object.fromEntries(
    COMMANDS.flatMap((name) =>
      commandTexts(name).map(({ command }) => {
        const result = runBash(withText(command, text), { cwd, env });
        assert.ok(!fs.existsSync(path.join(cwd, "marker")), name);
        return [name, result];
      })
    )
  );

  for (const name of SELF_RUN) {
    assert.equal(results[name].status, 1, name);
    assert.ok(results[name].stderr.includes(`No job found for "${MARKERS}"`), results[name].stderr);
  }
  assert.match(results.review.stderr, /does not support custom focus text/);
  assert.equal(results.setup.status, 0, results.setup.stderr);
  const review = runs().find((entry) => entry.prompt.includes("User focus:"));
  assert.ok(review.prompt.includes(`User focus: ${text}\n`), review.prompt);
});

test("the focus text reaches Copilot as it was typed, and the options before it work", () => {
  const cwd = makeRepo();
  const { env, runs } = setUpTasks("ok", { cwd, env: { FAKE_COPILOT_ANSWER: REVIEW_JSON } });
  const text = "focus on C:\\repo\\x, it's  the \"old\" path\n\n- keep --base main as text";
  const command = commandTexts("adversarial-review")[0].command;
  const result = runBash(withText(command, `--scope working-tree -m 'gpt-5.4' ${text}`), { cwd, env });
  assert.equal(result.status, 0, result.stderr);
  const { args, prompt } = runs().at(-1);
  assert.ok(prompt.includes(`User focus: ${text}\n`), prompt);
  assert.ok(args.includes("--model=gpt-5.4"), args.join(" "));
});

test("a missing option value stops the adversarial review before Copilot starts", () => {
  const cwd = makeRepo();
  const { env, runs } = setUpTasks("ok", { cwd });
  const command = commandTexts("adversarial-review")[0].command;
  for (const text of ["--base", '--base ""', '--base "" check auth']) {
    const result = runBash(withText(command, text), { cwd, env });
    assert.equal(result.status, 1, text);
    assert.match(result.stderr, /Missing value for --base/, text);
  }
  assert.equal(runs().length, 0);
});

test("status and cancel still read an option after the job id", () => {
  const { cwd, dataDir, env, companion } = setUpTasks();
  assert.equal(companion(["task", "look at it"]).status, 0);
  const [{ id }] = readJobs(dataDir);
  // Only with --cwd read does a call from another folder find the job.
  const typed = (name, text) =>
    runBash(withText(commandTexts(name)[0].command, `${id} --cwd "${cwd}" ${text}`), { cwd: makeTempDir(), env });

  const status = typed("status", "--json");
  assert.equal(status.status, 0, status.stderr);
  assert.equal(JSON.parse(status.stdout).job.id, id);
  assert.ok(typed("cancel", "").stderr.includes(`Job ${id} is already completed`));
});

test("a command with no typed text does what a call with no arguments does", () => {
  const cwd = makeRepo();
  const { env, companion } = setUpTasks("ok", { cwd, env: { FAKE_COPILOT_ANSWER: REVIEW_JSON } });
  for (const name of COMMANDS) {
    const direct = companion([name, ...(name === "setup" ? ["--json"] : [])]);
    const typed = runBash(withText(commandTexts(name)[0].command, ""), { cwd, env });
    assert.equal(typed.status, direct.status, typed.stderr);
    assert.equal(typed.stdout, direct.stdout, name);
    if (direct.status !== 0) {
      assert.equal(typed.stderr, direct.stderr, name);
    }
  }
});

test("setup still gets its option", () => {
  const { cwd, env } = setUpTasks();
  for (const { command } of commandTexts("setup")) {
    const result = runBash(withText(command, "--enable-review-gate"), { cwd, env });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(result.stdout).reviewGateEnabled, true);
  }
});

test("--args-stdin is an option only as the last argument of the six commands", () => {
  const { cwd, env, companion, runs } = setUpTasks();
  const direct = (args, input) => run(process.execPath, [SCRIPT, ...args], { cwd, env, input });

  const typed = runBash(withText(commandTexts("status")[0].command, "--args-stdin"), { cwd, env });
  assert.match(typed.stderr, /No job found for "--args-stdin"/);
  assert.match(direct(["status", "--", "--args-stdin"], "other").stderr, /No job found for "--args-stdin"/);
  assert.match(direct(["status", "--args-stdin", "--json"], "other").stderr, /No job found for "--args-stdin"/);

  const task = companion(["task", "--args-stdin"]);
  assert.equal(task.status, 0, task.stderr);
  assert.equal(runs().at(-1).prompt, "--args-stdin");
});

test("the companion removes one line break at the end of the typed text", () => {
  const { cwd, env } = setUpTasks();
  // The open quote keeps the white space, so the message shows what is left.
  for (const [input, left] of [["'a\n", "a"], ["'a\r\n", "a"], ["'a\r\n\r\n", "a\r\n"], ["'a", "a"]]) {
    const result = run(process.execPath, [SCRIPT, "status", "--args-stdin"], { cwd, env, input });
    assert.ok(result.stderr.includes(`No job found for "${left}"`), JSON.stringify(result.stderr));
  }
});

test("a rescue request reaches Copilot as it is", () => {
  const request = `${MARKERS} \\n it's "x"\n\n- C:\\src\\app.cs\n- last \\`;
  for (const { command } of rescueForms()) {
    const { cwd, env, runs } = setUpTasks();
    const result = runBash(
      command.replace("[<options>]", () => "--write --model '$(>marker)'").replace("<request>", () => request),
      { cwd, env }
    );
    assert.equal(result.status, 0, result.stderr);
    assert.ok(!fs.existsSync(path.join(cwd, "marker")));
    const { args, prompt } = runs().at(-1);
    assert.equal(prompt.trim(), request);
    assert.ok(args.some((arg) => arg.endsWith("$(>marker)")), args.join(" "));
  }
});
