import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import assert from "node:assert/strict";

import {
  buildCopilotArgs,
  buildCopilotEnv,
  buildPersistentTaskThreadName,
  getCopilotAuthStatus,
  getCopilotAvailability,
  findLatestTaskThread,
  runPromptModeTurn
} from "../plugins/copilot/scripts/lib/copilot.mjs";
import { terminateProcessTree } from "../plugins/copilot/scripts/lib/process.mjs";
import { updateState } from "../plugins/copilot/scripts/lib/state.mjs";
import { buildEnv, installFakeCopilot, readFakeCopilotRuns, readFakeVersionPids } from "./fake-copilot-fixture.mjs";
import { makeTempDir } from "./helpers.mjs";

const ALLOW_ALL_FLAGS = ["--allow-all-tools", "--allow-all", "--yolo", "--allow-all-paths"];
const SECRET_FLAG = "--secret-env-vars=GH_TOKEN,COPILOT_PROVIDER_API_KEY,COPILOT_PROVIDER_BEARER_TOKEN";
const COMMON_ARGS = ["--output-format", "json", "--no-ask-user", "--no-auto-update", SECRET_FLAG];

function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code !== "ESRCH";
  }
}

async function waitFor(predicate, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() > deadline) {
      throw new Error(`Condition not met within ${timeoutMs} ms`);
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

// Spaces in the launcher folder, the working folder and the data folder must reach Copilot unchanged.
function setUp(behavior = "ok", extraEnv = {}) {
  const root = makeTempDir();
  const binDir = path.join(root, "bin dir");
  const workDir = path.join(root, "work dir");
  const dataDir = path.join(root, "plugin data");
  fs.mkdirSync(binDir);
  fs.mkdirSync(workDir);
  const { recordPath } = installFakeCopilot(binDir, behavior);
  // The user's own Copilot folder, empty, so no test reads the accounts of the machine.
  const userHome = path.join(root, "user copilot");
  const env = buildEnv(binDir, { CLAUDE_PLUGIN_DATA: dataDir, COPILOT_HOME: userHome, ...extraEnv });
  return { binDir, workDir, dataDir, userHome, env, runs: () => readFakeCopilotRuns(recordPath) };
}

const CONFIG_HEADER = "// User settings belong in settings.json.\n// This file is managed automatically.\n";
const ACCOUNT = { host: "https://github.com", login: "octo" };

function writeCopilotConfig(dir, text) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "config.json"), text);
}

function pluginConfigFile(dataDir) {
  return path.join(dataDir, "copilot-home", "config.json");
}

function readPluginConfig(dataDir) {
  const lines = fs.readFileSync(pluginConfigFile(dataDir), "utf8").split("\n");
  return JSON.parse(lines.filter((line) => !line.startsWith("//")).join("\n"));
}

test("the read-only profile builds exactly the read-only arguments", () => {
  assert.deepEqual(buildCopilotArgs({ sessionId: "s-1" }), [
    ...COMMON_ARGS,
    "--available-tools=view,glob,grep",
    "--deny-tool=write,shell,memory",
    "--deny-tool=read(.[gG][iI][tT])",
    "--deny-tool=read(.[gG][iI][tT]/**)",
    "--session-id=s-1"
  ]);
});

test("the write profile adds the file tools, the platform shell, the push deny rule and the sandbox", () => {
  const writeArgs = (platform) => buildCopilotArgs({ write: true, sessionId: "s-1", platform });
  const tail = ["--allow-tool=write,shell", "--deny-tool=shell(git push)", "--sandbox", "--session-id=s-1"];

  assert.deepEqual(writeArgs("linux"), [
    ...COMMON_ARGS,
    "--available-tools=view,glob,grep,create,edit,apply_patch,bash",
    ...tail
  ]);
  assert.deepEqual(writeArgs("win32"), [
    ...COMMON_ARGS,
    "--available-tools=view,glob,grep,create,edit,apply_patch,powershell",
    ...tail
  ]);
});

