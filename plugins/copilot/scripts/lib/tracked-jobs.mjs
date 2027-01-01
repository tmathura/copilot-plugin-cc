// Changed from upstream codex-plugin-cc (Apache-2.0): renamed for the copilot plugin; job status and
// progress writes go through one locked update and never revive a cancelled or missing job; a job
// starts Copilot inside a locked update and saves its pid there; a job record keeps the review gate's
// run id and the start time of its companion; the job log is owner-only on macOS and Linux; each saved
// pid has a mark that names its process, and cancel and SessionEnd share how a job's processes are
// stopped; a final status is saved also when the job file cannot be written; a run goes on when its log
// cannot be written; a finished run whose Copilot cannot be stopped keeps its result and the Copilot pid;
// the summary of a run that ended with an error names the error.
import fs from "node:fs";
import process from "node:process";

import { markProcess, markSelf } from "./process.mjs";
import {
  assertSessionOpen,
  makeOwnerOnly,
  processStartedAtMs,
  readJobFile,
  resolveJobFile,
  resolveJobLogFile,
  updateState,
  writeJobFile
} from "./state.mjs";

// The log holds the job's progress; the mode applies only when a write creates the file.
const LOG_WRITE = { encoding: "utf8", mode: 0o600 };

// So a stop that hangs cannot use up the time for Copilot.
const COMPANION_STOP_WAIT_MS = 1000;

export const SESSION_ID_ENV = "COPILOT_COMPANION_SESSION_ID";
// The review gate names its run, so its job is found by this id, not by its pid or its prompt.
export const STOP_GATE_RUN_ENV = "COPILOT_COMPANION_STOP_GATE_RUN_ID";

export function nowIso() {
  return new Date().toISOString();
}

function normalizeProgressEvent(value) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return {
      message: String(value.message ?? "").trim(),
      phase: typeof value.phase === "string" && value.phase.trim() ? value.phase.trim() : null,
      threadId: typeof value.threadId === "string" && value.threadId.trim() ? value.threadId.trim() : null,
      turnId: typeof value.turnId === "string" && value.turnId.trim() ? value.turnId.trim() : null,
      stderrMessage: value.stderrMessage == null ? null : String(value.stderrMessage).trim(),
      logTitle: typeof value.logTitle === "string" && value.logTitle.trim() ? value.logTitle.trim() : null,
      logBody: value.logBody == null ? null : String(value.logBody).trimEnd()
    };
  }

  return {
    message: String(value ?? "").trim(),
    phase: null,
    threadId: null,
    turnId: null,
    stderrMessage: String(value ?? "").trim(),
    logTitle: null,
    logBody: null
  };
}

export function appendLogLine(logFile, message) {
  const normalized = String(message ?? "").trim();
  if (!logFile || !normalized) {
    return;
  }
  fs.appendFileSync(logFile, `[${nowIso()}] ${normalized}\n`, LOG_WRITE);
}

export function appendLogBlock(logFile, title, body) {
  if (!logFile || !body) {
    return;
  }
  fs.appendFileSync(logFile, `\n[${nowIso()}] ${title}\n${String(body).trimEnd()}\n`, LOG_WRITE);
}

export function createJobLogFile(workspaceRoot, jobId, title) {
  const logFile = resolveJobLogFile(workspaceRoot, jobId);
  fs.writeFileSync(logFile, "", LOG_WRITE);
  // A log from an older version exists already, so the write above keeps its mode.
  makeOwnerOnly(logFile, 0o600);
  if (title) {
    appendLogLine(logFile, `Starting ${title}.`);
  }
  return logFile;
}

export function createJobRecord(base, options = {}) {
  const env = options.env ?? process.env;
  const sessionId = env[options.sessionIdEnv ?? SESSION_ID_ENV];
  const stopGateRunId = env[STOP_GATE_RUN_ENV];
  return {
    ...base,
    createdAt: nowIso(),
    launchedAt: processStartedAtMs(),
    ...(sessionId ? { sessionId } : {}),
    ...(stopGateRunId ? { stopGateRunId } : {})
  };
}

