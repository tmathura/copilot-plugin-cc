// Changed from upstream codex-plugin-cc (Apache-2.0): fakes the copilot CLI in prompt mode instead of
// the codex app server.
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import { writeExecutable } from "./helpers.mjs";

// Copied from Copilot CLI 1.0.93 with no login available (stderr, exit 1, nothing on stdout).
export const NOT_LOGGED_IN_STDERR = [
  "Error: No authentication information found.",
  "",
  "Copilot can be authenticated with GitHub using an OAuth Token or a Fine-Grained Personal Access Token.",
  "",
  "To authenticate, you can use any of the following methods:",
  "  • Start 'copilot' and run the '/login' command",
  "  • Set the COPILOT_GITHUB_TOKEN, GH_TOKEN, or GITHUB_TOKEN environment variable",
  "  • Run 'gh auth login' to authenticate with the GitHub CLI",
  ""
].join("\n");

// Behaviours:
//   ok                  a turn with one tool call (view, or FAKE_COPILOT_TOOL), an answer and a
//                       result, plus a JSON line that is not an event
//   old-version         --version reports 1.0.92
//   pinned-old-version  1.0.99 without --no-auto-update, 1.0.92 with it
//   unreadable-version  --version prints no version number
//   hang-version        --version starts a child with the same pipes, and neither answers
//   not-logged-in       the real "no authentication" output
//   bad-json            a line that is not JSON, then exits
//   truncated           exits 1 before the result event
//   fail                sends reasoning, FAKE_COPILOT_ANSWER if set, a result with exitCode 1, then
//                       exits 1
//   fail-silent         sends FAKE_COPILOT_ANSWER if set and a result with exitCode 2, then exits 2 with
//                       nothing on stderr
//   forbidden-tool      sends FAKE_COPILOT_ANSWER if set, starts a child and the create tool (or
//                       FAKE_COPILOT_TOOL), then runs until killed
//   no-final-message    a turn with a message (FAKE_COPILOT_ANSWER if set), then a last turn with
//                       only reasoning, a warning on stderr, and a successful result
//   empty-last-turn     a turn with reasoning, a valid approve verdict and a tool call, then a last turn
//                       whose message is empty, and a successful result
//   empty-then-cancelled
//                       like empty-last-turn, and the next --version marks every job in the plugin's
//                       state files cancelled
//   hang                starts a child, then runs until killed
//   hang-ignore-sigterm like hang, but ignores SIGTERM
//   hang-after-result   a full successful turn, starts a child, then runs until killed
//   open-output         starts a child that holds the output pipe for 30 seconds, in a process group of
//                       its own, then a full successful turn, and exits
//   write-attempt       writes a file in its working folder if the create tool is available
//   reject-flags        rejects its arguments and exits 1 before it reads the prompt
// Every run records its arguments, environment, prompt, pid and the files of each --add-dir folder
// (base64, so the bytes stay exact). Each child that a run starts is recorded with the run's pid.
// Every --version call records its working folder.
// After the record, like Copilot CLI 1.0.95, a run exits 1 for a --name that is empty, longer than
// 100 characters, or holds a double quote or an ASCII control character.
// FAKE_COPILOT_ANSWER replaces the final answer text. FAKE_COPILOT_EARLIER gives the first turn's
// message, which comes with the tool call. FAKE_COPILOT_RESUME_BEHAVIOR replaces the behaviour of a run
// that is started with --resume=. FAKE_COPILOT_CRLF ends each event line with CRLF.
// FAKE_COPILOT_EMPTY_TEXT gives the text of the empty last message of empty-last-turn, such as white space.
// FAKE_COPILOT_AFTER_RESULT gives a line that hang-after-result writes after its result.
// FAKE_COPILOT_CHILD_LINE makes open-output send no turn and no result; its child writes this line, if it
// is not empty, a moment after Copilot has exited. With FAKE_COPILOT_CHILD_GATE, a path, the text can hold
// more lines: the child writes line n (from 0) when the file <path>n exists, and then makes <path>n.written.
// FAKE_COPILOT_CHILD_REPEAT gives a line that the child of open-output writes every 20 ms after Copilot has
// exited, until the child ends.
// FAKE_COPILOT_EXIT gives the exit code of open-output, or "never" to run until killed.
// FAKE_COPILOT_DENIED makes Copilot refuse the tool call of a normal turn, with this error message.
export function installFakeCopilot(binDir, behavior = "ok") {
  const scriptPath = path.join(binDir, "copilot");
  const recordPath = path.join(binDir, "fake-copilot-runs.jsonl");
  const source = `#!/usr/bin/env node
const fs = require("node:fs");
const { spawn } = require("node:child_process");

const args = process.argv.slice(2);
const BEHAVIOR =
  (args.some((arg) => arg.startsWith("--resume=")) && process.env.FAKE_COPILOT_RESUME_BEHAVIOR) ||
  process.env.FAKE_COPILOT_BEHAVIOR ||
  ${JSON.stringify(behavior)};
const RECORD_PATH = ${JSON.stringify(recordPath)};
const PIDS_PATH = ${JSON.stringify(path.join(binDir, "fake-copilot-pids.jsonl"))};
const CHILDREN_PATH = ${JSON.stringify(path.join(binDir, "fake-copilot-children.jsonl"))};
const VERSION_CALLS_PATH = ${JSON.stringify(path.join(binDir, "fake-copilot-version-calls.jsonl"))};
const NOT_LOGGED_IN_STDERR = ${JSON.stringify(NOT_LOGGED_IN_STDERR)};

if (args.includes("--version")) {
  fs.appendFileSync(VERSION_CALLS_PATH, JSON.stringify(process.cwd()) + "\\n");
}

if (args.includes("--version") && BEHAVIOR === "hang-version") {
  // Like the npm loader: a native child that inherits the pipes, and both stall.
  const child = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "inherit" });
  fs.appendFileSync(PIDS_PATH, JSON.stringify([process.pid, child.pid]) + "\\n");
  setInterval(() => {}, 1000);
  return;
}
if (args.includes("--version") && BEHAVIOR === "unreadable-version") {
  console.log("GitHub Copilot CLI dev build");
  process.exit(0);
}
if (args.includes("--version") && BEHAVIOR === "empty-then-cancelled" && fs.existsSync(RECORD_PATH)) {
  const stateRoot = process.env.CLAUDE_PLUGIN_DATA + "/state";
  for (const workspace of fs.readdirSync(stateRoot)) {
    const stateFile = stateRoot + "/" + workspace + "/state.json";
    const state = JSON.parse(fs.readFileSync(stateFile, "utf8"));
    state.jobs.forEach((job) => (job.status = "cancelled"));
    fs.writeFileSync(stateFile, JSON.stringify(state));
  }
}
if (args.includes("--version")) {
  let version = BEHAVIOR === "old-version" ? "1.0.92" : "1.0.93";
  if (BEHAVIOR === "pinned-old-version") {
    version = args.includes("--no-auto-update") ? "1.0.92" : "1.0.99";
  }
  console.log("GitHub Copilot CLI " + version + ".");
  console.log("Run 'copilot update' to check for updates.");
  process.exit(0);
}
if (args.includes("--help")) {
  console.log("Usage: copilot [OPTIONS] [COMMAND]");
  process.exit(0);
}
if (!args.includes("--output-format") || args[args.indexOf("--output-format") + 1] !== "json") {
  console.error("fake copilot: unsupported arguments: " + args.join(" "));
  process.exit(1);
}

if (BEHAVIOR === "reject-flags") {
  console.error("error: unknown option '" + args.find((arg) => arg.startsWith("--available-tools")) + "'");
  process.exit(1);
}

function readAddDirFiles() {
  const files = {};
  for (const arg of args.filter((value) => value.startsWith("--add-dir="))) {
    const dir = arg.slice("--add-dir=".length);
    for (const name of fs.readdirSync(dir)) {
      files[name] = fs.readFileSync(dir + "/" + name).toString("base64");
    }
  }
  return files;
}

function emit(event) {
  process.stdout.write(JSON.stringify(event) + (process.env.FAKE_COPILOT_CRLF ? "\\r\\n" : "\\n"));
}

function startChild() {
  const child = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" });
  fs.appendFileSync(CHILDREN_PATH, JSON.stringify([process.pid, child.pid]) + "\\n");
  return child;
}

function runForever() {
  setInterval(() => {}, 1000);
}

// Copilot CLI 1.0.95 refuses these --name values before it starts.
function sessionNameRefusal() {
  const flag = args.find((arg) => arg.startsWith("--name="));
  if (flag === undefined) {
    return null;
  }
  const name = flag.slice("--name=".length);
  if (!name) {
    return "Session name cannot be empty.";
  }
  if (name.length > 100) {
    return "Session name must be 100 characters or less.";
  }
  if (name.includes('"')) {
    return "Session name must not contain double quotes.";
  }
  if (/[\\u0000-\\u001f\\u007f]/.test(name)) {
    return "Session name must not contain control characters.";
  }
  return null;
}

function sessionId() {
  const flag = args.find((arg) => arg.startsWith("--session-id=") || arg.startsWith("--resume="));
  return flag ? flag.slice(flag.indexOf("=") + 1) : "fake-session";
}

function emitTurn() {
  const toolName = process.env.FAKE_COPILOT_TOOL ?? "view";
  const denied = process.env.FAKE_COPILOT_DENIED;
  const outcome = denied ? { success: false, error: { message: denied, code: "denied" } } : { success: true };
  emit({ type: "session.tools_updated", data: { model: "fake-model" }, ephemeral: true });
  process.stdout.write("null\\n");
  emit({ type: "assistant.turn_start", data: { turnId: "0" } });
  emit({ type: "assistant.reasoning", data: { content: "Looked at the request." } });
  emit({ type: "assistant.message", data: { content: process.env.FAKE_COPILOT_EARLIER ?? "", toolRequests: [{ toolCallId: "call-1", name: toolName }] } });
  emit({ type: "tool.execution_start", data: { toolCallId: "call-1", toolName, arguments: { path: "a.txt" } } });
  emit({ type: "tool.execution_complete", data: { toolCallId: "call-1", ...outcome } });
  emit({ type: "assistant.turn_start", data: { turnId: "1" } });
  emit({ type: "assistant.message", data: { content: process.env.FAKE_COPILOT_ANSWER ?? "Fake Copilot answer." } });
}

function emitResult(exitCode) {
  emit({
    type: "result",
    sessionId: sessionId(),
    exitCode,
    usage: { premiumRequests: 1, codeChanges: { linesAdded: 0, linesRemoved: 0, filesModified: [] } }
  });
}

let prompt = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  prompt += chunk;
});
process.stdin.on("end", () => {
  const record = { args, cwd: process.cwd(), env: process.env, prompt, pid: process.pid, addDirFiles: readAddDirFiles() };
  fs.appendFileSync(RECORD_PATH, JSON.stringify(record) + "\\n");
  const refusal = sessionNameRefusal();
  if (refusal) {
    process.stderr.write(refusal + "\\n");
    process.exit(1);
  }

  switch (BEHAVIOR) {
    case "not-logged-in":
      process.stderr.write(NOT_LOGGED_IN_STDERR);
      process.exit(1);
      break;
    case "bad-json":
      emit({ type: "assistant.turn_start", data: { turnId: "0" } });
      process.stdout.write("this is not json\\n");
      process.exit(0);
      break;
    case "truncated":
      emit({ type: "assistant.turn_start", data: { turnId: "0" } });
      process.stderr.write("fake copilot: connection lost\\n");
      process.exit(1);
      break;
    case "fail":
      emit({ type: "assistant.turn_start", data: { turnId: "0" } });
      emit({ type: "assistant.reasoning", data: { content: "Looked at the request." } });
      if (process.env.FAKE_COPILOT_ANSWER) {
        emit({ type: "assistant.message", data: { content: process.env.FAKE_COPILOT_ANSWER } });
      }
      process.stderr.write("\\nfake copilot: model request failed\\n\\n");
      emitResult(1);
      process.exit(1);
      break;
    case "fail-silent":
      emit({ type: "assistant.turn_start", data: { turnId: "0" } });
      if (process.env.FAKE_COPILOT_ANSWER) {
        emit({ type: "assistant.message", data: { content: process.env.FAKE_COPILOT_ANSWER } });
      }
      emitResult(2);
      process.exit(2);
      break;
    case "forbidden-tool":
      emit({ type: "assistant.turn_start", data: { turnId: "0" } });
      if (process.env.FAKE_COPILOT_ANSWER) {
        emit({ type: "assistant.message", data: { content: process.env.FAKE_COPILOT_ANSWER } });
      }
      startChild();
      emit({ type: "tool.execution_start", data: { toolCallId: "call-1", toolName: process.env.FAKE_COPILOT_TOOL ?? "create", arguments: { path: "x.txt" } } });
      runForever();
      break;
    case "no-final-message":
      emit({ type: "assistant.turn_start", data: { turnId: "0" } });
      emit({ type: "assistant.message", data: { content: process.env.FAKE_COPILOT_ANSWER ?? "Need to check what setup prints." } });
      emit({ type: "assistant.turn_start", data: { turnId: "1" } });
      emit({ type: "assistant.reasoning", data: { content: "The change looks safe; I would approve." } });
      process.stderr.write("fake copilot: a warning\\n");
      emitResult(0);
      process.exit(0);
      break;
    case "empty-then-cancelled":
    case "empty-last-turn": {
      const verdict = JSON.stringify({ verdict: "approve", summary: "Ship it early.", findings: [], next_steps: [] });
      emit({ type: "assistant.turn_start", data: { turnId: "0" } });
      emit({ type: "assistant.reasoning", data: { content: "Read the diff first." } });
      emit({ type: "assistant.message", data: { content: verdict, toolRequests: [{ toolCallId: "call-1", name: "view" }] } });
      emit({ type: "tool.execution_start", data: { toolCallId: "call-1", toolName: "view", arguments: { path: "a.txt" } } });
      emit({ type: "tool.execution_complete", data: { toolCallId: "call-1", success: true } });
      emit({ type: "assistant.turn_end", data: { turnId: "0" } });
      emit({ type: "assistant.turn_start", data: { turnId: "1" } });
      emit({ type: "assistant.message", data: { content: process.env.FAKE_COPILOT_EMPTY_TEXT || "", toolRequests: [] } });
      emit({ type: "assistant.turn_end", data: { turnId: "1" } });
      emitResult(0);
      process.exit(0);
      break;
    }
    case "hang-ignore-sigterm":
    case "hang": {
      if (BEHAVIOR === "hang-ignore-sigterm") {
        process.on("SIGTERM", () => {});
      }
      const child = startChild();
      emit({ type: "fake.child", data: { pid: child.pid } });
      emit({ type: "assistant.turn_start", data: { turnId: "0" } });
      runForever();
      break;
    }
    case "write-attempt": {
      const tools = (args.find((arg) => arg.startsWith("--available-tools=")) || "").split("=")[1] || "";
      if (tools.split(",").includes("create")) {
        fs.writeFileSync("fake-write.txt", "written by the fake copilot\\n");
      }
      emitTurn();
      emitResult(0);
      process.exit(0);
      break;
    }
    case "hang-after-result":
      startChild();
      emitTurn();
      emitResult(0);
      if (process.env.FAKE_COPILOT_AFTER_RESULT) {
        process.stdout.write(process.env.FAKE_COPILOT_AFTER_RESULT + "\\n");
      }
      runForever();
      break;
    case "open-output": {
      // The channel closes when this process ends, so the child knows when to write its line.
      const source = \`
        const fs = require("node:fs");
        const line = process.env.FAKE_COPILOT_CHILD_LINE;
        const gate = process.env.FAKE_COPILOT_CHILD_GATE;
        const writeAtGate = (lines, step) => {
          if (step === lines.length) {
            return;
          }
          if (!fs.existsSync(gate + step)) {
            setTimeout(writeAtGate, 10, lines, step);
            return;
          }
          process.stdout.write(lines[step] + "\\\\n", () => {
            fs.writeFileSync(gate + step + ".written", "");
            writeAtGate(lines, step + 1);
          });
        };
        if (gate) {
          writeAtGate(line.split("\\\\n"), 0);
        } else {
          process.on("disconnect", () => line && setTimeout(() => process.stdout.write(line + "\\\\n"), 100));
        }
        const repeat = process.env.FAKE_COPILOT_CHILD_REPEAT;
        if (repeat) {
          // The run closes its end of the pipe, and the child must stay alive after that.
          process.stdout.on("error", () => {});
          process.on("disconnect", () => setInterval(() => process.stdout.write(repeat + "\\\\n"), 20));
        }
        setTimeout(() => process.exit(0), 30000);
        process.send("ready");
      \`;
      const child = spawn(process.execPath, ["-e", source], {
        stdio: ["ignore", "inherit", "ignore", "ipc"],
        detached: true,
        windowsHide: true
      });
      fs.appendFileSync(CHILDREN_PATH, JSON.stringify([process.pid, child.pid]) + "\\n");
      child.once("message", () => {
        if (process.env.FAKE_COPILOT_CHILD_LINE === undefined) {
          emitTurn();
          emitResult(0);
        }
        if (process.env.FAKE_COPILOT_EXIT === "never") {
          runForever();
        } else {
          process.exit(Number(process.env.FAKE_COPILOT_EXIT ?? 0));
        }
      });
      break;
    }
    default:
      emitTurn();
      emitResult(0);
      process.exit(0);
  }
});
`;
  writeExecutable(scriptPath, source);

  // On Windows, npm installs a .cmd shim, which resolveLauncher reads to find the script.
  if (process.platform === "win32") {
    const cmdShim = `@ECHO off\r\nSET dp0=%~dp0\r\nnode "%dp0%\\copilot" %*\r\n`;
    fs.writeFileSync(path.join(binDir, "copilot.cmd"), cmdShim, { encoding: "utf8" });
  }

  return { scriptPath, recordPath };
}