test("no profile passes an allow-all flag", () => {
  const variants = [
    buildCopilotArgs({ sessionId: "s" }),
    buildCopilotArgs({ write: true, sessionId: "s", platform: "linux" }),
    buildCopilotArgs({ write: true, sessionId: "s", platform: "win32" }),
    buildCopilotArgs({ resumeSessionId: "s", model: "m", effort: "high", name: "n" })
  ];
  for (const args of variants) {
    for (const arg of args) {
      assert.ok(!ALLOW_ALL_FLAGS.some((flag) => arg === flag || arg.startsWith(`${flag}=`)), arg);
    }
  }
});

test("optional values become their flags, and a resumed run passes --resume", () => {
  const args = buildCopilotArgs({ resumeSessionId: "s-9", model: "gpt-5", effort: "high", name: "Task" });

  assert.deepEqual(args.slice(-4), ["--resume=s-9", "--model=gpt-5", "--reasoning-effort=high", "--name=Task"]);
  assert.ok(!args.some((arg) => arg.startsWith("--session-id")));
});

test("the read-only environment uses the plugin home and drops allow-all and prompt-mode opt-ins", () => {
  const env = buildCopilotEnv({
    env: {
      CLAUDE_PLUGIN_DATA: path.join("data", "dir"),
      COPILOT_HOME: "user-home",
      copilot_allow_all: "true",
      COPILOT_ALLOW_ALL: "true",
      GITHUB_COPILOT_PROMPT_MODE_REPO_HOOKS: "true",
      GITHUB_COPILOT_PROMPT_MODE_WORKSPACE_MCP: "true",
      GITHUB_COPILOT_PROMPT_MODE_EXTENSIONS: "true",
      COPILOT_GITHUB_TOKEN: "token"
    }
  });

  assert.deepEqual(env, {
    CLAUDE_PLUGIN_DATA: path.join("data", "dir"),
    COPILOT_GITHUB_TOKEN: "token",
    COPILOT_HOME: path.join("data", "dir", "copilot-home")
  });
});

test("the write environment keeps the user's home and drops allow-all", () => {
  const env = buildCopilotEnv({ write: true, env: { COPILOT_HOME: "user-home", COPILOT_ALLOW_ALL: "1" } });

  assert.deepEqual(env, { COPILOT_HOME: "user-home" });
});

test("only a read-only run loses RIPGREP_CONFIG_PATH, in any letter case", async () => {
  for (const name of ["RIPGREP_CONFIG_PATH", "ripgrep_config_path", "Ripgrep_Config_Path"]) {
    assert.deepEqual(Object.keys(buildCopilotEnv({ env: { CLAUDE_PLUGIN_DATA: "data", [name]: "rg.conf" } })), [
      "CLAUDE_PLUGIN_DATA",
      "COPILOT_HOME"
    ]);
    assert.deepEqual(buildCopilotEnv({ write: true, env: { [name]: "rg.conf" } }), { [name]: "rg.conf" });
  }

  for (const [write, expected] of [[false, undefined], [true, "rg.conf"]]) {
    const { workDir, env, runs } = setUp("ok", { RIPGREP_CONFIG_PATH: "rg.conf" });
    const result = await runPromptModeTurn(workDir, { prompt: "x", write, env });
    assert.equal(result.status, 0);
    assert.equal(runs()[0].env.RIPGREP_CONFIG_PATH, expected, `write: ${write}`);
  }
});

test("the version check uses --no-auto-update and enforces the 1.0.93 floor", async () => {
  assert.deepEqual(await getCopilotAvailability(".", { env: setUp("ok").env }), {
    available: true,
    detail: "GitHub Copilot CLI 1.0.93",
    version: "1.0.93",
    missing: false
  });

  const old = await getCopilotAvailability(".", { env: setUp("old-version").env });
  assert.equal(old.available, false);
  assert.equal(old.version, "1.0.92");
  assert.match(old.detail, /1\.0\.93 or later is needed/);

  // A bare --version reports a newer cached build; the pinned launch is the one that runs.
  assert.equal((await getCopilotAvailability(".", { env: setUp("pinned-old-version").env })).available, false);
});

test("a version check that does not answer is stopped at its time limit, with the child that holds its pipes", async () => {
  const { binDir, env } = setUp("hang-version");

  const status = await getCopilotAvailability(".", { env, timeoutMs: 500 });

  assert.deepEqual(status, {
    available: false,
    detail: "copilot --version did not answer within 0.5 seconds",
    version: null,
    missing: false
  });
  const pids = readFakeVersionPids(binDir).flat();
  await waitFor(() => pids.every((pid) => !isAlive(pid)));
});

