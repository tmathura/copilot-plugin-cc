#!/usr/bin/env node
// Changed from upstream codex-plugin-cc (Apache-2.0): ported from codex-companion.mjs for the Copilot
// CLI. Setup checks the Copilot version and runs a login check; there is no transfer subcommand.
// Reviews send the diff in the prompt, write large diffs to a patch folder, and check the adversarial
// review's JSON, taken from Copilot's last turn only, against the schema; a last turn with no answer
// gets one second try in the same session. A background task's record is written before its worker
// starts, the worker claims the job under the state lock, every run starts Copilot under that lock, and
// cancel marks the job cancelled under it before it stops the job's processes. Resume stays in one
// mode, never into a review gate job, and there are no model aliases. The task command takes the
// review gate's internal --context-dir option, and its JSON output gives a failed run's failureMessage.
// A job summary skips heading and bold label lines. Each saved pid has a mark that names its process,
// and cancel stops no other process on that pid. --args-stdin reads a command's typed text from stdin.
// The reviews and the task command read options only at the start of a one-string text, and keep the rest as it is.
// A patch folder that cannot be removed is reported and does not replace the result of the run.
// Cancel removes the job's patch folder when each of its stops succeeded.
// A finished run whose Copilot cannot be stopped shows its answer, and its job keeps the Copilot pid.
// A worker does not claim a queued job whose Claude session closed after the job was made.
// One table holds the options of each command, and a test compares it with the hints and the usage text.
// A background launch that fails before its job is in the list removes the job file and the log that it made.
// A review looks up its root and its target once. The launcher of a background task checks the Copilot version,
// and the worker repeats that check only when it starts in another folder. A status wait keeps its root,
// and a time limit of 0 is one look.
// A --cwd that does not exist or is not a folder is an error, except for the worker of a background task, and
// for status, result and cancel when a deleted folder has jobs of its own.
// The tag around the repo text in a review prompt is new for each prompt, and the name of the base branch stands
// only inside it.
// The report and the summary of a failed native review say that it failed, and why. So does the summary of a failed task.
// A review of a target with no changes is an error, before there is a job or a Copilot run.

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { parseArgs, splitLeadingOptions, splitRawArgumentString } from "./lib/args.mjs";
import {
  buildPersistentTaskThreadName,
  CHECK_HINT,
  DEFAULT_CONTINUE_PROMPT,
  ensureCopilotAvailable,
  getCopilotAuthStatus,
  getCopilotAvailability,
  getSessionRuntimeStatus,
  parseStructuredOutput,
  readOutputSchema,
  runPromptModeReview,
  runPromptModeTurn,
  UPDATE_HINT,
  validateReviewOutput
} from "./lib/copilot.mjs";
import { readStdinIfPiped } from "./lib/fs.mjs";
import { collectReviewContext, ensureGitRepository, hasReviewChanges, resolveReviewTarget, writeReviewPatches } from "./lib/git.mjs";
import { binaryAvailable, markProcess, markSelf, terminateProcessTree } from "./lib/process.mjs";
import { createPromptTag, loadPromptTemplate, interpolateTemplate } from "./lib/prompts.mjs";
import {
  assertSessionOpen,
  generateJobId,
  getConfig,
  hasPendingStop,
  isPlainId,
  listJobs,
  loadState,
  resolveJobFile,
  resolveJobLogFile,
  resolveJobPatchDir,
  setConfig,
  updateState,
  upsertJob,
  writeJobFile
} from "./lib/state.mjs";
import {
  buildSingleJobSnapshot,
  buildStatusSnapshot,
  readStoredJob,
  resolveCancelableJob,
  resolveResultJob,
  sortJobsNewestFirst
} from "./lib/job-control.mjs";
import {
  appendLogLine,
  createJobLogFile,
  createJobProgressUpdater,
  createJobRecord,
  createProgressReporter,
  guardCopilotStart,
  nowIso,
  reusedPidNote,
  runTrackedJob,
  SESSION_ID_ENV,
  stopJobProcesses,
  stopMarks
} from "./lib/tracked-jobs.mjs";
import { resolveWorkspaceRoot } from "./lib/workspace.mjs";
import {
  renderCancelReport,
  renderJobStatusReport,
  renderNativeReviewResult,
  renderReviewResult,
  renderSetupReport,
  renderStatusReport,
  renderStoredJobResult,
  renderTaskResult
} from "./lib/render.mjs";

const ROOT_DIR = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const REVIEW_SCHEMA = path.join(ROOT_DIR, "schemas", "review-output.schema.json");
const SIGNAL_EXIT_CODES = { SIGINT: 130, SIGTERM: 143 };
const DEFAULT_STATUS_WAIT_TIMEOUT_MS = 240000;
const DEFAULT_STATUS_POLL_INTERVAL_MS = 2000;
const VALID_REASONING_EFFORTS = new Set(["none", "minimal", "low", "medium", "high", "xhigh"]);
const SECOND_TRY_PROMPT = [
  "Your last turn ended without an answer.",
  "Finish the review.",
  "Then write only the JSON verdict that the first message of this session asks for, as plain text in your final message.",
  "Do not call a tool to return it."
].join(" ");
const STOP_REVIEW_TASK_MARKER = "Run a stop-gate review of the previous Claude turn.";
const REVIEW_FLAGS = {
  argsStdin: true,
  freeText: true,
  valueOptions: ["base", "scope", "model", "cwd"],
  booleanOptions: ["json", "background", "wait"],
  aliasMap: { C: "cwd", m: "model" }
};
const JOB_FLAGS = {
  argsStdin: true,
  valueOptions: ["cwd"],
  booleanOptions: ["json"],
  aliasMap: { C: "cwd" }
};
export const COMMAND_FLAGS = {
  setup: {
    argsStdin: true,
    valueOptions: ["cwd"],
    booleanOptions: ["json", "enable-review-gate", "disable-review-gate"],
    aliasMap: { C: "cwd" }
  },
  review: REVIEW_FLAGS,
  "adversarial-review": REVIEW_FLAGS,
  task: {
    freeText: true,
    // --context-dir is internal: the review gate passes its patch folder, which Copilot may then read.
    valueOptions: ["model", "effort", "cwd", "prompt-file", "context-dir"],
    booleanOptions: ["json", "write", "resume-last", "resume", "fresh", "background"],
    aliasMap: { C: "cwd", m: "model" }
  },
  status: {
    argsStdin: true,
    valueOptions: ["cwd", "timeout-ms", "poll-interval-ms"],
    booleanOptions: ["json", "all", "wait"],
    aliasMap: { C: "cwd" }
  },
  result: JOB_FLAGS,
  cancel: JOB_FLAGS
};