// A missing or broken job file must not stop the final status write; it is rebuilt from the run.
function readJobFileOrNull(jobFile) {
  try {
    return readJobFile(jobFile);
  } catch {
    return null;
  }
}

// Writes the job file and its state entry only while the job is still running, so a cancel stays.
// Status and cancel act on the state entry, so a final write passes onFileError: the entry is then saved
// also when the job file cannot be written, with the fields that onFileError returns.
function updateRunningJob(workspaceRoot, jobId, buildRecord, statePatch, onFileError) {
  updateState(workspaceRoot, (state) => {
    const index = state.jobs.findIndex((job) => job.id === jobId);
    if (index === -1 || state.jobs[index].status !== "running") {
      return;
    }
    const jobFile = resolveJobFile(workspaceRoot, jobId);
    const record = buildRecord(readJobFileOrNull(jobFile), state.jobs[index]);
    let fileErrorPatch = {};
    if (record) {
      try {
        writeJobFile(workspaceRoot, jobId, record);
      } catch (error) {
        if (!onFileError) {
          throw error;
        }
        fileErrorPatch = onFileError(error);
      }
    }
    state.jobs[index] = {
      ...state.jobs[index],
      ...statePatch,
      ...fileErrorPatch,
      updatedAt: nowIso()
    };
  });
}

// Cancel reads a job's pids under the same lock, so it either sees the Copilot pid or finds a job that
// never starts Copilot. The check, the start and the save run as one synchronous step.
export function guardCopilotStart(workspaceRoot, jobId) {
  return (start) => {
    updateState(workspaceRoot, (state) => {
      const index = state.jobs.findIndex((job) => job.id === jobId);
      if (index === -1 || state.jobs[index].status !== "running") {
        return;
      }
      assertSessionOpen(state, state.jobs[index].sessionId);
      const copilotPid = start();
      const patch = { copilotPid, copilotPidMark: copilotPid ? markProcess(copilotPid) : null };
      const storedJob = readJobFileOrNull(resolveJobFile(workspaceRoot, jobId));
      if (storedJob) {
        writeJobFile(workspaceRoot, jobId, { ...storedJob, ...patch });
      }
      state.jobs[index] = { ...state.jobs[index], ...patch, updatedAt: nowIso() };
    });
  };
}

// The marks to stop a job's pids by. A record of an older version has none, but the plugin saved it
// while its processes lived, so that time stands in; for a failed record it is the end, because a later
// cancel changes updatedAt. A cancel by that version can have come after the pid was used again, so for
// a cancelled record the time proves only that a later process is another one. A caller that saves the
// record saves these too, because the save changes the time; null says that there was no time.
export function stopMarks(job) {
  const unsure = job.status === "cancelled";
  const savedAt = Date.parse(unsure ? job.updatedAt : (job.completedAt ?? job.updatedAt));
  const timeMark = savedAt ? { savedAt, ...(unsure ? { unsure } : {}) } : null;
  const marks = {};
  for (const key of ["pid", "copilotPid"]) {
    if (job[key]) {
      const saved = job[`${key}Mark`];
      marks[`${key}Mark`] = saved === undefined ? timeMark : saved;
    }
  }
  return marks;
}

export function reusedPidNote(pid) {
  return `PID ${pid} now belongs to another program, so it was not stopped.`;
}

async function settledWithin(promise, ms) {
  let timer;
  await Promise.race([promise.catch(() => {}), new Promise((resolve) => (timer = setTimeout(resolve, ms)))]);
  clearTimeout(timer);
}

// Runs stop(key) for each pid of the job and gives the keys with their outcomes. Copilot is stopped as
// well as the companion, because a companion killed outright cannot stop its Copilot. On Windows the
// companion's taskkill normally ends Copilot too, so a second one started at the same time could meet
// a new process on that pid. Elsewhere both run at once, so a process that ignores SIGTERM costs one
// wait, not two. The wait for the companion leaves Copilot at least half of the time to the deadline.
export async function stopJobProcesses(job, stop, deadline = Infinity) {
  const keys = ["pid", "copilotPid"].filter((key) => job[key]);
  const waitMs = Math.min(COMPANION_STOP_WAIT_MS, (deadline - Date.now()) / 2);
  const stops = [];
  for (const key of keys) {
    const [companionStop] = stops;
    stops.push(
      companionStop && process.platform === "win32"
        ? settledWithin(companionStop, waitMs).then(() => stop(key))
        : stop(key)
    );
  }
  return { keys, outcomes: await Promise.allSettled(stops) };
}