test("only an absent program counts as missing, not a copilot.cmd that cannot start", async () => {
  assert.equal((await getCopilotAvailability(".", { env: buildEnv(makeTempDir(), { PATH: makeTempDir() }) })).missing, true);

  if (process.platform === "win32") {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, "copilot.cmd"), "@echo off\r\necho not an npm shim\r\n");
    const status = await getCopilotAvailability(".", { env: buildEnv(makeTempDir(), { PATH: dir }) });
    assert.equal(status.missing, false);
    assert.match(status.detail, /not an npm shim/);
  }
});

test("a read-only run starts the resolved launcher with the read-only arguments and environment", async () => {
  const { workDir, dataDir, env, runs } = setUp("ok");

  const result = await runPromptModeTurn(workDir, { prompt: "Review this.", env });

  assert.equal(result.status, 0);
  assert.equal(result.finalMessage, "Fake Copilot answer.");
  assert.deepEqual(result.reasoningSummary, ["Looked at the request."]);
  assert.equal(result.turnId, "1");
  assert.deepEqual(result.touchedFiles, []);
  const [run] = runs();
  assert.equal(run.prompt, "Review this.");
  assert.equal(fs.realpathSync(run.cwd), fs.realpathSync(workDir));
  assert.deepEqual(run.args, buildCopilotArgs({ sessionId: result.threadId }));
  assert.equal(run.env.COPILOT_HOME, path.join(dataDir, "copilot-home"));
  assert.ok(fs.existsSync(path.join(dataDir, "copilot-home")));
  assert.ok(!Object.keys(run.env).some((key) => /^(COPILOT_ALLOW_ALL|GITHUB_COPILOT_PROMPT_MODE_)/i.test(key)));
});

test("a write run passes shell characters in its arguments unchanged, so no shell runs", async () => {
  const { workDir, env, runs } = setUp("ok", { COPILOT_ALLOW_ALL: "true" });
  const model = `gpt "5" & echo hacked | %PATH% $HOME`;

  const result = await runPromptModeTurn(workDir, { prompt: "Fix it.", write: true, model, env });

  assert.equal(result.status, 0);
  const [run] = runs();
  assert.deepEqual(run.args, buildCopilotArgs({ write: true, sessionId: result.threadId, model }));
  assert.ok(run.args.includes("--deny-tool=shell(git push)"));
  assert.equal(run.env.COPILOT_ALLOW_ALL, undefined);
});

test("a read-only run copies only the host and login of the logged-in accounts into the plugin's Copilot folder", async () => {
  const { workDir, dataDir, userHome, env } = setUp("ok");
  const other = { host: "https://ghe.example", login: "other" };
  writeCopilotConfig(
    userHome,
    `${CONFIG_HEADER}${JSON.stringify(
      {
        lastLoggedInUser: { ...ACCOUNT, token: "gho_secret" },
        loggedInUsers: [{ ...ACCOUNT, token: "gho_secret", name: "Octo" }, { host: "https://github.com" }, "octo", null, other],
        copilotTokens: { "https://github.com:octo": "gho_secret" },
        banner: "see https://github.com // not a comment"
      },
      null,
      2
    )}\n`
  );
  writeCopilotConfig(
    path.join(dataDir, "copilot-home"),
    `${CONFIG_HEADER}${JSON.stringify({ firstLaunchAt: "2026-11-09", loggedInUsers: [{ host: "old", login: "stale" }] }, null, 2)}\n`
  );

  const result = await runPromptModeTurn(workDir, { prompt: "Review this.", env });

  assert.equal(result.status, 0);
  const text = fs.readFileSync(pluginConfigFile(dataDir), "utf8");
  assert.ok(text.startsWith(CONFIG_HEADER));
  assert.doesNotMatch(text, /gho_secret|copilotTokens|banner/);
  assert.deepEqual(readPluginConfig(dataDir), { firstLaunchAt: "2026-11-09", lastLoggedInUser: ACCOUNT, loggedInUsers: [ACCOUNT, other] });
  assert.deepEqual(fs.readdirSync(path.join(dataDir, "copilot-home")), ["config.json"]);
  if (process.platform !== "win32") {
    assert.equal(fs.statSync(pluginConfigFile(dataDir)).mode & 0o777, 0o600);
  }
});

