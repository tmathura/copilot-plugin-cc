// Changed from upstream codex-plugin-cc (Apache-2.0): ported from codex.mjs for the Copilot CLI in
// prompt mode. This module alone builds Copilot arguments and decides permissions. It has no broker,
// no session transfer and no thread list, so the latest task comes from the plugin's job state, never
// a review gate job; the login check is one tiny read-only prompt, and a caller can start Copilot
// inside its own locked step; a task's session name has a space in place of each character that
// Copilot CLI refuses; a read-only run first copies the logged-in account names, never a token, into
// the plugin's Copilot folder, and does not pass on RIPGREP_CONFIG_PATH; on Windows, a named pipe is held
// while Copilot runs, so that a later stop can tell its pid from a reused one; a finished run whose
// Copilot cannot be stopped keeps its answer and counts as failed.
/**
 * @typedef {import("./prompt-mode-protocol").PromptModeEvent} PromptModeEvent
 * @typedef {import("./prompt-mode-protocol").ResultEvent} ResultEvent
 * @typedef {((update: string | { message: string, phase: string | null, threadId?: string | null, turnId?: string | null, stderrMessage?: string | null, logTitle?: string | null, logBody?: string | null }) => void)} ProgressReporter
 * @typedef {{
 *   sessionId: string,
 *   write: boolean,
 *   turnId: string | null,
 *   result: ResultEvent | null,
 *   lastAgentMessage: string,
 *   lastTurnMessage: string,
 *   reasoningSummary: string[],
 *   error: Error | null,
 *   stderr: string,
 *   tools: Map<string, { toolName: string, command: string }>,
 *   commandExecutions: Array<{ command: string, success: boolean }>,
 *   onProgress: ProgressReporter | null
 * }} TurnCaptureState
 */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { isDeepStrictEqual } from "node:util";

import { readJsonFile } from "./fs.mjs";
import { CopilotPromptModeClient, runShortCommand } from "./prompt-mode.mjs";
import { holdChild, resolveLauncher } from "./process.mjs";
import { ensurePluginDataDir, hasPendingStop, listJobs, resolvePluginDataDir, writeFileAtomic } from "./state.mjs";

const TASK_THREAD_PREFIX = "Copilot Companion Task";
const DEFAULT_CONTINUE_PROMPT =
  "Continue from the current thread state. Pick the next highest-value step and follow through until the task is resolved.";
const MIN_COPILOT_VERSION = [1, 0, 93];
const INSTALL_HINT = "Install it with `npm install -g @github/copilot`, then rerun `/copilot:setup`.";
// An npm install cannot update a WinGet or Homebrew install, and `copilot update` only fills the
// update cache, which --no-auto-update ignores.
export const UPDATE_HINT =
  "Update it with the tool that installed it (for an npm install: `npm install -g @github/copilot`), then rerun `/copilot:setup`.";
export const CHECK_HINT = "Check that `copilot --no-auto-update --version` works, then rerun `/copilot:setup`.";
const LOGIN_HINT = "Run `/copilot:setup` to check the login and see how to log in.";
const READ_ONLY_TOOLS = ["view", "glob", "grep"];
// Copilot shows its search tool to some models as "rg"; "grep" in --available-tools covers both names.
const READ_ONLY_TOOL_NAMES = [...READ_ONLY_TOOLS, "rg"];
const WRITE_TOOLS = ["create", "edit", "apply_patch"];
const SHELL_TOOLS = new Set(["bash", "powershell"]);
// Copilot redacts GITHUB_TOKEN and COPILOT_GITHUB_TOKEN by itself, but not these.
const SECRET_ENV_VARS = ["GH_TOKEN", "COPILOT_PROVIDER_API_KEY", "COPILOT_PROVIDER_BEARER_TOKEN"];
// An inherited allow-all or prompt-mode opt-in would widen every run, read-only runs too.
const SCRUBBED_ENV_VARS = [
  "COPILOT_ALLOW_ALL",
  "GITHUB_COPILOT_PROMPT_MODE_REPO_HOOKS",
  "GITHUB_COPILOT_PROMPT_MODE_WORKSPACE_MCP",
  "GITHUB_COPILOT_PROMPT_MODE_EXTENSIONS"
];
const TOKEN_ENV_VARS = ["COPILOT_GITHUB_TOKEN", "GH_TOKEN", "GITHUB_TOKEN"];
const LOGIN_CHECK_PROMPT = "Reply with the single word OK.";
// A stalled model request must not hang setup; the check answers in a few seconds when it works.
const LOGIN_CHECK_TIMEOUT_MS = 60 * 1000;
const VERSION_CHECK_TIMEOUT_MS = 30 * 1000;
const NOT_LOGGED_IN_PATTERN = /No authentication information found/i;
const BUILTIN_PROVIDER_LABELS = new Map([
  ["openai", "OpenAI"],
  ["azure", "Azure"],
  ["anthropic", "Anthropic"]
]);