export function createJobProgressUpdater(workspaceRoot, jobId) {
  const saved = { phase: null, threadId: null, turnId: null };

  return (event) => {
    const normalized = normalizeProgressEvent(event);
    const patch = {};
    for (const key of Object.keys(saved)) {
      if (normalized[key] && normalized[key] !== saved[key]) {
        patch[key] = normalized[key];
      }
    }

    if (Object.keys(patch).length === 0) {
      return;
    }

    try {
      updateRunningJob(workspaceRoot, jobId, (storedJob) => storedJob && { ...storedJob, ...patch }, patch);
      // Only a saved value is skipped next time, so a failed write is retried by the next event.
      Object.assign(saved, patch);
    } catch {
      // A status write that cannot take the state lock must not fail the run; the log keeps the line.
    }
  };
}

export function createProgressReporter({ stderr = false, logFile = null, onEvent = null } = {}) {
  if (!stderr && !logFile && !onEvent) {
    return null;
  }

  let logErrorShown = false;
  const showLogError = (error) => {
    if (stderr && !logErrorShown) {
      logErrorShown = true;
      process.stderr.write(`[copilot] Could not write the job log, so it is incomplete: ${messageOf(error)}\n`);
    }
  };

  return (eventOrMessage) => {
    const event = normalizeProgressEvent(eventOrMessage);
    const stderrMessage = event.stderrMessage ?? event.message;
    if (stderr && stderrMessage) {
      process.stderr.write(`[copilot] ${stderrMessage}\n`);
    }
    // The log only describes the run, so its errors must not end the run.
    try {
      appendLogLine(logFile, event.message);
    } catch (error) {
      showLogError(error);
    }
    try {
      appendLogBlock(logFile, event.logTitle, event.logBody);
    } catch (error) {
      showLogError(error);
    }
    onEvent?.(event);
  };
}

function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}

// The log lives on the same storage as the state, so it can fail with it; the run's outcome matters more.
function logQuietly(logFile, message) {
  try {
    appendLogLine(logFile, message);
  } catch {
    // Nothing more to do.
  }
}

// A new foreground job has no status yet. A stored job runs only while queued, or once this process
// has claimed it; a cancelled or removed job must never start.
function canStartJob(job, existing) {
  if (!existing) {
    return job.status === undefined;
  }
  return existing.status === "queued" || (existing.status === "running" && existing.pid === process.pid);
}