test("the plugin's Copilot folder follows an account switch, and loses the accounts when the user's config has none", async () => {
  const { workDir, dataDir, userHome, env } = setUp("ok");
  const pluginHome = path.join(dataDir, "copilot-home");
  const switched = { host: "https://github.com", login: "switched" };
  writeCopilotConfig(userHome, JSON.stringify({ lastLoggedInUser: ACCOUNT, loggedInUsers: [ACCOUNT] }));
  writeCopilotConfig(pluginHome, JSON.stringify({ firstLaunchAt: "2026-11-09" }));
  await runPromptModeTurn(workDir, { prompt: "x", env });
  writeCopilotConfig(userHome, JSON.stringify({ lastLoggedInUser: switched, loggedInUsers: [switched] }));

  await runPromptModeTurn(workDir, { prompt: "x", env });

  assert.deepEqual(readPluginConfig(dataDir), { firstLaunchAt: "2026-11-09", lastLoggedInUser: switched, loggedInUsers: [switched] });

  const logouts = {
    "no such keys": () => writeCopilotConfig(userHome, `${CONFIG_HEADER}{ "firstLaunchAt": "2026-01-01" }\n`),
    "a missing file": () => fs.rmSync(userHome, { recursive: true, force: true }),
    "a folder in its place": () => fs.mkdirSync(path.join(userHome, "config.json"), { recursive: true }),
    "a broken file": () => writeCopilotConfig(userHome, "{ not json"),
    "a root that is not an object": () => writeCopilotConfig(userHome, JSON.stringify([ACCOUNT])),
    "a loggedInUsers that is not a list": () => writeCopilotConfig(userHome, JSON.stringify({ loggedInUsers: ACCOUNT }))
  };
  for (const [name, logout] of Object.entries(logouts)) {
    fs.rmSync(userHome, { recursive: true, force: true });
    writeCopilotConfig(pluginHome, JSON.stringify({ firstLaunchAt: "2026-11-09", lastLoggedInUser: ACCOUNT, loggedInUsers: [ACCOUNT] }));
    logout();

    const result = await runPromptModeTurn(workDir, { prompt: "x", env });

    assert.equal(result.status, 0, name);
    assert.deepEqual(readPluginConfig(dataDir), { firstLaunchAt: "2026-11-09" }, name);
  }
});

test("the plugin's Copilot config is written only when its accounts change", async () => {
  const nothing = setUp("ok");
  await runPromptModeTurn(nothing.workDir, { prompt: "x", env: nothing.env });
  assert.equal(fs.existsSync(pluginConfigFile(nothing.dataDir)), false);

  const { workDir, dataDir, userHome, env } = setUp("ok");
  writeCopilotConfig(userHome, JSON.stringify({ lastLoggedInUser: ACCOUNT, loggedInUsers: [ACCOUNT] }));
  await runPromptModeTurn(workDir, { prompt: "x", env });
  assert.equal(fs.readFileSync(pluginConfigFile(dataDir), "utf8"), `${JSON.stringify({ lastLoggedInUser: ACCOUNT, loggedInUsers: [ACCOUNT] }, null, 2)}\n`);

  // Copilot formats the file in its own way; the same accounts in it must not cause a rewrite.
  const own = `${CONFIG_HEADER}{"loggedInUsers":[${JSON.stringify(ACCOUNT)}],"firstLaunchAt":"x","lastLoggedInUser":${JSON.stringify(ACCOUNT)}}`;
  fs.writeFileSync(pluginConfigFile(dataDir), own);
  await runPromptModeTurn(workDir, { prompt: "x", env });
  assert.equal(fs.readFileSync(pluginConfigFile(dataDir), "utf8"), own);

  fs.writeFileSync(pluginConfigFile(dataDir), "{ broken");
  await runPromptModeTurn(workDir, { prompt: "x", env });
  assert.deepEqual(readPluginConfig(dataDir), { lastLoggedInUser: ACCOUNT, loggedInUsers: [ACCOUNT] });
});

