// Changed from upstream codex-plugin-cc (Apache-2.0): ported from app-server.mjs for Copilot prompt
// mode. Each run is one process that gets the prompt on stdin and prints one JSON event per line.
// There is no JSON-RPC client and no broker, and the process never starts through a shell. A run also
// ends when its process has exited but another process still holds its output open.
/**
 * @typedef {import("./prompt-mode-protocol").CopilotPromptModeClientOptions} CopilotPromptModeClientOptions
 * @typedef {import("./prompt-mode-protocol").PromptModeEvent} PromptModeEvent
 * @typedef {import("./prompt-mode-protocol").PromptModeEventHandler} PromptModeEventHandler
 * @typedef {import("./prompt-mode-protocol").PromptModeExit} PromptModeExit
 * @typedef {import("./prompt-mode-protocol").ResultEvent} ResultEvent
 */
import { spawn } from "node:child_process";
import process from "node:process";

import { terminateProcessTree } from "./process.mjs";

const DEFAULT_RESULT_GRACE_MS = 5000;
// Lets the grace timer of a result that is read just after the exit go first: it stops the group.
const EXIT_EXTRA_MS = 1000;
const EXIT_QUIET_MS = 100;
const MAX_EXIT_QUIET_WAITS = 10;
const SIGNAL_EXIT_CODES = { SIGINT: 130, SIGTERM: 143 };

const STOPPING_ERROR = "The companion is stopping, so Copilot was not started.";

const liveClients = new Set();
let shuttingDown = false;

// A companion that is stopped must not leave its Copilot process group running. The caller may go on
// to start another process while the stop waits, so nothing new starts after the first signal.
function stopLiveClientsAndExit(signal) {
  shuttingDown = true;
  const stops = [...liveClients].map((client) => client.close().catch(() => {}));
  Promise.all(stops).finally(() => process.exit(SIGNAL_EXIT_CODES[signal] ?? 1));
}

// A child that survived its kill must not keep the companion alive through its open pipes.
function releaseChild(child) {
  child.stdin?.destroy();
  child.stdout?.destroy();
  child.stderr?.destroy();
  child.unref();
}

function trackClient(client) {
  if (liveClients.size === 0) {
    process.on("SIGTERM", stopLiveClientsAndExit);
    process.on("SIGINT", stopLiveClientsAndExit);
  }
  liveClients.add(client);
}

function untrackClient(client) {
  if (!liveClients.delete(client)) {
    return;
  }
  if (liveClients.size === 0) {
    process.off("SIGTERM", stopLiveClientsAndExit);
    process.off("SIGINT", stopLiveClientsAndExit);
  }
}

// A short command such as --version: its whole output, a time limit, and the same stop on SIGTERM and
// SIGINT as a run. The npm loader runs the native binary with inherited pipes, so the limit stops the
// whole tree; killing the loader alone would leave the pipes open.
// There is no default time limit, because every caller gives one.
export function runShortCommand(cwd, options) {
  if (shuttingDown) {
    return Promise.resolve({
      exitCode: null,
      signal: null,
      error: new Error(STOPPING_ERROR),
      stdout: "",
      stderr: "",
      timedOut: false
    });
  }

  return new Promise((resolve) => {
    const child = spawn(options.command, options.args, {
      cwd,
      env: options.env ?? process.env,
      stdio: ["ignore", "pipe", "pipe"],
      shell: false,
      detached: process.platform !== "win32",
      windowsHide: true
    });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let done = false;
    let stopping = null;
    const handle = {
      close() {
        stopping ??= terminateProcessTree(child.pid).then(() => {});
        return stopping;
      }
    };
    trackClient(handle);

    const finish = (outcome) => {
      if (done) {
        return;
      }
      done = true;
      clearTimeout(timer);
      untrackClient(handle);
      resolve({ exitCode: null, signal: null, error: null, ...outcome, stdout, stderr, timedOut });
    };
    const timer = setTimeout(() => {
      timedOut = true;
      handle
        .close()
        .catch(() => {})
        .finally(() => {
          finish({});
          releaseChild(child);
        });
    }, options.timeoutMs);

    child.stdout.setEncoding("utf8").on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.setEncoding("utf8").on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (error) => finish({ error }));
    child.on("close", (code, signal) => finish({ exitCode: code, signal }));
  });
}

export class CopilotPromptModeClient {
  /**
   * @param {string} cwd
   * @param {CopilotPromptModeClientOptions} options
   */
  static start(cwd, options) {
    const client = new CopilotPromptModeClient(cwd, options);
    client.spawn();
    return client;
  }

  /**
   * @param {string} cwd
   * @param {CopilotPromptModeClientOptions} options
   */
  constructor(cwd, options) {
    this.cwd = cwd;
    this.options = options;
    this.stderr = "";
    /** @type {ResultEvent | null} */
    this.result = null;
    /** @type {Error | null} */
    this.protocolError = null;
    this.forcedExit = false;
    /** @type {PromptModeEventHandler | null} */
    this.eventHandler = options.onEvent ?? null;
    /** @type {Promise<void> | null} */
    this.stopping = null;
    this.resultTimer = null;
    this.timeoutTimer = null;
    this.exitTimer = null;
    this.exited = false;
    this.lineParts = [];
    /** @type {Promise<PromptModeExit>} */
    this.exitPromise = new Promise((resolve) => {
      this.resolveExit = resolve;
    });
  }

  /** @param {PromptModeEventHandler | null} handler */
  setEventHandler(handler) {
    this.eventHandler = handler;
  }