export async function runTrackedJob(job, runner, options = {}) {
  const runningRecord = {
    ...job,
    status: "running",
    startedAt: nowIso(),
    phase: "starting",
    pid: process.pid,
    pidMark: markSelf(),
    logFile: options.logFile ?? job.logFile ?? null
  };
  let started = false;
  updateState(job.workspaceRoot, (state) => {
    const index = state.jobs.findIndex((entry) => entry.id === job.id);
    const existing = index === -1 ? null : state.jobs[index];
    if (!canStartJob(job, existing)) {
      return;
    }
    // The stored record can hold the session even when the caller's copy of the job does not.
    assertSessionOpen(state, existing?.sessionId);
    assertSessionOpen(state, job.sessionId);
    writeJobFile(job.workspaceRoot, job.id, runningRecord);
    const timestamp = nowIso();
    if (existing) {
      state.jobs[index] = { ...existing, ...runningRecord, updatedAt: timestamp };
    } else {
      state.jobs.unshift({ createdAt: timestamp, ...runningRecord, updatedAt: timestamp });
    }
    started = true;
  });
  if (!started) {
    throw new Error(`Job ${job.id} was cancelled or removed before it started, so it did not run.`);
  }

  let execution;
  try {
    execution = await runner();
  } catch (error) {
    const errorMessage = messageOf(error);
    const completedAt = nowIso();
    const logFile = options.logFile ?? job.logFile ?? null;
    // A Copilot that could not be stopped keeps its pid, so a cancel can still stop it.
    const copilotPid = error?.copilotStillRunning ? {} : { copilotPid: null };
    // Status shows the summary, so it names the process that a cancel must still stop, or why the run failed.
    const summary = error?.copilotStillRunning
      ? { summary: errorMessage, runSummary: job.summary }
      : { summary: `${job.jobClass === "review" ? "Review" : "Task"} failed: ${errorMessage.split("\n", 1)[0]}` };
    let jobFileError = null;
    try {
      updateRunningJob(
        job.workspaceRoot,
        job.id,
        (storedJob, stateEntry) => {
          const existing = { ...runningRecord, ...storedJob };
          return {
            ...existing,
            status: "failed",
            phase: "failed",
            ...summary,
            errorMessage,
            pid: null,
            // The job file can be damaged, so the ids of a Copilot that still runs come from the state entry.
            ...(error?.copilotStillRunning
              ? { copilotPid: stateEntry.copilotPid, copilotPidMark: stateEntry.copilotPidMark }
              : copilotPid),
            completedAt,
            logFile: logFile ?? existing.logFile ?? null
          };
        },
        {
          status: "failed",
          phase: "failed",
          pid: null,
          ...copilotPid,
          ...summary,
          errorMessage,
          completedAt
        },
        (fileError) => {
          jobFileError = fileError;
        }
      );
    } catch (saveError) {
      // The runner's own error is the one the caller must see.
      logQuietly(logFile, `Could not save the failed job status: ${messageOf(saveError)}`);
    }
    // Only after the update: on an almost full disk, the log could take the space that the state needs.
    if (jobFileError) {
      logQuietly(logFile, `Could not write the job file: ${messageOf(jobFileError)}`);
    }
    throw error;
  }

  // A failed status write must not turn a finished run into a failed one, or hide its result.
  const logFile = options.logFile ?? job.logFile ?? null;
  const completionStatus = execution.exitStatus === 0 ? "completed" : "failed";
  const stopError = execution.copilotStillRunning ? execution.errorMessage : null;
  const completedAt = nowIso();
  try {
    updateRunningJob(
      job.workspaceRoot,
      job.id,
      (_storedJob, stateEntry) => ({
        ...runningRecord,
        status: completionStatus,
        threadId: execution.threadId ?? null,
        turnId: execution.turnId ?? null,
        pid: null,
        phase: completionStatus === "completed" ? "done" : "failed",
        completedAt,
        result: execution.payload,
        rendered: execution.rendered,
        ...(stopError
          ? { errorMessage: stopError, copilotPid: stateEntry.copilotPid, copilotPidMark: stateEntry.copilotPidMark }
          : {})
      }),
      {
        status: completionStatus,
        threadId: execution.threadId ?? null,
        turnId: execution.turnId ?? null,
        summary: execution.summary,
        phase: completionStatus === "completed" ? "done" : "failed",
        pid: null,
        // Status shows the summary, so it names the process that a cancel must still stop.
        ...(stopError
          ? { summary: stopError, runSummary: job.summary, errorMessage: stopError }
          : { copilotPid: null }),
        completedAt
      },
      (error) => ({
        errorMessage:
          (stopError ? `${stopError}\n` : "") +
          `The result could not be saved in the job file (${messageOf(error)}).` +
          (logFile && execution.rendered ? ` If the job log has it, it is only there: ${logFile}` : "")
      })
    );
  } catch (error) {
    logQuietly(logFile, `Could not save the final job status: ${messageOf(error)}`);
  }
  // Only after the final update: on an almost full disk, the log could take the space that the state needs.
  try {
    appendLogBlock(logFile, "Final output", execution.rendered);
  } catch {
    // A log write never hides a finished run's result.
  }
  return execution;
}