function printUsage() {
  console.log(
    [
      "Usage:",
      "  node scripts/copilot-companion.mjs setup [--enable-review-gate|--disable-review-gate] [--json] [--cwd|-C <folder>]",
      "  node scripts/copilot-companion.mjs review [--wait|--background] [--json] [--model|-m <model>] [--cwd|-C <folder>] [--base <ref>] [--scope <auto|working-tree|branch>]",
      "  node scripts/copilot-companion.mjs adversarial-review [--wait|--background] [--json] [--model|-m <model>] [--cwd|-C <folder>] [--base <ref>] [--scope <auto|working-tree|branch>] [focus text]",
      "  node scripts/copilot-companion.mjs task [--background] [--write] [--resume-last|--resume|--fresh] [--model|-m <model>] [--effort <none|minimal|low|medium|high|xhigh>] [--prompt-file <file>] [--json] [--cwd|-C <folder>] [prompt]",
      "  node scripts/copilot-companion.mjs status [job-id [--wait [--timeout-ms <ms>] [--poll-interval-ms <ms>]]] [--all] [--json] [--cwd|-C <folder>]",
      "  node scripts/copilot-companion.mjs result [job-id] [--json] [--cwd|-C <folder>]",
      "  node scripts/copilot-companion.mjs cancel [job-id] [--json] [--cwd|-C <folder>]"
    ].join("\n")
  );
}

function outputResult(value, asJson) {
  if (asJson) {
    console.log(JSON.stringify(value, null, 2));
  } else {
    process.stdout.write(value);
  }
}

function outputCommandResult(payload, rendered, asJson) {
  outputResult(asJson ? payload : rendered, asJson);
}

function normalizeRequestedModel(model) {
  if (model == null) {
    return null;
  }
  return String(model).trim() || null;
}