  spawn() {
    if (shuttingDown) {
      this.finish({ exitCode: null, signal: null, error: new Error(STOPPING_ERROR) });
      return;
    }
    this.proc = spawn(this.options.command, this.options.args, {
      cwd: this.cwd,
      env: this.options.env ?? process.env,
      stdio: ["pipe", "pipe", "pipe"],
      shell: false,
      // A group of its own lets the tree kill reach Copilot's children on macOS and Linux.
      detached: process.platform !== "win32",
      windowsHide: true
    });
    trackClient(this);

    this.proc.stdout.setEncoding("utf8");
    this.proc.stderr.setEncoding("utf8");
    this.proc.stderr.on("data", (chunk) => {
      this.stderr += chunk;
    });

    this.proc.on("error", (error) => {
      this.finish({ exitCode: null, signal: null, error });
    });
    this.proc.on("close", (code, signal) => {
      this.finish({ exitCode: code, signal, error: null });
    });
    // A process that Copilot started can hold the pipes after Copilot has exited, and then close does
    // not come. Node runs a due timer before it reads more output, so after an event handler that blocked,
    // the last output can still be unread: the run ends after a quiet time with no output. The number of
    // quiet waits has a limit, because the other process can write for as long as it runs.
    let mayHaveOutput = true;
    let quietWaits = 0;
    this.proc.on("exit", (code, signal) => {
      if (this.exited) {
        return;
      }
      const endWhenQuiet = (waitMs) => {
        this.exitTimer = setTimeout(() => {
          if (mayHaveOutput && quietWaits < MAX_EXIT_QUIET_WAITS) {
            mayHaveOutput = false;
            quietWaits += 1;
            endWhenQuiet(EXIT_QUIET_MS);
            return;
          }
          this.finish({ exitCode: code, signal, error: null });
          releaseChild(this.proc);
        }, waitMs);
      };
      endWhenQuiet((this.options.resultGraceMs ?? DEFAULT_RESULT_GRACE_MS) + EXIT_EXTRA_MS);
    });

    this.proc.stdout.on("data", (chunk) => {
      mayHaveOutput = true;
      this.handleChunk(chunk);
    });
    // A last line with no LF is still read, as readline read it.
    this.proc.stdout.on("end", () => {
      if (this.lineParts.length > 0) {
        this.handleChunk("\n");
      }
    });

    // Copilot can exit before it reads the prompt, for example when nobody is logged in.
    this.proc.stdin.on("error", () => {});
    this.proc.stdin.end(this.options.prompt);

    if (this.options.timeoutMs) {
      this.timeoutTimer = setTimeout(() => {
        // The run has worked, and only waits for output that may still come.
        if (this.exitTimer && this.result?.exitCode === 0) {
          return;
        }
        this.protocolError ??= new Error(`Copilot did not finish within ${this.options.timeoutMs / 1000} seconds.`);
        this.close().catch(() => {});
      }, this.options.timeoutMs);
    }
  }

  // Events end at LF only. readline also ends a line at U+2028 and U+2029, which JSON allows raw in a
  // string. Output after the run has finished (a stop that failed) must not change it, and output after
  // a protocol error is not read: the run has already failed. The pieces of a long line are joined
  // once, at its LF, so a large event costs no more than its size.
  handleChunk(chunk) {
    if (this.exited || this.protocolError) {
      return;
    }
    let start = 0;
    let newlineIndex = chunk.indexOf("\n");
    while (newlineIndex !== -1) {
      this.lineParts.push(chunk.slice(start, newlineIndex));
      const line = this.lineParts.join("");
      this.lineParts = [];
      start = newlineIndex + 1;
      this.handleLine(line.endsWith("\r") ? line.slice(0, -1) : line);
      if (this.protocolError) {
        return;
      }
      newlineIndex = chunk.indexOf("\n", start);
    }
    if (start < chunk.length) {
      this.lineParts.push(chunk.slice(start));
    }
  }

  handleLine(line) {
    if (this.protocolError || !line.trim()) {
      return;
    }

    let event;
    try {
      event = JSON.parse(line);
    } catch (error) {
      this.protocolError = new Error(`Failed to parse Copilot JSON output: ${error.message}\n${line}`);
      this.close().catch(() => {});
      return;
    }
    // Valid JSON that is not an event object is ignored, like an event type the adapter does not read.
    if (!event || typeof event !== "object" || typeof event.type !== "string") {
      return;
    }

    if (event.type === "result") {
      this.result = event;
      this.scheduleResultGrace();
    }
    this.eventHandler?.(event);
  }

  // The result event ends the run. A process that stays alive after it must not hold the job.
  scheduleResultGrace() {
    if (this.resultTimer) {
      return;
    }
    this.resultTimer = setTimeout(() => {
      if (!this.exited) {
        this.forcedExit = true;
        this.close().catch(() => {});
      }
    }, this.options.resultGraceMs ?? DEFAULT_RESULT_GRACE_MS);
  }

  finish(exit) {
    if (this.exited) {
      return;
    }
    this.exited = true;
    clearTimeout(this.resultTimer);
    clearTimeout(this.timeoutTimer);
    clearTimeout(this.exitTimer);
    untrackClient(this);
    this.resolveExit(exit);
  }

  // A failed kill must still end the run: the caller waits on exitPromise, which only the child's
  // close or exit would settle.
  async close() {
    if (!this.stopping) {
      const terminate = this.options.terminateImpl ?? terminateProcessTree;
      this.stopping = this.exited
        ? Promise.resolve()
        : terminate(this.proc.pid).then(
            () => {},
            (error) => {
              this.finish({
                exitCode: null,
                signal: null,
                error: new Error(`Copilot could not be stopped: ${error.message}`)
              });
              releaseChild(this.proc);
              throw error;
            }
          );
    }
    await this.stopping;
    await this.exitPromise;
  }
}