test("a write run does not touch the plugin's Copilot config", async () => {
  const { workDir, dataDir, userHome, env } = setUp("ok");
  writeCopilotConfig(userHome, JSON.stringify({ lastLoggedInUser: ACCOUNT, loggedInUsers: [ACCOUNT] }));
  const before = `${CONFIG_HEADER}{ "firstLaunchAt": "2026-11-09" }\n`;
  writeCopilotConfig(path.join(dataDir, "copilot-home"), before);

  const result = await runPromptModeTurn(workDir, { prompt: "Fix it.", write: true, env });

  assert.equal(result.status, 0);
  assert.equal(fs.readFileSync(pluginConfigFile(dataDir), "utf8"), before);
});

test("a plugin Copilot config that cannot be written stops a read-only run before Copilot starts", async () => {
  const { workDir, dataDir, userHome, env, runs } = setUp("ok");
  writeCopilotConfig(userHome, JSON.stringify({ lastLoggedInUser: ACCOUNT, loggedInUsers: [ACCOUNT] }));
  // A folder that is not empty cannot be replaced by a rename on any platform.
  fs.mkdirSync(path.join(pluginConfigFile(dataDir), "inside"), { recursive: true });

  await assert.rejects(runPromptModeTurn(workDir, { prompt: "x", env }));
  const auth = await getCopilotAuthStatus(".", { env });

  assert.equal(auth.loggedIn, false);
  assert.equal(auth.requiresGithubAuth, null);
  assert.notEqual(auth.detail, "not logged in");
  assert.deepEqual(runs(), []);
  assert.deepEqual(fs.readdirSync(path.join(dataDir, "copilot-home")), ["config.json"]);
});

test("a read-only run stops when Copilot starts a tool it does not allow", async () => {
  const { workDir, env } = setUp("forbidden-tool");

  const result = await runPromptModeTurn(workDir, { prompt: "Review this.", env });

  assert.equal(result.status, 1);
  assert.match(result.error.message, /"create", which a read-only run does not allow/);
});

test("a read-only run that starts a shell or write tool stops with an error that names the tool", async () => {
  for (const tool of ["bash", "powershell", "create", "edit", "apply_patch"]) {
    const { workDir, env } = setUp("forbidden-tool", { FAKE_COPILOT_TOOL: tool });

    const result = await runPromptModeTurn(workDir, { prompt: "Review this.", env });

    assert.equal(result.status, 1, tool);
    assert.match(result.error.message, new RegExp(`"${tool}", which a read-only run does not allow`));
  }
});

test("a run fails on a line that is not JSON, on output cut off before the result, and on a failed result", async () => {
  const bad = setUp("bad-json");
  const badJson = await runPromptModeTurn(bad.workDir, { prompt: "x", env: bad.env });
  assert.equal(badJson.status, 1);
  assert.match(badJson.error.message, /this is not json/);

  const cut = setUp("truncated");
  const truncated = await runPromptModeTurn(cut.workDir, { prompt: "x", env: cut.env });
  assert.equal(truncated.status, 1);
  assert.match(truncated.error.message, /before it sent a result \(exit 1\)\.\nfake copilot: connection lost/);

  const failed = setUp("fail");
  const failedResult = await runPromptModeTurn(failed.workDir, { prompt: "x", env: failed.env });
  assert.equal(failedResult.status, 1);
  assert.equal(failedResult.error, null);
  assert.equal(failedResult.stderr, "fake copilot: model request failed");
});

test("a process that hangs after a successful result still counts as a success", async () => {
  const { workDir, env } = setUp("hang-after-result");

  const result = await runPromptModeTurn(workDir, { prompt: "x", env, resultGraceMs: 200 });

  assert.equal(result.status, 0);
  assert.equal(result.finalMessage, "Fake Copilot answer.");
});

test("a run whose start guard declines never starts Copilot and reports no session to resume", async () => {
  const { workDir, env, runs } = setUp("ok");
  const events = [];

  await assert.rejects(
    runPromptModeTurn(workDir, { prompt: "x", env, guardStart: () => {}, onProgress: (event) => events.push(event) }),
    /cancelled or removed before Copilot started/
  );
  assert.deepEqual(runs(), []);
  assert.ok(!events.some((event) => event?.threadId), JSON.stringify(events));
});