export function cleanCopilotStderr(stderr) {
  return stderr
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter(Boolean)
    .join("\n");
}

function shorten(text, limit = 72) {
  const normalized = String(text ?? "").trim().replace(/\s+/g, " ");
  if (!normalized) {
    return "";
  }
  if (normalized.length <= limit) {
    return normalized;
  }
  return `${normalized.slice(0, limit - 3)}...`;
}

// Copilot CLI refuses a --name that holds a double quote or an ASCII control character.
function buildTaskThreadName(prompt) {
  const excerpt = shorten(String(prompt ?? "").replace(/["\u0000-\u001f\u007f]/g, " "), 56);
  return excerpt ? `${TASK_THREAD_PREFIX}: ${excerpt}` : TASK_THREAD_PREFIX;
}

function looksLikeVerificationCommand(command) {
  return /\b(test|tests|lint|build|typecheck|type-check|check|verify|validate|pytest|jest|vitest|cargo test|npm test|pnpm test|yarn test|go test|mvn test|gradle test|tsc|eslint|ruff)\b/i.test(
    command
  );
}

function normalizeReasoningText(text) {
  return String(text ?? "").replace(/\s+/g, " ").trim();
}

function mergeReasoningSections(existingSections, nextSections) {
  const merged = [];
  for (const section of [...existingSections, ...nextSections]) {
    const normalized = normalizeReasoningText(section);
    if (!normalized || merged.includes(normalized)) {
      continue;
    }
    merged.push(normalized);
  }
  return merged;
}

/**
 * @param {ProgressReporter | null | undefined} onProgress
 * @param {string | null | undefined} message
 * @param {string | null | undefined} [phase]
 */
function emitProgress(onProgress, message, phase = null, extra = {}) {
  if (!onProgress || !message) {
    return;
  }
  if (!phase && Object.keys(extra).length === 0) {
    onProgress(message);
    return;
  }
  onProgress({ message, phase, ...extra });
}

function emitLogEvent(onProgress, options = {}) {
  if (!onProgress) {
    return;
  }

  onProgress({
    message: options.message ?? "",
    phase: options.phase ?? null,
    stderrMessage: options.stderrMessage ?? null,
    logTitle: options.logTitle ?? null,
    logBody: options.logBody ?? null
  });
}

function parseVersion(text) {
  const match = /(\d+)\.(\d+)\.(\d+)/.exec(text);
  return match ? match.slice(1, 4).map(Number) : null;
}

function isBelowMinimum(version) {
  for (let index = 0; index < MIN_COPILOT_VERSION.length; index += 1) {
    if (version[index] !== MIN_COPILOT_VERSION[index]) {
      return version[index] < MIN_COPILOT_VERSION[index];
    }
  }
  return false;
}

// Windows treats environment names without case, so a lowercase copy must not slip through.
function withoutEnvVars(env, names) {
  const blocked = new Set(names);
  return Object.fromEntries(Object.entries(env).filter(([key]) => !blocked.has(key.toUpperCase())));
}

export function resolveCopilotHome(env = process.env) {
  return path.join(resolvePluginDataDir(env), "copilot-home");
}

export function buildCopilotEnv(options = {}) {
  const env = options.env ?? process.env;
  if (options.write) {
    return withoutEnvVars(env, SCRUBBED_ENV_VARS);
  }
  // The plugin home has no trusted folders, hooks, saved approvals or MCP servers of the user.
  // A ripgrep config can hold --pre, which makes a search run a program.
  return {
    ...withoutEnvVars(env, [...SCRUBBED_ENV_VARS, "COPILOT_HOME", "RIPGREP_CONFIG_PATH"]),
    COPILOT_HOME: resolveCopilotHome(env)
  };
}

// Copilot starts its config.json with whole-line comments, so the file is not plain JSON. Returns
// null for a file that cannot be read, and a null config for one that is not a JSON object.
function readCopilotConfig(file) {
  let lines;
  try {
    lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  } catch {
    return null;
  }
  const isComment = (line) => line.trimStart().startsWith("//");
  const headerEnd = lines.findIndex((line) => !isComment(line));
  const header = lines.slice(0, headerEnd < 0 ? lines.length : headerEnd);
  try {
    const value = JSON.parse(lines.filter((line) => !isComment(line)).join("\n"));
    return { header, config: value && typeof value === "object" && !Array.isArray(value) ? value : null };
  } catch {
    return { header, config: null };
  }
}

// Field by field, so that no token or other field can come along.
function pickAccount(entry) {
  return typeof entry?.host === "string" && typeof entry?.login === "string"
    ? { host: entry.host, login: entry.login }
    : null;
}

function pickLoggedInAccounts(config) {
  const accounts = {};
  const last = pickAccount(config?.lastLoggedInUser);
  if (last) {
    accounts.lastLoggedInUser = last;
  }
  const users = Array.isArray(config?.loggedInUsers) ? config.loggedInUsers.map(pickAccount).filter(Boolean) : [];
  if (users.length > 0) {
    accounts.loggedInUsers = users;
  }
  return accounts;
}

// Copilot finds a login in the system credential store through the account names in its own
// config.json. The plugin's folder gets those names from the user's folder, and loses them on a logout.
function copyLoggedInAccounts(copilotHome, env) {
  const userHome = env.COPILOT_HOME || path.join(os.homedir(), ".copilot");
  const accounts = pickLoggedInAccounts(readCopilotConfig(path.join(userHome, "config.json"))?.config);
  const file = path.join(copilotHome, "config.json");
  const current = readCopilotConfig(file);
  const { lastLoggedInUser, loggedInUsers, ...rest } = current?.config ?? {};
  const copied = Object.fromEntries(
    Object.entries({ lastLoggedInUser, loggedInUsers }).filter(([, value]) => value !== undefined)
  );
  if (isDeepStrictEqual(copied, accounts)) {
    return;
  }
  const text = [...(current?.header ?? []), JSON.stringify({ ...rest, ...accounts }, null, 2)].join("\n");
  writeFileAtomic(file, `${text}\n`);
}

export function buildCopilotArgs(options = {}) {
  const platform = options.platform ?? process.platform;
  const args = [
    "--output-format",
    "json",
    "--no-ask-user",
    "--no-auto-update",
    `--secret-env-vars=${SECRET_ENV_VARS.join(",")}`
  ];

  if (options.write) {
    const shellTool = platform === "win32" ? "powershell" : "bash";
    args.push(
      `--available-tools=${[...READ_ONLY_TOOLS, ...WRITE_TOOLS, shellTool].join(",")}`,
      "--allow-tool=write,shell",
      "--deny-tool=shell(git push)",
      "--sandbox"
    );
  } else {
    args.push(
      `--available-tools=${READ_ONLY_TOOLS.join(",")}`,
      "--deny-tool=write,shell,memory",
      // Both are needed: the first stops a search in the folder, the second stops reads of the files in it.
      // The brackets match any letter case, for disks that ignore it.
      "--deny-tool=read(.[gG][iI][tT])",
      "--deny-tool=read(.[gG][iI][tT]/**)"
    );
  }

  args.push(options.resumeSessionId ? `--resume=${options.resumeSessionId}` : `--session-id=${options.sessionId}`);
  if (options.model) {
    args.push(`--model=${options.model}`);
  }
  if (options.effort) {
    args.push(`--reasoning-effort=${options.effort}`);
  }
  if (options.name) {
    args.push(`--name=${options.name}`);
  }
  for (const dir of options.addDirs ?? []) {
    args.push(`--add-dir=${dir}`);
  }
  return args;
}

function describeToolStart(toolName, command) {
  if (SHELL_TOOLS.has(toolName)) {
    return {
      message: `Running command: ${shorten(command, 96)}`,
      phase: looksLikeVerificationCommand(command) ? "verifying" : "running"
    };
  }
  return {
    message: `Running tool: ${toolName}.`,
    phase: WRITE_TOOLS.includes(toolName) ? "editing" : "investigating"
  };
}

function describeToolComplete(toolName, command, data) {
  const outcome = data?.success ? "completed" : "failed";
  const errorText = data?.error?.message ? `: ${shorten(data.error.message, 96)}` : "";
  if (SHELL_TOOLS.has(toolName)) {
    return {
      message: `Command ${outcome}: ${shorten(command, 96)}${errorText}`,
      phase: looksLikeVerificationCommand(command) ? "verifying" : "running"
    };
  }
  return {
    message: `Tool ${toolName} ${outcome}${errorText}.`,
    phase: WRITE_TOOLS.includes(toolName) ? "editing" : "investigating"
  };
}

/** @returns {TurnCaptureState} */
function createTurnCaptureState(sessionId, options = {}) {
  return {
    sessionId,
    write: Boolean(options.write),
    turnId: null,
    result: null,
    lastAgentMessage: "",
    lastTurnMessage: "",
    reasoningSummary: [],
    error: null,
    stderr: "",
    tools: new Map(),
    commandExecutions: [],
    onProgress: options.onProgress ?? null
  };
}

/**
 * @param {TurnCaptureState} state
 * @param {PromptModeEvent} event
 * @param {CopilotPromptModeClient} client
 */
function applyTurnEvent(state, event, client) {
  switch (event.type) {
    case "assistant.turn_start":
      state.turnId = event.data?.turnId ?? state.turnId;
      state.lastTurnMessage = "";
      emitProgress(state.onProgress, `Turn started (${state.turnId}).`, "starting", {
        threadId: state.sessionId,
        turnId: state.turnId
      });
      break;
    case "assistant.message": {
      const text = event.data?.content ?? "";
      if (text) {
        state.lastAgentMessage = text;
        state.lastTurnMessage = text;
        emitLogEvent(state.onProgress, {
          message: `Assistant message captured: ${shorten(text, 96)}`,
          logTitle: "Assistant message",
          logBody: text
        });
      }
      break;
    }
    case "assistant.reasoning": {
      const section = normalizeReasoningText(event.data?.content);
      if (section) {
        state.reasoningSummary = mergeReasoningSections(state.reasoningSummary, [section]);
        emitLogEvent(state.onProgress, {
          message: `Reasoning summary captured: ${shorten(section, 96)}`,
          logTitle: "Reasoning summary",
          logBody: `- ${section}`
        });
      }
      break;
    }
    case "tool.execution_start": {
      const toolName = event.data?.toolName ?? "unknown";
      const command = String(event.data?.arguments?.command ?? "");
      state.tools.set(event.data?.toolCallId, { toolName, command });
      // The tool flags should make this impossible; this guards against a change in Copilot.
      if (!state.write && !READ_ONLY_TOOL_NAMES.includes(toolName)) {
        state.error ??= new Error(
          `Copilot started the tool "${toolName}", which a read-only run does not allow. The run was stopped.`
        );
        client.close().catch(() => {});
        break;
      }
      const update = describeToolStart(toolName, command);
      emitProgress(state.onProgress, update.message, update.phase);
      break;
    }
    case "tool.execution_complete": {
      const tool = state.tools.get(event.data?.toolCallId) ?? { toolName: "unknown", command: "" };
      if (SHELL_TOOLS.has(tool.toolName)) {
        state.commandExecutions.push({ command: tool.command, success: Boolean(event.data?.success) });
      }
      const update = describeToolComplete(tool.toolName, tool.command, event.data);
      emitProgress(state.onProgress, update.message, update.phase);
      break;
    }
    case "result":
      state.result = event;
      emitProgress(state.onProgress, `Turn ${event.exitCode === 0 ? "completed" : "failed"}.`, "finalizing");
      break;
    default:
      break;
  }
}

/** @param {CopilotPromptModeClient} client */
async function captureTurn(client, sessionId, options = {}) {
  const state = createTurnCaptureState(sessionId, options);
  client.setEventHandler((event) => applyTurnEvent(state, event, client));

  const exit = await client.exitPromise;
  state.stderr = cleanCopilotStderr(client.stderr);
  if (!state.error) {
    if (exit.error) {
      state.error = exit.error;
    } else if (client.protocolError) {
      state.error = client.protocolError;
    } else if (!state.result) {
      const how = exit.signal ? `signal ${exit.signal}` : `exit ${exit.exitCode}`;
      // Setup knows more than Copilot's own steps, for example a token for a system with no keyring.
      const hint = NOT_LOGGED_IN_PATTERN.test(state.stderr) ? `\n${LOGIN_HINT}` : "";
      state.error = new Error(
        `Copilot stopped before it sent a result (${how}).${state.stderr ? `\n${state.stderr}` : ""}${hint}`
      );
    }
  }
  if (state.error) {
    emitProgress(state.onProgress, `Copilot error: ${state.error.message}`, "failed");
  }
  return state;
}

async function withPromptMode(cwd, options, fn) {
  const launcher = resolveLauncher("copilot", { env: options.env });
  if (!launcher.command) {
    throw new Error(`Copilot CLI is not installed (${launcher.detail}). ${INSTALL_HINT}`);
  }

  /** @type {CopilotPromptModeClient | null} */
  let client = null;
  const start = () => {
    client = CopilotPromptModeClient.start(cwd, {
      command: launcher.command,
      args: [...launcher.args, ...options.args],
      env: options.env,
      prompt: options.prompt,
      resultGraceMs: options.resultGraceMs,
      timeoutMs: options.timeoutMs,
      terminateImpl: options.terminateImpl
    });
    // Before the caller saves the pid, so that its mark can name the pipe.
    holdChild(client.proc);
    return client.proc?.pid ?? null;
  };
  // A job's guard starts Copilot inside its locked state update, so a cancel either sees the Copilot
  // pid or finds a job that never starts Copilot. A guard that declines does not call start.
  try {
    if (options.guardStart) {
      options.guardStart(start);
    } else {
      start();
    }
  } catch (error) {
    // Copilot may have started before the guard failed, for example when its pid could not be saved.
    // No job record holds that pid then, so a failed stop is reported with it.
    const stopError = client ? await client.close().then(() => null, (closeError) => closeError) : null;
    if (stopError) {
      throw new Error(
        `${error.message} Copilot (process ${client.proc.pid}) could not be stopped either (${stopError.message}); stop it by hand.`
      );
    }
    throw error;
  }
  if (!client) {
    throw new Error("The job was cancelled or removed before Copilot started, so Copilot was not started.");
  }
  let turn = null;
  try {
    turn = await fn(client);
  } finally {
    const closeError = await client.close().then(() => null, (error) => error);
    if (closeError) {
      // The run is over, but its Copilot may still run; the job keeps its pid so a cancel can stop it.
      const error = Object.assign(new Error(`Copilot (process ${client.proc.pid}) could not be stopped: ${closeError.message}`), {
        copilotStillRunning: true
      });
      // The failed stop also ends the client with an error. Any other error, or a result that is not a
      // success, means that the run did not finish well, so its text could be only a part of the answer.
      const exit = await client.exitPromise;
      if (turn?.result?.exitCode !== 0 || client.protocolError || turn.error !== exit.error) {
        throw error;
      }
      turn = { ...turn, status: 1, error, copilotStillRunning: true };
    }
  }
  return turn;
}

/** @param {TurnCaptureState} turnState */
export function buildResultStatus(turnState) {
  return !turnState.error && turnState.result?.exitCode === 0 ? 0 : 1;
}

async function runCopilotTurn(cwd, options = {}) {
  const prompt = options.prompt?.trim() || options.defaultPrompt || "";
  if (!prompt) {
    throw new Error("A prompt is required for this Copilot run.");
  }

  const write = Boolean(options.write);
  // A new session gets its id before Copilot starts, so the job knows it at once.
  const sessionId = options.resumeSessionId ?? crypto.randomUUID();
  const env = buildCopilotEnv({ write, env: options.env });
  if (!write) {
    ensurePluginDataDir(options.env);
    fs.mkdirSync(env.COPILOT_HOME, { recursive: true, mode: 0o700 });
    copyLoggedInAccounts(env.COPILOT_HOME, options.env ?? process.env);
  }
  const args = buildCopilotArgs({
    write,
    sessionId,
    resumeSessionId: options.resumeSessionId,
    model: options.model,
    effort: options.effort,
    name: options.threadName,
    addDirs: options.addDirs
  });

  emitProgress(
    options.onProgress,
    options.resumeSessionId ? `Resuming session ${sessionId}.` : "Starting Copilot run.",
    "starting"
  );

  const launch = {
    args,
    env,
    prompt,
    resultGraceMs: options.resultGraceMs,
    timeoutMs: options.timeoutMs,
    guardStart: options.guardStart,
    terminateImpl: options.terminateImpl
  };
  return withPromptMode(cwd, launch, async (client) => {
    // Only now does the session exist, so a job that never started Copilot gets no session to resume.
    emitProgress(options.onProgress, `Session ready (${sessionId}).`, "starting", { threadId: sessionId });
    const turnState = await captureTurn(client, sessionId, { write, onProgress: options.onProgress });
    return {
      status: buildResultStatus(turnState),
      threadId: turnState.result?.sessionId ?? sessionId,
      turnId: turnState.turnId,
      finalMessage: turnState.lastAgentMessage,
      // A turn is one model call; a run whose last turn says nothing has no final answer.
      lastTurnMessage: turnState.lastTurnMessage,
      reasoningSummary: turnState.reasoningSummary,
      result: turnState.result,
      error: turnState.error,
      stderr: turnState.stderr,
      touchedFiles: turnState.result?.usage?.codeChanges?.filesModified ?? [],
      commandExecutions: turnState.commandExecutions
    };
  });
}

function formatUnavailableError(availability) {
  if (availability.missing) {
    return `Copilot CLI is not installed (${availability.detail}). ${INSTALL_HINT}`;
  }
  if (availability.version) {
    return `Copilot CLI ${availability.version} is not supported. ${UPDATE_HINT}`;
  }
  return `Copilot CLI cannot start (${availability.detail}). ${CHECK_HINT}`;
}

function buildAuthStatus(fields = {}) {
  return {
    available: true,
    loggedIn: false,
    detail: "not authenticated",
    source: "unknown",
    authMethod: null,
    verified: null,
    requiresGithubAuth: null,
    provider: null,
    ...fields
  };
}

async function runVersionProbe(cwd, env, timeoutMs) {
  const launcher = resolveLauncher("copilot", { env });
  if (!launcher.command) {
    // A copilot.cmd that exists but is not an npm shim is a broken install, not a missing one.
    return { available: false, detail: launcher.detail, missing: launcher.detail === "not found" };
  }

  const run = await runShortCommand(cwd, {
    command: launcher.command,
    args: [...launcher.args, "--no-auto-update", "--version"],
    env,
    timeoutMs
  });
  const stdout = run.stdout.trim();
  const stderr = run.stderr.trim();
  if (run.timedOut) {
    return { available: false, detail: `copilot --version did not answer within ${timeoutMs / 1000} seconds` };
  }
  if (run.error) {
    const code = /** @type {NodeJS.ErrnoException} */ (run.error).code;
    return code === "ENOENT"
      ? { available: false, detail: "not found", missing: true }
      : { available: false, detail: run.error.message };
  }
  if (run.exitCode !== 0) {
    return { available: false, detail: stderr || stdout || (run.signal ? `signal ${run.signal}` : `exit ${run.exitCode}`) };
  }
  return { available: true, detail: stdout || stderr || "ok" };
}

// The version check runs the same launch as a real run: --no-auto-update makes Copilot ignore a newer
// build in its package cache, which a bare --version could report. `missing` is true only when no
// Copilot program was found, so setup offers an install only then.
export async function getCopilotAvailability(cwd, options = {}) {
  const status = await runVersionProbe(cwd, options.env ?? process.env, options.timeoutMs ?? VERSION_CHECK_TIMEOUT_MS);
  if (!status.available) {
    return { available: false, detail: status.detail, version: null, missing: Boolean(status.missing) };
  }

  const firstLine = status.detail.split(/\r?\n/)[0].trim().replace(/\.$/, "");
  const version = parseVersion(firstLine);
  if (!version) {
    return {
      available: false,
      detail: `cannot read the Copilot version from "${firstLine}"`,
      version: null,
      missing: false
    };
  }
  if (isBelowMinimum(version)) {
    return {
      available: false,
      detail: `${firstLine} is not supported; Copilot CLI ${MIN_COPILOT_VERSION.join(".")} or later is needed`,
      version: version.join("."),
      missing: false
    };
  }
  return { available: true, detail: firstLine, version: version.join("."), missing: false };
}

export function getSessionRuntimeStatus() {
  return {
    mode: "direct",
    label: "direct startup",
    detail: "Each review or task command starts its own Copilot process.",
    endpoint: null
  };
}

export async function getCopilotAuthStatus(cwd, options = {}) {
  const env = options.env ?? process.env;
  // Setup passes the result it already has, so a stalled CLI costs one version limit, not two.
  const availability = options.availability ?? (await getCopilotAvailability(cwd, { env }));
  if (!availability.available) {
    return buildAuthStatus({ available: false, detail: availability.detail, source: "availability" });
  }

  if (env.COPILOT_PROVIDER_BASE_URL?.trim()) {
    const providerId = env.COPILOT_PROVIDER_TYPE?.trim().toLowerCase() || "openai";
    const providerLabel = BUILTIN_PROVIDER_LABELS.get(providerId) ?? providerId;
    return buildAuthStatus({
      loggedIn: true,
      detail: `${providerLabel} provider (BYOK) is configured and does not require GitHub authentication`,
      source: "byok",
      authMethod: "byok",
      verified: false,
      requiresGithubAuth: false,
      provider: providerId
    });
  }

  try {
    // A neutral folder: the check must not read the workspace or trust it.
    const checkDir = ensurePluginDataDir(env);
    const run = await runCopilotTurn(checkDir, {
      prompt: LOGIN_CHECK_PROMPT,
      env,
      resultGraceMs: options.resultGraceMs,
      timeoutMs: options.timeoutMs ?? LOGIN_CHECK_TIMEOUT_MS
    });
    if (run.status === 0) {
      // Copilot falls back to a stored login when a token is invalid, so a set token proves nothing.
      const tokenVar = TOKEN_ENV_VARS.find((name) => env[name]?.trim()) ?? null;
      return buildAuthStatus({
        loggedIn: true,
        detail: tokenVar ? `logged in; ${tokenVar} is set` : "logged in",
        source: "login-check",
        verified: true,
        requiresGithubAuth: true
      });
    }
    if (NOT_LOGGED_IN_PATTERN.test(run.stderr)) {
      return buildAuthStatus({ detail: "not logged in", source: "login-check", requiresGithubAuth: true });
    }
    return buildAuthStatus({ detail: oneLine(run.error?.message || run.stderr || "login check failed"), source: "login-check" });
  } catch (error) {
    return buildAuthStatus({
      detail: oneLine(error instanceof Error ? error.message : String(error)),
      source: "login-check"
    });
  }
}

// The setup report shows the detail as one list item.
function oneLine(text) {
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).join(" ");
}

export async function ensureCopilotAvailable(cwd, options = {}) {
  const availability = await getCopilotAvailability(cwd, { env: options.env });
  if (!availability.available) {
    throw new Error(formatUnavailableError(availability));
  }
}

export async function runPromptModeTurn(cwd, options = {}) {
  await ensureCopilotAvailable(cwd, options);
  return runCopilotTurn(cwd, options);
}

// Prompt mode has no turn interrupt that another process can send; cancel stops the process tree.
export async function interruptPromptModeTurn() {
  return { attempted: false, interrupted: false, transport: null, detail: "prompt mode has no turn interrupt" };
}

// Prompt mode has no session list, so the plugin's job state is the record of task sessions. A session
// lives in the Copilot home of the mode that made it, so only a task of the same mode can be resumed.
export function findLatestTaskThread(cwd, options = {}) {
  const write = Boolean(options.write);
  const job = [...listJobs(cwd)]
    .sort((left, right) => String(right.updatedAt ?? "").localeCompare(String(left.updatedAt ?? "")))
    .find(
      (entry) =>
        entry.jobClass === "task" &&
        !entry.stopGateRunId &&
        entry.threadId &&
        Boolean(entry.write) === write &&
        entry.status !== "queued" &&
        entry.status !== "running" &&
        !hasPendingStop(entry)
    );
  return job ? { id: job.threadId } : null;
}

export function buildPersistentTaskThreadName(prompt) {
  return buildTaskThreadName(prompt);
}

// Copilot's built-in reviewer gets the diff in the prompt: with only the read tools it cannot run git.
export async function runPromptModeReview(cwd, options = {}) {
  const result = await runPromptModeTurn(cwd, { ...options, write: false, resumeSessionId: null });
  return { ...result, reviewText: result.finalMessage };
}

// Prompt mode has no output schema setting, so the model may wrap its JSON in one code fence.
function stripCodeFence(text) {
  const match = /^\s*```[\w-]*[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*```\s*$/.exec(text);
  return match ? match[1] : text;
}

// The caller reads an answer only when this finds exactly one block, so a fence left open gives null,
// not the blocks before it.
function fencedBlocks(text) {
  const blocks = [];
  let open = null;
  for (const line of text.split(/\r?\n/)) {
    if (open === null) {
      if (/^[ \t]*```[\w-]*[ \t]*$/.test(line)) {
        open = [];
      }
    } else if (/^[ \t]*```[ \t]*$/.test(line)) {
      blocks.push(open.join("\n"));
      open = null;
    } else {
      open.push(line);
    }
  }
  return open === null ? blocks : null;
}

export function parseStructuredOutput(rawOutput, fallback = {}) {
  if (!rawOutput) {
    return {
      parsed: null,
      parseError: fallback.failureMessage ?? "Copilot did not return a final structured message.",
      rawOutput: rawOutput ?? "",
      ...fallback
    };
  }

  try {
    return {
      parsed: JSON.parse(stripCodeFence(rawOutput)),
      parseError: null,
      rawOutput,
      ...fallback
    };
  } catch (error) {
    // Only an answer with exactly one fenced block is read; any other answer keeps the first error.
    const blocks = fencedBlocks(rawOutput);
    if (blocks?.length === 1) {
      try {
        return { parsed: JSON.parse(blocks[0]), parseError: null, rawOutput, ...fallback };
      } catch {
        // The block is not JSON either; the first error stays.
      }
    }
    return {
      parsed: null,
      parseError: error.message,
      rawOutput,
      ...fallback
    };
  }
}

export function readOutputSchema(schemaPath) {
  return readJsonFile(schemaPath);
}

function matchesSchemaType(value, type) {
  switch (type) {
    case "object":
      return value !== null && typeof value === "object" && !Array.isArray(value);
    case "array":
      return Array.isArray(value);
    case "string":
      return typeof value === "string";
    case "integer":
      return Number.isInteger(value);
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "boolean":
      return typeof value === "boolean";
    default:
      return false;
  }
}

// Codex enforced the schema itself. Copilot cannot, so the review checks the keywords its schema uses.
export function validateReviewOutput(value, schema, at = "") {
  const where = at ? `\`${at}\`` : "The review output";
  if (schema.type && !matchesSchemaType(value, schema.type)) {
    return `${where} must be of type ${schema.type}.`;
  }
  if (schema.enum && !schema.enum.includes(value)) {
    return `${where} must be one of: ${schema.enum.join(", ")}.`;
  }
  if (typeof value === "string" && schema.minLength !== undefined && [...value].length < schema.minLength) {
    return `${where} must have at least ${schema.minLength} character(s).`;
  }
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) {
      return `${where} must be at least ${schema.minimum}.`;
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      return `${where} must be at most ${schema.maximum}.`;
    }
  }
  if (Array.isArray(value) && schema.items) {
    for (const [index, item] of value.entries()) {
      const error = validateReviewOutput(item, schema.items, `${at}[${index}]`);
      if (error) {
        return error;
      }
    }
  }
  if (matchesSchemaType(value, "object")) {
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(value, key)) {
        return `${where} is missing \`${key}\`.`;
      }
    }
    for (const [key, item] of Object.entries(value)) {
      // An own-property check: a field named like an inherited name such as `constructor` is unknown too.
      const property = schema.properties && Object.hasOwn(schema.properties, key) ? schema.properties[key] : null;
      if (!property) {
        if (schema.additionalProperties === false) {
          return `${where} has the unknown field \`${key}\`.`;
        }
        continue;
      }
      const error = validateReviewOutput(item, property, at ? `${at}.${key}` : key);
      if (error) {
        return error;
      }
    }
  }
  return null;
}

export { DEFAULT_CONTINUE_PROMPT, TASK_THREAD_PREFIX };