function normalizeReasoningEffort(effort) {
  if (effort == null) {
    return null;
  }
  const normalized = String(effort).trim().toLowerCase();
  if (!normalized) {
    return null;
  }
  if (!VALID_REASONING_EFFORTS.has(normalized)) {
    throw new Error(
      `Unsupported reasoning effort "${effort}". Use one of: none, minimal, low, medium, high, xhigh.`
    );
  }
  return normalized;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shorten(text, limit = 96) {
  const normalized = String(text ?? "").trim().replace(/\s+/g, " ");
  if (!normalized) {
    return "";
  }
  if (normalized.length <= limit) {
    return normalized;
  }
  return `${normalized.slice(0, limit - 3)}...`;
}

// Copilot's /review often opens with a heading or a bold label, such as "## Review" or "**Findings**",
// which says nothing as a job summary. A bold line that ends like a sentence is a real summary.
function firstMeaningfulLine(text, fallback) {
  for (const value of String(text ?? "").split(/\r?\n/)) {
    const line = value.trim();
    // Headings, rules such as "---" and code fences.
    if (!line || /^#{1,6}(\s|$)/.test(line) || /^([-*_])(\s*\1){2,}$/.test(line) || /^(```|~~~)/.test(line)) {
      continue;
    }
    // Bold, also bold-italic such as "***Findings***".
    const bold = /^(\*\*\*?|___?)((?:(?!\1).)+)\1:?$/.exec(line)?.[2].trim();
    if (bold === undefined) {
      return line;
    }
    if (/[.!?]$/.test(bold)) {
      return bold;
    }
  }
  return fallback;
}

function normalizeArgv(argv, config) {
  const split = (text) => (config.freeText ? splitLeadingOptions(text, config) : splitRawArgumentString(text));
  if (config.argsStdin && argv.at(-1) === "--args-stdin" && !argv.includes("--")) {
    // The command file's heredoc adds the last line break.
    const typedText = readStdinIfPiped().replace(/\r?\n$/, "");
    return [...argv.slice(0, -1), ...split(typedText)];
  }
  if (argv.length === 1) {
    const [raw] = argv;
    if (!raw || !raw.trim()) {
      return [];
    }
    return split(raw);
  }
  return argv;
}

function parseCommandInput(argv, config = {}) {
  const parseConfig = {
    ...config,
    aliasMap: {
      C: "cwd",
      ...(config.aliasMap ?? {})
    }
  };
  return parseArgs(normalizeArgv(argv, parseConfig), parseConfig);
}

// No other --cwd reaches the jobs that are saved under the path of a deleted folder.
// Not a strict read: with a damaged job state, the error must stay the one about the folder.
function hasOwnJobs(folder) {
  return resolveWorkspaceRoot(folder) === folder && loadState(folder).jobs.length > 0;
}

function resolveCommandCwd(options = {}, acceptDeletedFolder = false) {
  if (!options.cwd) {
    return process.cwd();
  }
  const cwd = path.resolve(process.cwd(), options.cwd);
  let isFolder = false;
  try {
    isFolder = fs.statSync(cwd).isDirectory();
  } catch (error) {
    if (error.code !== "ENOENT" && error.code !== "ENOTDIR") {
      throw error;
    }
    if (acceptDeletedFolder && hasOwnJobs(cwd)) {
      return cwd;
    }
  }
  if (!isFolder) {
    throw new Error(`The --cwd folder does not exist or is not a folder: ${cwd}`);
  }
  return cwd;
}

function resolveCommandWorkspace(options = {}) {
  return resolveWorkspaceRoot(resolveCommandCwd(options));
}

async function buildSetupReport(cwd, actionsTaken = []) {
  const workspaceRoot = resolveWorkspaceRoot(cwd);
  const nodeStatus = binaryAvailable("node", ["--version"], { cwd });
  const npmStatus = binaryAvailable("npm", ["--version"], { cwd });
  const copilotStatus = await getCopilotAvailability(cwd);
  const authStatus = await getCopilotAuthStatus(cwd, { availability: copilotStatus });
  const config = getConfig(workspaceRoot);

  const nextSteps = [];
  if (copilotStatus.missing) {
    nextSteps.push("Install Copilot with `npm install -g @github/copilot`.");
  } else if (copilotStatus.version && !copilotStatus.available) {
    nextSteps.push(`Copilot CLI ${copilotStatus.version} is too old. ${UPDATE_HINT}`);
  } else if (!copilotStatus.available) {
    nextSteps.push(CHECK_HINT);
  }
  if (copilotStatus.available && !authStatus.loggedIn && authStatus.requiresGithubAuth) {
    nextSteps.push("Run `!copilot login`.");
    nextSteps.push("If browser login is blocked, retry with `!copilot login --device-code`.");
    nextSteps.push(
      "If `copilot login` asked to store the token in a plaintext config file (no system keychain), the plugin cannot read that token. Then set `COPILOT_GITHUB_TOKEN` to a fine-grained token with the \"Copilot Requests\" permission instead."
    );
  }
  if (!config.stopReviewGate) {
    nextSteps.push("Optional: run `/copilot:setup --enable-review-gate` to require a fresh review before stop.");
  }

  return {
    ready: nodeStatus.available && copilotStatus.available && authStatus.loggedIn,
    node: nodeStatus,
    npm: npmStatus,
    copilot: copilotStatus,
    auth: authStatus,
    sessionRuntime: getSessionRuntimeStatus(),
    reviewGateEnabled: Boolean(config.stopReviewGate),
    actionsTaken,
    nextSteps
  };
}

async function handleSetup(argv) {
  const { options } = parseCommandInput(argv, COMMAND_FLAGS.setup);

  if (options["enable-review-gate"] && options["disable-review-gate"]) {
    throw new Error("Choose either --enable-review-gate or --disable-review-gate.");
  }

  const cwd = resolveCommandCwd(options);
  const workspaceRoot = resolveCommandWorkspace(options);
  const actionsTaken = [];

  if (options["enable-review-gate"]) {
    setConfig(workspaceRoot, "stopReviewGate", true);
    actionsTaken.push(`Enabled the stop-time review gate for ${workspaceRoot}.`);
  } else if (options["disable-review-gate"]) {
    setConfig(workspaceRoot, "stopReviewGate", false);
    actionsTaken.push(`Disabled the stop-time review gate for ${workspaceRoot}.`);
  }

  const finalReport = await buildSetupReport(cwd, actionsTaken);
  outputResult(options.json ? finalReport : renderSetupReport(finalReport), options.json);
}

// The full label can hold the name of a branch, which is text of the repo, so it goes in the repo part.
function reviewPromptValues(context, reviewInput) {
  return {
    TARGET_LABEL: context.target.mode === "branch" ? "branch diff" : "working tree diff",
    REVIEW_COLLECTION_GUIDANCE: context.collectionGuidance,
    CONTEXT_TAG: createPromptTag("repository_context"),
    REVIEW_INPUT: `Target: ${context.target.label}\n\n${reviewInput}`
  };
}

function buildNativeReviewPrompt(context, reviewInput) {
  const template = loadPromptTemplate(ROOT_DIR, "review");
  return interpolateTemplate(template, reviewPromptValues(context, reviewInput));
}

function buildAdversarialReviewPrompt(context, focusText, reviewInput, schema) {
  const template = loadPromptTemplate(ROOT_DIR, "adversarial-review");
  return interpolateTemplate(template, {
    ...reviewPromptValues(context, reviewInput),
    REVIEW_KIND: "Adversarial Review",
    USER_FOCUS: focusText || "No extra focus provided.",
    OUTPUT_SCHEMA: JSON.stringify(schema, null, 2)
  });
}

function validateNativeReviewRequest(target, focusText) {
  if (focusText.trim()) {
    throw new Error(
      `\`/copilot:review\` now maps directly to the built-in reviewer and does not support custom focus text. Retry with \`/copilot:adversarial-review ${focusText.trim()}\` for focused review instructions.`
    );
  }

  if (target.mode !== "working-tree" && target.mode !== "branch") {
    throw new Error("This `/copilot:review` target is not supported by the built-in reviewer. Retry with `/copilot:adversarial-review` for custom targeting.");
  }
}

// Copilot has no shell in a review, so above the inline limit it reads the exact patches from a folder
// in the job's own storage. The folder is removed after the run, whatever the outcome.
// The review gate gives no onProgress and has no job record, so its folder waits for a later gate.
export async function withReviewPatches(context, request, run) {
  if (context.inputMode !== "self-collect") {
    return run({ reviewInput: context.content, addDirs: [] });
  }

  const patchDir = resolveJobPatchDir(request.workspaceRoot, request.jobId);
  fs.mkdirSync(patchDir, { mode: 0o700 });
  const removePatchDir = () => {
    try {
      fs.rmSync(patchDir, { recursive: true, force: true });
    } catch (error) {
      const report = request.onProgress ?? ((note) => process.stderr.write(`${note}\n`));
      const retry = request.onProgress ? "The plugin tries again when it removes the job." : "A later review gate tries again.";
      try {
        report(`Could not remove the patch folder ${patchDir}: ${error.message}. It holds the whole diff. ${retry}`);
      } catch {
        // The result of the run matters more than this report.
      }
    }
  };
  // A stopped companion exits from a signal handler, where finally does not run. While Copilot or its
  // version check runs, prompt-mode's handler stops it and exits; before that, nothing else would.
  const onSignal = (signal) => {
    removePatchDir();
    if (process.listenerCount(signal) === 1) {
      process.exit(SIGNAL_EXIT_CODES[signal]);
    }
  };
  process.on("SIGTERM", onSignal);
  process.on("SIGINT", onSignal);
  try {
    const files = writeReviewPatches(context, patchDir);
    // Only new lines go: the last changed file name can end in white space, such as a no-break space.
    const reviewInput = [
      context.content.replace(/\n+$/, ""),
      "",
      "## Patch Files",
      "",
      ...files.map(({ file, label, lines }) => `- ${file} (${lines} lines): ${label}`),
      ""
    ].join("\n");
    return await run({ reviewInput, addDirs: [patchDir] });
  } finally {
    process.off("SIGTERM", onSignal);
    process.off("SIGINT", onSignal);
    removePatchDir();
  }
}

// The run's own error comes first; Copilot's stderr is added unless the error already quotes it.
function describeRunFailure(result) {
  const message = result.error?.message ?? "";
  return message.includes(result.stderr) ? message : [message, result.stderr].filter(Boolean).join("\n");
}

function explainFailedRun(result) {
  return describeRunFailure(result) || `Copilot reported a failed run (exit code ${result.result?.exitCode ?? "unknown"}).`;
}

// Some models end a successful run with an empty message, often before the review is complete, so the
// session goes on instead of starting again.
export async function runWithSecondTry(runTurn, onProgress) {
  const first = await runTurn({});
  if (first.status !== 0 || first.lastTurnMessage.trim()) {
    return first;
  }
  onProgress?.("Copilot ended its last turn without an answer. Asking once more in the same session.");
  try {
    const second = await runTurn({ prompt: SECOND_TRY_PROMPT, resumeSessionId: first.threadId });
    return {
      ...second,
      secondTry: true,
      reasoningSummary: [...new Set([...first.reasoningSummary, ...second.reasoningSummary])]
    };
  } catch (error) {
    // The same object goes on, because it can say that Copilot still runs, and the job then keeps its pid.
    error.message = `Copilot's last turn had no answer, and the second try failed: ${error.message}`;
    throw error;
  }
}

export async function executeReviewRun(request) {
  const { target, workspaceRoot: repoRoot } = request;
  const focusText = request.focusText?.trim() ?? "";
  const reviewName = request.reviewName ?? "Review";
  if (reviewName === "Review") {
    const context = collectReviewContext(request.cwd, target, { repoRoot });
    const result = await withReviewPatches(context, request, ({ reviewInput, addDirs }) =>
      runPromptModeReview(context.repoRoot, {
        prompt: buildNativeReviewPrompt(context, reviewInput),
        addDirs,
        model: request.model,
        onProgress: request.onProgress,
        guardStart: guardCopilotStart(request.workspaceRoot, request.jobId)
      })
    );
    const stderr = describeRunFailure(result);
    const failureReason = result.status !== 0 ? explainFailedRun(result) : null;
    const payload = {
      review: reviewName,
      target,
      threadId: result.threadId,
      // Copilot has no separate review thread.
      sourceThreadId: result.threadId,
      copilot: {
        status: result.status,
        stderr,
        stdout: result.reviewText,
        reasoning: result.reasoningSummary
      }
    };
    const rendered = renderNativeReviewResult(
      {
        status: result.status,
        stdout: result.reviewText,
        stderr: failureReason ?? stderr
      },
      { reviewLabel: reviewName, targetLabel: target.label, reasoningSummary: result.reasoningSummary }
    );

    return {
      exitStatus: result.status,
      copilotStillRunning: result.copilotStillRunning,
      errorMessage: result.error?.message,
      threadId: result.threadId,
      turnId: result.turnId,
      payload,
      rendered,
      summary: failureReason
        ? `Review failed: ${failureReason.split("\n", 1)[0]}`
        : firstMeaningfulLine(result.reviewText, `${reviewName} completed.`),
      jobTitle: `Copilot ${reviewName}`,
      jobClass: "review",
      targetLabel: target.label
    };
  }

  const context = collectReviewContext(request.cwd, target, { repoRoot });
  const schema = readOutputSchema(REVIEW_SCHEMA);
  const result = await withReviewPatches(context, request, ({ reviewInput, addDirs }) =>
    runWithSecondTry(
      (overrides) =>
        runPromptModeTurn(context.repoRoot, {
          prompt: buildAdversarialReviewPrompt(context, focusText, reviewInput, schema),
          addDirs,
          model: request.model,
          onProgress: request.onProgress,
          guardStart: guardCopilotStart(request.workspaceRoot, request.jobId),
          ...overrides
        }),
      request.onProgress
    )
  );
  const failureMessage = describeRunFailure(result);
  // An earlier message, such as "Need to check what setup prints.", is not the verdict.
  let parsed = parseStructuredOutput(result.lastTurnMessage.trim() && result.lastTurnMessage, {
    status: result.status,
    failureMessage:
      result.status === 0
        ? "Copilot ended its last turn without an answer, so the review has no verdict. Run the review again."
        : failureMessage
  });
  // A failed or stopped run failed, even if it sent JSON first. Codex enforced the schema; here an
  // answer of the wrong shape fails the job like broken JSON.
  let reviewError = parsed.parseError;
  if (result.status !== 0) {
    reviewError = explainFailedRun(result);
  } else if (!reviewError) {
    const schemaError = validateReviewOutput(parsed.parsed, schema);
    reviewError = schemaError && `The JSON does not match the review schema: ${schemaError}`;
  }
  if (reviewError !== parsed.parseError) {
    parsed = { ...parsed, parsed: null, parseError: reviewError };
  }
  const payload = {
    review: reviewName,
    target,
    threadId: result.threadId,
    context: {
      repoRoot: context.repoRoot,
      branch: context.branch,
      summary: context.summary
    },
    copilot: {
      status: result.status,
      stderr: result.stderr,
      stdout: result.lastTurnMessage,
      reasoning: result.reasoningSummary
    },
    result: parsed.parsed,
    rawOutput: parsed.rawOutput,
    parseError: parsed.parseError,
    reasoningSummary: result.reasoningSummary,
    ...(result.secondTry ? { secondTry: true } : {})
  };

  return {
    exitStatus: result.status !== 0 ? result.status : parsed.parseError ? 1 : 0,
    copilotStillRunning: result.copilotStillRunning,
    errorMessage: result.error?.message,
    threadId: result.threadId,
    turnId: result.turnId,
    payload,
    rendered: renderReviewResult(parsed, {
      reviewLabel: reviewName,
      targetLabel: context.target.label,
      reasoningSummary: result.reasoningSummary,
      secondTry: result.secondTry
    }),
    summary: parsed.parsed?.summary ?? parsed.parseError ?? firstMeaningfulLine(result.finalMessage, `${reviewName} finished.`),
    jobTitle: `Copilot ${reviewName}`,
    jobClass: "review",
    targetLabel: context.target.label
  };
}

function renderStatusPayload(report, asJson) {
  return asJson ? report : renderStatusReport(report);
}

function isActiveJobStatus(status) {
  return status === "queued" || status === "running";
}

function getCurrentClaudeSessionId() {
  return process.env[SESSION_ID_ENV] ?? null;
}

function filterJobsForCurrentClaudeSession(jobs) {
  const sessionId = getCurrentClaudeSessionId();
  if (!sessionId) {
    return jobs;
  }
  return jobs.filter((job) => job.sessionId === sessionId);
}

// A session stays in the Copilot home of the mode that made it, so a resume only picks a task of the
// same mode. Without a mode, any finished task counts.
function findLatestResumableTaskJob(jobs, write = null) {
  return (
    jobs.find(
      (job) =>
        job.jobClass === "task" &&
        !job.stopGateRunId &&
        job.threadId &&
        job.status !== "queued" &&
        job.status !== "running" &&
        !hasPendingStop(job) &&
        (write === null || Boolean(job.write) === write)
    ) ?? null
  );
}

async function waitForSingleJobSnapshot(cwd, reference, options = {}) {
  // An empty value is no limit of 0, but Number("") is 0.
  const requestedMs = Number(options.timeoutMs?.trim() || NaN);
  const timeoutMs = Math.max(0, Number.isNaN(requestedMs) ? DEFAULT_STATUS_WAIT_TIMEOUT_MS : requestedMs);
  const pollIntervalMs = Math.max(100, Number(options.pollIntervalMs) || DEFAULT_STATUS_POLL_INTERVAL_MS);
  const deadline = Date.now() + timeoutMs;
  let snapshot = buildSingleJobSnapshot(cwd, reference);

  while (isActiveJobStatus(snapshot.job.status) && Date.now() < deadline) {
    await sleep(Math.min(pollIntervalMs, Math.max(0, deadline - Date.now())));
    snapshot = buildSingleJobSnapshot(cwd, reference, { workspaceRoot: snapshot.workspaceRoot });
  }

  return {
    ...snapshot,
    waitTimedOut: isActiveJobStatus(snapshot.job.status),
    timeoutMs
  };
}

async function resolveLatestTrackedTaskThread(cwd, options = {}) {
  const workspaceRoot = resolveWorkspaceRoot(cwd);
  const jobs = sortJobsNewestFirst(listJobs(workspaceRoot)).filter((job) => job.id !== options.excludeJobId);
  const visibleJobs = filterJobsForCurrentClaudeSession(jobs);
  // A cancelled task whose processes may still run counts too: a resume would share its session.
  const activeTask = visibleJobs.find(
    (job) =>
      job.jobClass === "task" &&
      !job.stopGateRunId &&
      (job.status === "queued" || job.status === "running" || hasPendingStop(job))
  );
  if (activeTask) {
    throw new Error(`Task ${activeTask.id} is still running. Use /copilot:status before continuing it.`);
  }

  const trackedTask = findLatestResumableTaskJob(visibleJobs, Boolean(options.write));
  return trackedTask ? { id: trackedTask.threadId } : null;
}

export async function executeTaskRun(request) {
  const workspaceRoot = resolveWorkspaceRoot(request.cwd);

  const taskMetadata = buildTaskRunMetadata({
    prompt: request.prompt,
    resumeLast: request.resumeLast
  });

  let resumeThreadId = null;
  if (request.resumeLast) {
    const latestThread = await resolveLatestTrackedTaskThread(workspaceRoot, {
      excludeJobId: request.jobId,
      write: request.write
    });
    if (!latestThread) {
      throw new Error(
        `No previous Copilot task thread was found for this repository. A ${request.write ? "--write" : "read-only"} task resumes only a ${request.write ? "--write" : "read-only"} task; use --fresh to start a new task.`
      );
    }
    resumeThreadId = latestThread.id;
  }

  if (!request.prompt && !resumeThreadId) {
    throw new Error("Provide a prompt, a prompt file, piped stdin, or use --resume-last.");
  }

  const result = await runPromptModeTurn(workspaceRoot, {
    resumeSessionId: resumeThreadId,
    prompt: request.prompt,
    defaultPrompt: resumeThreadId ? DEFAULT_CONTINUE_PROMPT : "",
    model: request.model,
    effort: request.effort,
    write: Boolean(request.write),
    addDirs: request.contextDir ? [request.contextDir] : [],
    onProgress: request.onProgress,
    threadName: resumeThreadId ? null : buildPersistentTaskThreadName(request.prompt || DEFAULT_CONTINUE_PROMPT),
    guardStart: guardCopilotStart(workspaceRoot, request.jobId),
    versionChecked: request.versionCheckedIn === workspaceRoot
  });

  const rawOutput = typeof result.finalMessage === "string" ? result.finalMessage : "";
  const failureMessage = describeRunFailure(result);
  const failureReason = result.status !== 0 ? explainFailedRun(result) : null;
  // A run can fail after Copilot answered, for example when a read-only run starts a write tool, and
  // the answer alone would read like a success.
  const failureNote =
    result.status !== 0 && rawOutput ? `\nThe Copilot run failed${failureMessage ? `: ${failureMessage}` : "."}\n` : "";
  const rendered =
    renderTaskResult(
      {
        rawOutput,
        failureMessage,
        reasoningSummary: result.reasoningSummary
      },
      {
        title: taskMetadata.title,
        jobId: request.jobId ?? null,
        write: Boolean(request.write)
      }
    ) + failureNote;
  const payload = {
    status: result.status,
    threadId: result.threadId,
    rawOutput,
    failureMessage: failureReason,
    touchedFiles: result.touchedFiles,
    reasoningSummary: result.reasoningSummary
  };

  return {
    exitStatus: result.status,
    copilotStillRunning: result.copilotStillRunning,
    errorMessage: result.error?.message,
    threadId: result.threadId,
    turnId: result.turnId,
    payload,
    rendered,
    summary: failureReason
      ? `Task failed: ${failureReason.split("\n", 1)[0]}`
      : firstMeaningfulLine(rawOutput, firstMeaningfulLine(failureMessage, `${taskMetadata.title} finished.`)),
    jobTitle: taskMetadata.title,
    jobClass: "task",
    write: Boolean(request.write)
  };
}

function buildReviewJobMetadata(reviewName, target) {
  return {
    kind: reviewName === "Adversarial Review" ? "adversarial-review" : "review",
    title: reviewName === "Review" ? "Copilot Review" : `Copilot ${reviewName}`,
    summary: `${reviewName} ${target.label}`
  };
}

function getJobKindLabel(kind, jobClass) {
  if (kind === "adversarial-review") {
    return "adversarial-review";
  }
  return jobClass === "review" ? "review" : "rescue";
}

function createCompanionJob({ prefix, kind, title, workspaceRoot, jobClass, summary, write = false }) {
  return createJobRecord({
    id: generateJobId(prefix),
    kind,
    kindLabel: getJobKindLabel(kind, jobClass),
    title,
    workspaceRoot,
    jobClass,
    summary,
    write
  });
}

function createTrackedProgress(job, options = {}) {
  const logFile = options.logFile ?? createJobLogFile(job.workspaceRoot, job.id, job.title);
  return {
    logFile,
    progress: createProgressReporter({
      stderr: Boolean(options.stderr),
      logFile,
      onEvent: createJobProgressUpdater(job.workspaceRoot, job.id)
    })
  };
}

function buildTaskRunMetadata({ prompt, resumeLast = false }) {
  if (!resumeLast && String(prompt ?? "").includes(STOP_REVIEW_TASK_MARKER)) {
    return {
      title: "Copilot Stop Gate Review",
      summary: "Stop-gate review of previous Claude turn"
    };
  }

  const title = resumeLast ? "Copilot Resume" : "Copilot Task";
  const fallbackSummary = resumeLast ? DEFAULT_CONTINUE_PROMPT : "Task";
  return {
    title,
    summary: shorten(prompt || fallbackSummary)
  };
}

function renderQueuedTaskLaunch(payload) {
  return `${payload.title} started in the background as ${payload.jobId}. Check /copilot:status ${payload.jobId} for progress.\n`;
}

function buildTaskJob(workspaceRoot, taskMetadata, write) {
  return createCompanionJob({
    prefix: "task",
    kind: "task",
    title: taskMetadata.title,
    workspaceRoot,
    jobClass: "task",
    summary: taskMetadata.summary,
    write
  });
}

function buildTaskRequest({ cwd, model, effort, prompt, write, resumeLast, jobId, contextDir, versionCheckedIn }) {
  return {
    cwd,
    model,
    effort,
    prompt,
    write,
    resumeLast,
    jobId,
    contextDir,
    versionCheckedIn
  };
}

function readTaskPrompt(cwd, options, positionals) {
  if (options["prompt-file"]) {
    return fs.readFileSync(path.resolve(cwd, options["prompt-file"]), "utf8");
  }

  const positionalPrompt = positionals.join(" ");
  return positionalPrompt || readStdinIfPiped();
}

function requireTaskRequest(prompt, resumeLast) {
  if (!prompt && !resumeLast) {
    throw new Error("Provide a prompt, a prompt file, piped stdin, or use --resume-last.");
  }
}

function spawnDetachedTaskWorker(cwd, jobId) {
  const scriptPath = path.join(ROOT_DIR, "scripts", "copilot-companion.mjs");
  const child = spawn(process.execPath, [scriptPath, "task-worker", "--cwd", cwd, "--job-id", jobId], {
    cwd,
    env: process.env,
    detached: true,
    stdio: "ignore",
    windowsHide: true
  });
  child.unref();
  return child;
}

// The record is written before the worker starts, because a worker that finds no record exits and the
// job would stay queued. The worker can claim and even finish the job before its pid is saved here, so
// the pid is saved only while the job is still queued.
export async function enqueueBackgroundTask(cwd, job, request, options = {}) {
  const spawnWorker = options.spawnWorkerImpl ?? spawnDetachedTaskWorker;
  let logFile;
  let queuedRecord;
  try {
    ({ logFile } = createTrackedProgress(job));
    appendLogLine(logFile, "Queued for background execution.");

    queuedRecord = {
      ...job,
      status: "queued",
      phase: "queued",
      pid: null,
      logFile,
      request
    };
    writeJobFile(job.workspaceRoot, job.id, queuedRecord);
    upsertJob(job.workspaceRoot, queuedRecord);
  } catch (error) {
    // No list names this job, so nothing else would ever remove its files.
    for (const resolveFile of [resolveJobFile, resolveJobLogFile]) {
      try {
        fs.rmSync(resolveFile(job.workspaceRoot, job.id), { force: true });
      } catch {
        // The launch error is the one the user needs.
      }
    }
    throw error;
  }

  let startError = null;
  let child = null;
  try {
    child = spawnWorker(cwd, job.id);
    if (!child.pid) {
      startError = await new Promise((resolve) => child.once("error", resolve));
    }
  } catch (error) {
    startError = error;
  }

  const errorMessage = startError
    ? `The background worker could not start: ${startError instanceof Error ? startError.message : String(startError)}`
    : null;
  const patch = errorMessage
    ? { status: "failed", phase: "failed", pid: null, errorMessage, completedAt: nowIso() }
    : { pid: child.pid, pidMark: markProcess(child.pid) };
  try {
    updateState(job.workspaceRoot, (state) => {
      const index = state.jobs.findIndex((entry) => entry.id === job.id);
      if (index === -1 || state.jobs[index].status !== "queued") {
        return;
      }
      writeJobFile(job.workspaceRoot, job.id, { ...queuedRecord, ...patch });
      state.jobs[index] = { ...state.jobs[index], ...patch, updatedAt: nowIso() };
    });
  } catch (saveError) {
    // A started worker runs the queued job and saves its own pid when it claims it, so the launch
    // still counts; only a worker that never started must be reported.
    if (!errorMessage) {
      try {
        appendLogLine(logFile, `Could not save the worker pid: ${saveError.message}`);
      } catch {
        // The log can fail with the state; the launch has still happened.
      }
    } else {
      throw new Error(`${errorMessage} The job could not be marked failed either: ${saveError.message}`);
    }
  }
  if (errorMessage) {
    appendLogLine(logFile, errorMessage);
    throw new Error(errorMessage);
  }

  return {
    payload: {
      jobId: job.id,
      status: "queued",
      title: job.title,
      summary: job.summary,
      logFile
    },
    logFile
  };
}

async function runForegroundCommand(job, runner, options = {}) {
  const { logFile, progress } = createTrackedProgress(job, {
    logFile: options.logFile,
    stderr: !options.json
  });
  const execution = await runTrackedJob(job, () => runner(progress), { logFile });
  outputResult(options.json ? execution.payload : execution.rendered, options.json);
  if (execution.exitStatus !== 0) {
    process.exitCode = execution.exitStatus;
  }
  return execution;
}

async function handleReviewCommand(argv, config) {
  const { options, positionals } = parseCommandInput(argv, config.flags);

  const cwd = resolveCommandCwd(options);
  const workspaceRoot = ensureGitRepository(cwd);
  const focusText = positionals.join(" ").trim();
  const target = resolveReviewTarget(cwd, {
    base: options.base,
    scope: options.scope,
    repoRoot: workspaceRoot
  });

  config.validateRequest?.(target, focusText);
  if (!hasReviewChanges(cwd, target, workspaceRoot)) {
    throw new Error(`Nothing to review: the ${target.label} is empty.`);
  }
  const metadata = buildReviewJobMetadata(config.reviewName, target);
  const job = createCompanionJob({
    prefix: "review",
    kind: metadata.kind,
    title: metadata.title,
    workspaceRoot,
    jobClass: "review",
    summary: metadata.summary
  });
  await runForegroundCommand(
    job,
    (progress) =>
      executeReviewRun({
        cwd,
        target,
        model: options.model,
        focusText,
        reviewName: config.reviewName,
        workspaceRoot,
        jobId: job.id,
        onProgress: progress
      }),
    { json: options.json }
  );
}

async function handleReview(argv) {
  return handleReviewCommand(argv, {
    reviewName: "Review",
    flags: COMMAND_FLAGS.review,
    validateRequest: validateNativeReviewRequest
  });
}

async function handleTask(argv) {
  const { options, positionals } = parseCommandInput(argv, COMMAND_FLAGS.task);

  const cwd = resolveCommandCwd(options);
  const workspaceRoot = resolveCommandWorkspace(options);
  const model = normalizeRequestedModel(options.model);
  const effort = normalizeReasoningEffort(options.effort);
  const prompt = readTaskPrompt(cwd, options, positionals);

  const resumeLast = Boolean(options["resume-last"] || options.resume);
  const fresh = Boolean(options.fresh);
  if (resumeLast && fresh) {
    throw new Error("Choose either --resume/--resume-last or --fresh.");
  }
  const write = Boolean(options.write);
  const contextDir = options["context-dir"] ? path.resolve(cwd, options["context-dir"]) : null;
  const taskMetadata = buildTaskRunMetadata({
    prompt,
    resumeLast
  });

  if (options.background) {
    // The worker runs Copilot in this folder. Windows can find another copilot program from another folder.
    await ensureCopilotAvailable(workspaceRoot);
    requireTaskRequest(prompt, resumeLast);

    const job = buildTaskJob(workspaceRoot, taskMetadata, write);
    const request = buildTaskRequest({
      cwd,
      model,
      effort,
      prompt,
      write,
      resumeLast,
      jobId: job.id,
      contextDir,
      // A relative PATH entry is looked up from the folder of the process, and the worker starts in cwd.
      versionCheckedIn: process.cwd() === cwd ? workspaceRoot : undefined
    });
    const { payload } = await enqueueBackgroundTask(cwd, job, request);
    outputCommandResult(payload, renderQueuedTaskLaunch(payload), options.json);
    return;
  }

  const job = buildTaskJob(workspaceRoot, taskMetadata, write);
  await runForegroundCommand(
    job,
    (progress) =>
      executeTaskRun({
        cwd,
        model,
        effort,
        prompt,
        write,
        resumeLast,
        jobId: job.id,
        contextDir,
        onProgress: progress
      }),
    { json: options.json }
  );
}

async function handleTaskWorker(argv) {
  const { options } = parseCommandInput(argv, {
    valueOptions: ["cwd", "job-id"]
  });

  if (!options["job-id"]) {
    throw new Error("Missing required --job-id for task-worker.");
  }

  // No check of the folder: when it is gone since the launch, an error here would leave the job queued for good.
  const workspaceRoot = resolveWorkspaceRoot(options.cwd ?? process.cwd());
  const jobId = options["job-id"];
  try {
    await runClaimedTask(workspaceRoot, jobId);
  } catch (error) {
    failWorkerJob(workspaceRoot, jobId, error);
    throw error;
  }
}

async function runClaimedTask(workspaceRoot, jobId) {
  const storedJob = readStoredJob(workspaceRoot, jobId);
  if (!storedJob) {
    throw new Error(`No stored job found for ${jobId}.`);
  }

  const request = storedJob.request;
  if (!request || typeof request !== "object") {
    throw new Error(`Stored job ${jobId} is missing its task request payload.`);
  }

  // A cancel and this claim both change the job under the state lock, so only one of them wins.
  let claimed = false;
  let refusal = "the job was cancelled or removed before its worker claimed it.";
  updateState(workspaceRoot, (state) => {
    const index = state.jobs.findIndex((job) => job.id === jobId);
    if (index === -1 || state.jobs[index].status !== "queued") {
      return;
    }
    const { sessionId, createdAt } = state.jobs[index];
    try {
      // The session can close before this worker starts, so the time of the job counts.
      assertSessionOpen(state, sessionId, Date.parse(createdAt));
    } catch (error) {
      refusal = error.message;
      return;
    }
    state.jobs[index] = {
      ...state.jobs[index],
      status: "running",
      pid: process.pid,
      pidMark: markSelf(),
      updatedAt: nowIso()
    };
    claimed = true;
  });
  if (!claimed) {
    try {
      appendLogLine(storedJob.logFile, `Not started: ${refusal}`);
    } catch {
      // The log is only a record; an error here must not mark the job failed.
    }
    return;
  }

  const { logFile, progress } = createTrackedProgress(
    {
      ...storedJob,
      workspaceRoot
    },
    {
      logFile: storedJob.logFile ?? null
    }
  );
  const execution = await runTrackedJob(
    {
      ...storedJob,
      workspaceRoot,
      logFile
    },
    () =>
      executeTaskRun({
        ...request,
        onProgress: progress
      }),
    { logFile }
  );
  // The run's final status write can fail and be logged only; the job must not stay running.
  const stopError = execution.copilotStillRunning ? execution.errorMessage : null;
  const saveError = new Error(
    `${stopError ? `${stopError}\nAlso, ` : ""}its final status could not be saved; the job log has its output`
  );
  failWorkerJob(workspaceRoot, jobId, Object.assign(saveError, { copilotStillRunning: Boolean(stopError) }), stopError);
}

// The worker's output goes nowhere, and nothing else watches it. A worker that stops early must not
// leave its job queued or running, but a cancel or a finished run stays as it is.
function failWorkerJob(workspaceRoot, jobId, error, summary = null) {
  const errorMessage = `The background worker stopped: ${error instanceof Error ? error.message : String(error)}`;
  try {
    updateJobRecord(workspaceRoot, jobId, (job) =>
      job?.status === "queued" || (job?.status === "running" && job.pid === process.pid)
        ? {
            ...job,
            status: "failed",
            phase: "failed",
            pid: null,
            copilotPid: error?.copilotStillRunning ? job.copilotPid : null,
            ...(summary ? { summary, runSummary: job.summary } : {}),
            errorMessage,
            completedAt: nowIso()
          }
        : null
    );
  } catch {
    // The job stays active; /copilot:cancel still clears it.
  }
}

async function handleStatus(argv) {
  const { options, positionals } = parseCommandInput(argv, COMMAND_FLAGS.status);

  const cwd = resolveCommandCwd(options, true);
  const reference = positionals[0] ?? "";
  if (reference) {
    const snapshot = options.wait
      ? await waitForSingleJobSnapshot(cwd, reference, {
          timeoutMs: options["timeout-ms"],
          pollIntervalMs: options["poll-interval-ms"]
        })
      : buildSingleJobSnapshot(cwd, reference);
    outputCommandResult(snapshot, renderJobStatusReport(snapshot.job), options.json);
    return;
  }

  if (options.wait) {
    throw new Error("`status --wait` requires a job id.");
  }

  const report = buildStatusSnapshot(cwd, { all: options.all });
  outputResult(renderStatusPayload(report, options.json), options.json);
}

function handleResult(argv) {
  const { options, positionals } = parseCommandInput(argv, COMMAND_FLAGS.result);

  const cwd = resolveCommandCwd(options, true);
  const reference = positionals[0] ?? "";
  const { workspaceRoot, job } = resolveResultJob(cwd, reference);
  const storedJob = readStoredJob(workspaceRoot, job.id);
  const payload = {
    job,
    storedJob
  };

  outputCommandResult(payload, renderStoredJobResult(job, storedJob), options.json);
}

function handleTaskResumeCandidate(argv) {
  const { options } = parseCommandInput(argv, {
    valueOptions: ["cwd"],
    booleanOptions: ["json"]
  });

  const workspaceRoot = resolveCommandWorkspace(options);
  const sessionId = getCurrentClaudeSessionId();
  const jobs = filterJobsForCurrentClaudeSession(sortJobsNewestFirst(listJobs(workspaceRoot)));
  // The mode of the next run is not known yet, so any mode counts; the caller sees which one it is.
  const candidate = findLatestResumableTaskJob(jobs);

  const payload = {
    available: Boolean(candidate),
    sessionId,
    candidate:
      candidate == null
        ? null
        : {
            id: candidate.id,
            status: candidate.status,
            title: candidate.title ?? null,
            summary: candidate.summary ?? null,
            threadId: candidate.threadId,
            write: Boolean(candidate.write),
            completedAt: candidate.completedAt ?? null,
            updatedAt: candidate.updatedAt ?? null
          }
  };

  const rendered = candidate
    ? `Resumable task found: ${candidate.id} (${candidate.status}).\n`
    : "No resumable task found for this session.\n";
  outputCommandResult(payload, rendered, options.json);
}

function readStoredJobOrEmpty(workspaceRoot, jobId) {
  try {
    return readStoredJob(workspaceRoot, jobId) ?? {};
  } catch {
    return {};
  }
}

// Changes the job record and its state entry in one locked step.
function updateJobRecord(workspaceRoot, jobId, change) {
  updateState(workspaceRoot, (state) => {
    const index = state.jobs.findIndex((job) => job.id === jobId);
    const next = change(index === -1 ? null : state.jobs[index]);
    if (next) {
      try {
        writeJobFile(workspaceRoot, jobId, { ...readStoredJobOrEmpty(workspaceRoot, jobId), ...next });
      } catch {
        // Status and cancel act on the state entry, so it must be saved also without the job file.
      }
      state.jobs[index] = { ...next, updatedAt: nowIso() };
    }
  });
}

// The job is marked cancelled and its pids are read in one locked step, as the worker claim and the
// Copilot start use the same lock: a job either started before this step, and its pids are stopped, or
// finds itself cancelled and never starts. The signals come only after the lock is released. The pids
// stay in the record until every signal is sent, so a cancel that fails or is stopped can run again.
// `overrideFailed` is for the Stop gate only: a job whose companion the gate stopped can save itself as
// failed first, and the gate's stop is still what ended it.
export async function cancelJob(workspaceRoot, jobId, options = {}) {
  const terminate = options.terminateImpl ?? terminateProcessTree;
  const reason = options.reason ?? "Cancelled by user.";
  const completedAt = nowIso();
  const cancels = (status) => isActiveJobStatus(status) || (options.overrideFailed && status === "failed");
  let cancelled = null;
  updateJobRecord(workspaceRoot, jobId, (current) => {
    if (!current || !(cancels(current.status) || hasPendingStop(current))) {
      throw new Error(
        current
          ? `Job ${jobId} is already ${current.status}, so there is nothing to cancel.`
          : `No job found for "${jobId}". Run /copilot:status to list known jobs.`
      );
    }
    // A finished job whose stop did not finish keeps its outcome; only its processes are stopped.
    cancelled = {
      ...current,
      ...stopMarks(current),
      ...(cancels(current.status)
        ? {
            status: "cancelled",
            phase: "cancelled",
            completedAt,
            cancelledAt: completedAt,
            errorMessage: reason
          }
        : {})
    };
    return cancelled;
  });

  const { keys, outcomes } = await stopJobProcesses(cancelled, async (key) =>
    terminate(cancelled[key], { mark: cancelled[`${key}Mark`] })
  );
  // A new cancel signals the job's own pids. A stored pid that is still alive fails its own stop
  // without `orphans`, which asks for the retry below; one that is gone needs nothing. So a stop that
  // left only the job's other pid is covered by that pid's own stop. Any other child whose parent has
  // exited is out of a new cancel's reach.
  const stored = [cancelled.pid, cancelled.copilotPid];
  const untracked = (reason) => (reason?.orphans ? reason.stillRunning.filter((pid) => !stored.includes(pid)) : []);
  const allStopped = outcomes.every(
    ({ status, reason }) => status === "fulfilled" || (reason?.orphans && untracked(reason).length === 0)
  );
  if (allStopped && isPlainId(jobId)) {
    try {
      fs.rmSync(resolveJobPatchDir(workspaceRoot, jobId), { recursive: true, force: true });
    } catch {
      // The processes are stopped. The folder is tried again when the job leaves the list.
    }
  }
  // The pids are cleared only after all stops: the wait for the state lock blocks, and on Windows it
  // would hold back Copilot's stop. A pid that has exited and left only children is cleared too, because
  // keeping it would only block a resume.
  const done = keys.filter((_, index) => outcomes[index].status === "fulfilled" || outcomes[index].reason?.orphans);
  const notes = keys.filter((_, index) => outcomes[index].value?.reused).map((key) => reusedPidNote(cancelled[key]));
  const errorMessage =
    notes.length > 0 ? [cancelled.errorMessage, ...notes].filter(Boolean).join(" ") : cancelled.errorMessage;
  // An undefined field is not saved; a missing one would stay in the job file, which is merged.
  const restored =
    cancelled.runSummary != null && done.includes("copilotPid") ? { summary: cancelled.runSummary, runSummary: undefined } : {};
  let clearError = null;
  try {
    if (done.length > 0) {
      updateJobRecord(workspaceRoot, jobId, (current) => {
        const cleared = done.filter((key) => current?.[key] === cancelled[key]);
        return cleared.length > 0
          ? {
              ...current,
              ...Object.fromEntries(cleared.map((key) => [key, null])),
              ...restored,
              ...(notes.length > 0 ? { errorMessage } : {})
            }
          : null;
      });
    }
  } catch (error) {
    clearError = error;
  }
  try {
    appendLogLine(cancelled.logFile, reason);
  } catch {
    // The log is only a record; the processes are what matter.
  }
  const failures = outcomes
    .flatMap(({ status, reason }) => {
      if (status === "fulfilled") {
        return clearError ? [clearError] : [];
      }
      if (!clearError || !reason?.orphans) {
        return [reason];
      }
      // The record keeps the pid, so a retry is needed to clear it; the children are still named.
      return [
        Object.assign(new Error(`${reason.message}\nThe job record could not be updated: ${clearError.message}`), {
          orphans: true,
          stillRunning: reason.stillRunning,
          retry: true
        })
      ];
    })
    // One failed update can stand for both stops, but it is named once.
    .filter((reason, index, all) => reason !== clearError || all.indexOf(reason) === index)
    .filter((reason) => !reason?.orphans || reason.retry || untracked(reason).length > 0);
  if (failures.length > 0) {
    const parts = [
      `Job ${jobId} is ${cancelled.status}, but a process could not be stopped (${failures.map((reason) => reason?.message ?? String(reason ?? "no error detail")).join("; ")}).`
    ];
    const orphans = [...new Set(failures.flatMap(untracked))];
    if (orphans.length === 1) {
      parts.push(
        `The parent of PID ${orphans[0]} has exited, so a new cancel cannot reach it. If Task Manager still shows it as a Copilot or gh process, end it there.`
      );
    } else if (orphans.length > 1) {
      parts.push(
        `The parents of ${orphans.map((pid) => `PID ${pid}`).join(", ")} have exited, so a new cancel cannot reach them. If Task Manager still shows them as Copilot or gh processes, end them there.`
      );
    }
    if (failures.some((reason) => !reason?.orphans || reason.retry)) {
      parts.push(`Run /copilot:cancel ${jobId} again.`);
    }
    throw new Error(parts.join(" "));
  }
  return { job: { ...cancelled, ...restored, errorMessage, pid: null, copilotPid: null } };
}

async function handleCancel(argv) {
  const { options, positionals } = parseCommandInput(argv, COMMAND_FLAGS.cancel);

  const cwd = resolveCommandCwd(options, true);
  const reference = positionals[0] ?? "";
  const { workspaceRoot, job: selected } = resolveCancelableJob(cwd, reference, { env: process.env });
  const { job } = await cancelJob(workspaceRoot, selected.id);

  const payload = {
    jobId: job.id,
    status: job.status,
    title: job.title,
    // Prompt mode has no turn interrupt that another process can send, but scripts can read these fields.
    turnInterruptAttempted: false,
    turnInterrupted: false
  };

  outputCommandResult(payload, renderCancelReport(job), options.json);
}

async function main() {
  const [subcommand, ...argv] = process.argv.slice(2);
  if (!subcommand || subcommand === "help" || subcommand === "--help") {
    printUsage();
    return;
  }

  switch (subcommand) {
    case "setup":
      await handleSetup(argv);
      break;
    case "review":
      await handleReview(argv);
      break;
    case "adversarial-review":
      await handleReviewCommand(argv, {
        reviewName: "Adversarial Review",
        flags: COMMAND_FLAGS["adversarial-review"]
      });
      break;
    case "task":
      await handleTask(argv);
      break;
    case "task-worker":
      await handleTaskWorker(argv);
      break;
    case "status":
      await handleStatus(argv);
      break;
    case "result":
      handleResult(argv);
      break;
    case "task-resume-candidate":
      handleTaskResumeCandidate(argv);
      break;
    case "cancel":
      await handleCancel(argv);
      break;
    default:
      throw new Error(`Unknown subcommand: ${subcommand}`);
  }
}

// Tests import this module to give the background start a stand-in worker. Both paths are resolved,
// because Node runs the script from its real path when the plugin folder is a link.
function isMainModule() {
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMainModule()) {
  main().catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
  });
}