test("a run whose start guard fails after the start stops the new Copilot before it reports the error", async () => {
  const { workDir, env } = setUp("hang");
  let copilotPid = null;

  await assert.rejects(
    runPromptModeTurn(workDir, {
      prompt: "x",
      env,
      guardStart: (start) => {
        copilotPid = start();
        throw new Error("the state save failed");
      }
    }),
    /the state save failed/
  );
  assert.ok(copilotPid > 0);
  await waitFor(() => !isAlive(copilotPid));
});

test("a run whose start guard fails and whose Copilot cannot be stopped names that process", async () => {
  const { workDir, env } = setUp("hang");
  let copilotPid = null;

  try {
    await assert.rejects(
      runPromptModeTurn(workDir, {
        prompt: "x",
        env,
        guardStart: (start) => {
          copilotPid = start();
          throw new Error("the state save failed.");
        },
        terminateImpl: async () => {
          throw new Error("taskkill failed");
        }
      }),
      (error) => {
        assert.equal(
          error.message,
          `the state save failed. Copilot (process ${copilotPid}) could not be stopped either (taskkill failed); stop it by hand.`
        );
        return true;
      }
    );
    assert.ok(isAlive(copilotPid));
  } finally {
    await terminateProcessTree(copilotPid);
  }
});

test("the latest task thread is the newest finished task of the same mode", () => {
  const previousDataDir = process.env.CLAUDE_PLUGIN_DATA;
  process.env.CLAUDE_PLUGIN_DATA = makeTempDir();
  try {
    const workspace = makeTempDir();
    const at = (minute) => new Date(Date.UTC(2026, 0, 1, 0, minute)).toISOString();
    updateState(workspace, (state) => {
      state.jobs = [
        { id: "task-read-old", jobClass: "task", status: "completed", write: false, threadId: "s-read-old", updatedAt: at(1) },
        { id: "task-read-new", jobClass: "task", status: "failed", write: false, threadId: "s-read-new", updatedAt: at(2) },
        { id: "task-write", jobClass: "task", status: "completed", write: true, threadId: "s-write", updatedAt: at(3) },
        { id: "task-running", jobClass: "task", status: "running", write: false, threadId: "s-running", updatedAt: at(4) },
        { id: "review-new", jobClass: "review", status: "completed", threadId: "s-review", updatedAt: at(5) }
      ];
    });

    assert.deepEqual(findLatestTaskThread(workspace), { id: "s-read-new" });
    assert.deepEqual(findLatestTaskThread(workspace, { write: true }), { id: "s-write" });
    assert.equal(findLatestTaskThread(makeTempDir(), { write: true }), null);
  } finally {
    if (previousDataDir === undefined) {
      delete process.env.CLAUDE_PLUGIN_DATA;
    } else {
      process.env.CLAUDE_PLUGIN_DATA = previousDataDir;
    }
  }
});

test("a run refuses to start when Copilot is missing, too old or its version cannot be read", async () => {
  const missingEnv = buildEnv(makeTempDir(), { PATH: makeTempDir() });
  await assert.rejects(runPromptModeTurn(".", { prompt: "x", env: missingEnv }), /not installed.*Install it with/);

  const old = setUp("old-version");
  await assert.rejects(
    runPromptModeTurn(old.workDir, { prompt: "x", env: old.env }),
    /1\.0\.92 is not supported\. Update it with the tool that installed it/
  );
  assert.deepEqual(old.runs(), []);

  const unreadable = setUp("unreadable-version");
  await assert.rejects(runPromptModeTurn(unreadable.workDir, { prompt: "x", env: unreadable.env }), (error) => {
    assert.match(error.message, /cannot start .*Check that `copilot --no-auto-update --version` works/);
    assert.doesNotMatch(error.message, /Install it/);
    return true;
  });
});

test("the login check runs one read-only prompt in the plugin data folder", async () => {
  const { dataDir, env, runs } = setUp("ok");

  const auth = await getCopilotAuthStatus(".", { env });

  assert.equal(auth.loggedIn, true);
  assert.equal(auth.verified, true);
  assert.equal(auth.detail, "logged in");
  const [run] = runs();
  assert.equal(fs.realpathSync(run.cwd), fs.realpathSync(dataDir));
  assert.ok(run.args.includes("--available-tools=view,glob,grep"));
  assert.ok(run.args.includes("--deny-tool=read(.[gG][iI][tT])"));
  assert.ok(run.args.includes("--deny-tool=read(.[gG][iI][tT]/**)"));
});