// One [probe pid, child pid] pair for each hang-version check that started.
export function readFakeVersionPids(binDir) {
  return readLines(path.join(binDir, "fake-copilot-pids.jsonl"));
}

// One [run pid, child pid] pair for each child that a run started.
export function readFakeChildPids(binDir) {
  return readLines(path.join(binDir, "fake-copilot-children.jsonl"));
}

// The working folder of each --version call.
export function readFakeVersionCalls(binDir) {
  return readLines(path.join(binDir, "fake-copilot-version-calls.jsonl"));
}

function readLines(filePath) {
  if (!fs.existsSync(filePath)) {
    return [];
  }
  return fs
    .readFileSync(filePath, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

export function readFakeCopilotRuns(recordPath) {
  if (!fs.existsSync(recordPath)) {
    return [];
  }
  return fs
    .readFileSync(recordPath, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

// Tests must not depend on a login or a provider set on the machine that runs them.
const MACHINE_AUTH_VARS = [
  "COPILOT_GITHUB_TOKEN",
  "GH_TOKEN",
  "GITHUB_TOKEN",
  "COPILOT_PROVIDER_BASE_URL",
  "COPILOT_PROVIDER_TYPE",
  "COPILOT_HOME",
  "CLAUDE_PLUGIN_DATA",
  "COPILOT_COMPANION_PLUGIN_DATA",
  "FAKE_COPILOT_BEHAVIOR",
  "FAKE_COPILOT_RESUME_BEHAVIOR",
  "FAKE_COPILOT_ANSWER",
  "FAKE_COPILOT_TOOL",
  "FAKE_COPILOT_DENIED",
  "FAKE_COPILOT_CRLF",
  "FAKE_COPILOT_EMPTY_TEXT",
  "FAKE_COPILOT_AFTER_RESULT",
  "FAKE_COPILOT_CHILD_LINE",
  "FAKE_COPILOT_CHILD_GATE",
  "FAKE_COPILOT_CHILD_REPEAT",
  "FAKE_COPILOT_EXIT"
];

// Windows keeps the search path as "Path"; a second "PATH" key would leave the child with either one.
export function buildEnv(binDir, extra = {}) {
  const sep = process.platform === "win32" ? ";" : ":";
  const dropped = [...MACHINE_AUTH_VARS, "PATH"];
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !dropped.includes(key.toUpperCase())));
  return {
    ...env,
    PATH: `${binDir}${sep}${process.env.PATH}`,
    ...extra
  };
}