test("the login check reports no login from Copilot's real output", async () => {
  const { env } = setUp("not-logged-in");

  const auth = await getCopilotAuthStatus(".", { env });

  assert.equal(auth.loggedIn, false);
  assert.equal(auth.detail, "not logged in");
  assert.equal(auth.requiresGithubAuth, true);
});

test("a login check that fails for another reason reports it on one line, not as a missing login", async () => {
  const { env } = setUp("truncated");

  const auth = await getCopilotAuthStatus(".", { env });

  assert.equal(auth.loggedIn, false);
  assert.equal(auth.detail, "Copilot stopped before it sent a result (exit 1). fake copilot: connection lost");
  assert.equal(auth.requiresGithubAuth, null);
});

test("a login check that hangs is stopped at its time limit", async () => {
  const { env } = setUp("hang");

  const auth = await getCopilotAuthStatus(".", { env, timeoutMs: 300 });

  assert.equal(auth.loggedIn, false);
  assert.match(auth.detail, /did not finish within 0\.3 seconds/);
});

test("the login check reuses a version result that it is given", async () => {
  const { env, runs } = setUp("ok");
  const availability = { available: false, detail: "given result", version: null, missing: true };

  const auth = await getCopilotAuthStatus(".", { env, availability });

  assert.equal(auth.available, false);
  assert.equal(auth.detail, "given result");
  assert.deepEqual(runs(), []);
});

test("a BYOK provider counts as logged in without a GitHub login check", async () => {
  const { env, runs } = setUp("not-logged-in", {
    COPILOT_PROVIDER_BASE_URL: "http://localhost:11434/v1",
    COPILOT_PROVIDER_TYPE: "anthropic"
  });

  const auth = await getCopilotAuthStatus(".", { env });

  assert.equal(auth.loggedIn, true);
  assert.equal(auth.source, "byok");
  assert.equal(auth.provider, "anthropic");
  assert.deepEqual(runs(), []);
});

test("a task's session name holds no character that Copilot CLI refuses, and keeps the rest", () => {
  const PREFIX = "Copilot Companion Task";
  for (const control of ["\u0000", "\u0001", "\u0008", "\u001f", "\u007f"]) {
    assert.equal(buildPersistentTaskThreadName(`fix${control}it`), `${PREFIX}: fix it`, JSON.stringify(control));
  }
  assert.equal(buildPersistentTaskThreadName('Say "hi" now'), `${PREFIX}: Say hi now`);
  for (const empty of ['""', "", " \t\n"]) {
    assert.equal(buildPersistentTaskThreadName(empty), PREFIX, JSON.stringify(empty));
  }
  assert.ok(buildPersistentTaskThreadName("😀".repeat(60)).length <= 100);
  assert.equal(buildPersistentTaskThreadName("it's `x` \\ café"), `${PREFIX}: it's \`x\` \\ café`);
});

test("the fake Copilot CLI refuses the session names that Copilot CLI 1.0.95 refuses", () => {
  const binDir = makeTempDir();
  const { scriptPath } = installFakeCopilot(binDir);
  const runFake = (name) =>
    spawnSync(process.execPath, [scriptPath, "--output-format", "json", `--name=${name}`], {
      input: "Reply OK",
      encoding: "utf8",
      env: buildEnv(binDir)
    });
  const refused = {
    'a"b': "Session name must not contain double quotes.",
    "a\tb": "Session name must not contain control characters.",
    "a\u0001b": "Session name must not contain control characters.",
    "a\u007fb": "Session name must not contain control characters.",
    ["x".repeat(101)]: "Session name must be 100 characters or less.",
    ["😀".repeat(60)]: "Session name must be 100 characters or less.",
    "": "Session name cannot be empty."
  };
  for (const [name, message] of Object.entries(refused)) {
    const result = runFake(name);
    assert.equal(result.status, 1, JSON.stringify(name));
    assert.equal(result.stderr, `${message}\n`, JSON.stringify(name));
    assert.equal(result.stdout, "", JSON.stringify(name));
  }
  for (const name of ["a'b", "café", "x".repeat(100)]) {
    const result = runFake(name);
    assert.equal(result.status, 0, `${JSON.stringify(name)}: ${result.stderr}`);
  }
});
