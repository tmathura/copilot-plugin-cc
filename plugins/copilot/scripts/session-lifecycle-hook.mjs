#!/usr/bin/env node
// Changed from upstream codex-plugin-cc (Apache-2.0): ported from session-lifecycle-hook.mjs for the
// Copilot CLI, with no broker and no transcript path. SessionStart exports the data folder under the
// companion's own name, not CLAUDE_PLUGIN_DATA, and both events use Claude Code's own
// CLAUDE_PLUGIN_DATA over an inherited export. A new export replaces the older ones of its name in the
// env file, or is added at the end when the file cannot be replaced. SessionEnd only starts this
// script again as a detached cleanup process, which gets the time of the end, and the workspace found
// without git, for the case that the folder is deleted or changed meanwhile. The cleanup closes the
// session and marks its active jobs cancelled in one locked update, stops their companions and Copilot
// processes by one shared deadline, and then removes the session's finished jobs and the jobs it
// stopped, all inside a time limit of its own. A job of a companion that started after the end stays.
// The search for the workspace has one time limit for all its git calls. A pid whose stop shows it has
// exited, or that now belongs to another program, counts as stopped.

import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { readStdinSync } from "./lib/fs.mjs";
import { terminateProcessTree } from "./lib/process.mjs";
import {
  COMPANION_PLUGIN_DATA_ENV,
  hasPendingStop,
  readJobFile,
  rememberWorkspaceRoot,
  resolveJobFile,
  resolvePluginDataDir,
  updateState,
  useHookPluginData,
  writeFileAtomic,
  writeJobFile
} from "./lib/state.mjs";
import { nowIso, reusedPidNote, SESSION_ID_ENV, stopJobProcesses, stopMarks } from "./lib/tracked-jobs.mjs";
import { findGitMarkerRoot, resolveWorkspaceRootWithin } from "./lib/workspace.mjs";

// Nothing outside ends the cleanup, so it needs an end of its own.
const SESSION_END_BUDGET_MS = 12000;
// A git that blocks must leave time for the lock, the stops and the last update.
const GIT_TIMEOUT_MS = 1000;
// One taskkill can take 2 s on a busy computer, and Copilot's stop starts after its companion's.
const STOP_WAIT_MS = 10000;
// On macOS and Linux, a Copilot that ignores SIGTERM must not go on for the whole stop wait.
const FORCE_KILL_AFTER_MS = 2000;
// The stop wait leaves this much for the last update, which removes the stopped jobs.
const FINAL_UPDATE_RESERVE_MS = 500;
// A job file is only a copy of the state entry. All job files of one update share this much Windows
// retry time, so they can never use up the time that the state save and the stops need.
const JOB_FILE_RETRY_MS = 200;
// Windows cannot replace a file that another program has open, and two variables must fit in the time
// limit of the hook. After this time the export is added at the end of the env file.
const ENV_FILE_RETRY_MS = 500;

function readHookInput() {
  const raw = readStdinSync().trim();
  if (!raw) {
    return {};
  }
  return JSON.parse(raw);
}

function shellEscape(value) {
  return `'${String(value).replace(/'/g, `'\"'\"'`)}'`;
}

function readEnvFile(envFile) {
  try {
    // The file can hold bytes of others that are not UTF-8, and latin1 keeps every byte.
    return fs.readFileSync(envFile, "latin1");
  } catch (error) {
    if (error.code === "ENOENT") {
      return "";
    }
    throw error;
  }
}

function missingLineEnd(text) {
  return text && !text.endsWith("\n") ? "\n" : "";
}

// Claude Code runs this hook again after a resume, a clear and a summary, and puts the whole file in
// front of each Bash command. So old exports must go, or the command gets too long for Windows.
function appendEnvVar(name, value) {
  const envFile = process.env.CLAUDE_ENV_FILE;
  if (!envFile || value == null || value === "") {
    return;
  }
  // Only the form of shellEscape, which can span lines: any other export of this name is not ours.
  const oldExports = new RegExp(`(?<=^|\\n)export ${name}='[^']*(?:'"'"'[^']*)*'(?:\\n|$)`, "g");
  const rest = readEnvFile(envFile).replace(oldExports, "");
  const exportLine = `export ${name}=${shellEscape(value)}\n`;
  try {
    writeFileAtomic(
      envFile,
      Buffer.concat([Buffer.from(rest + missingLineEnd(rest), "latin1"), Buffer.from(exportLine)]),
      Date.now() + ENV_FILE_RETRY_MS
    );
  } catch {
    // An append never touches the lines of others. A later run that can replace the file takes the old
    // exports out. Until then each run must not add the same export again, unless a line after it names
    // the variable and so can change it.
    const text = readEnvFile(envFile);
    const lines = `\n${text}`;
    const sameExport = `\n${Buffer.from(exportLine).toString("latin1")}`;
    const last = lines.lastIndexOf(sameExport);
    if (last === -1 || lines.includes(name, last + sameExport.length)) {
      fs.appendFileSync(envFile, missingLineEnd(text) + exportLine);
    }
  }
}

// The job file should agree with the state, also for a job that is kept after a failed stop. The
// state is what closes the session and stops the jobs, so a job file that cannot be written must not
// stop that; the state entry still holds the outcome.
function writeJobRecord(workspaceRoot, job, deadline) {
  let stored = {};
  try {
    stored = readJobFile(resolveJobFile(workspaceRoot, job.id), { deadline });
  } catch {
    // A missing or broken job file is rebuilt from the state entry.
  }
  try {
    writeJobFile(workspaceRoot, job.id, { ...stored, ...job }, { deadline });
  } catch {
    // Left as it was.
  }
}

// Job creation, the worker claim and the Copilot start all run under the state lock and refuse a
// closed session, so after the first step no job of this session can start anything new. A resumed
// session keeps its id, and it can start a job before this cleanup runs. So the close counts from
// endedAt, and a job stays when assertSessionOpen would let its companion go on.
export async function cleanupSessionJobs(cwd, sessionId, options = {}) {
  const terminate = options.terminateImpl ?? terminateProcessTree;
  const endedAt = options.endedAt ?? Date.now();
  if (!cwd || !sessionId) {
    return;
  }

  const deadline = Date.now() + SESSION_END_BUDGET_MS;
  const timeLeft = () => Math.max(0, deadline - Date.now());
  // The close is recorded even with no state yet: a companion may still be preparing the first job.
  let workspaceRoot = await resolveWorkspaceRootWithin(cwd, GIT_TIMEOUT_MS);
  // A folder, its .git or a link to it can be deleted since the end, and the lookup then finds another
  // workspace. Windows keeps the empty folder of a deleted worktree while a process works in it.
  if (options.rootAtEnd && findRootWithoutGit(cwd) !== options.rootAtEnd) {
    workspaceRoot = options.rootAtEnd;
  }
  rememberWorkspaceRoot(workspaceRoot);

  // A job whose earlier stop did not finish keeps its record for a later cancel; its pids may be old.
  const removedIds = new Set();
  const stopping = [];
  updateState(
    workspaceRoot,
    (state) => {
      const jobFilesDeadline = Math.min(deadline, Date.now() + JOB_FILE_RETRY_MS);
      const cancelledAt = nowIso();
      state.closedSessions.push({ id: sessionId, closedAt: new Date(endedAt).toISOString() });
      state.jobs = state.jobs.map((job) => {
        if (job.sessionId !== sessionId || hasPendingStop(job)) {
          return job;
        }
        // An older version saved no launchedAt. A job with neither time counts as old.
        if ((job.launchedAt ?? Date.parse(job.createdAt)) >= endedAt) {
          return job;
        }
        if (job.status !== "queued" && job.status !== "running") {
          removedIds.add(job.id);
          return job;
        }
        const cancelled = {
          ...job,
          ...stopMarks(job),
          status: "cancelled",
          phase: "cancelled",
          completedAt: cancelledAt,
          errorMessage: "The Claude session ended.",
          updatedAt: cancelledAt
        };
        stopping.push(cancelled);
        writeJobRecord(workspaceRoot, cancelled, jobFilesDeadline);
        return cancelled;
      });
    },
    { lockTimeoutMs: timeLeft(), deadline }
  );

  // The stops run at the same time, so three jobs cost no more time than one. A job keeps its record
  // while one of its own pids may still be alive, so /copilot:cancel can try again; as in cancel, a pid
  // that stopped or has exited is cleared, because it can be reused. The deadline also bounds each
  // taskkill, and a stop that runs out of time keeps its pids.
  const stopDeadline = Date.now() + Math.max(0, Math.min(STOP_WAIT_MS, timeLeft() - FINAL_UPDATE_RESERVE_MS));
  const stoppedPids = new Map();
  await Promise.all(
    stopping.map(async (job) => {
      const { keys, outcomes } = await stopJobProcesses(
        job,
        async (key) => terminate(job[key], { deadline: stopDeadline, forceKillAfterMs: FORCE_KILL_AFTER_MS, mark: job[`${key}Mark`] }),
        stopDeadline
      );
      // A stop that leaves only children of an exited pid is done with that pid: a cancel cannot reach
      // the children, and the pid may be reused. The job then keeps a note that names those children.
      const done = outcomes.map((outcome) => outcome.status === "fulfilled" || Boolean(outcome.reason?.orphans));
      const stored = keys.map((key) => job[key]);
      const children = [
        ...new Set(outcomes.flatMap((outcome) => (outcome.reason?.orphans ? outcome.reason.stillRunning : [])))
      ].filter((pid) => !stored.includes(pid));
      if (done.every(Boolean) && children.length === 0) {
        removedIds.add(job.id);
      } else {
        stoppedPids.set(job.id, {
          cleared: keys.filter((_, index) => done[index]).map((key) => [key, job[key]]),
          notes: keys.filter((_, index) => outcomes[index].value?.reused).map((key) => reusedPidNote(job[key])),
          children
        });
      }
    })
  );

  if (removedIds.size > 0 || stoppedPids.size > 0) {
    updateState(
      workspaceRoot,
      (state) => {
        const jobFilesDeadline = Math.min(deadline, Date.now() + JOB_FILE_RETRY_MS);
        state.jobs = state.jobs
          .filter((job) => !removedIds.has(job.id))
          .map((job) => {
            const { cleared = [], notes = [], children = [] } = stoppedPids.get(job.id) ?? {};
            const clearedNow = cleared.filter(([key, pid]) => job[key] === pid);
            if (clearedNow.length === 0 && children.length === 0) {
              return job;
            }
            const kept = { ...job, ...Object.fromEntries(clearedNow.map(([key]) => [key, null])) };
            if (children.length > 0) {
              notes.push(
                children.length === 1
                  ? `PID ${children[0]} kept running after its parent exited, so a cancel cannot reach it. If Task Manager still shows it as a Copilot or gh process, end it there.`
                  : `${children.map((pid) => `PID ${pid}`).join(", ")} kept running after their parents exited, so a cancel cannot reach them. If Task Manager still shows them as Copilot or gh processes, end them there.`
              );
            }
            if (notes.length > 0) {
              kept.errorMessage = [job.errorMessage ?? "The Claude session ended.", ...notes].join(" ");
            }
            writeJobRecord(workspaceRoot, kept, jobFilesDeadline);
            return kept;
          });
      },
      { lockTimeoutMs: timeLeft(), deadline }
    );
  }
}

function handleSessionStart(input) {
  appendEnvVar(SESSION_ID_ENV, input.session_id);
  // Not CLAUDE_PLUGIN_DATA: an export of that name would point another plugin's companion here. The
  // fallback is exported too, so the commands do not keep a folder inherited from another session.
  appendEnvVar(COMPANION_PLUGIN_DATA_ENV, resolvePluginDataDir());
}

// With no git, which can take longer than the hook has.
function findRootWithoutGit(cwd) {
  const markerRoot = findGitMarkerRoot(cwd);
  if (markerRoot) {
    return markerRoot;
  }
  try {
    return fs.realpathSync.native(cwd);
  } catch {
    return cwd;
  }
}

// Claude Code gives all SessionEnd hooks together 1.5 s, and then stops this process with its children.
// A child whose parent has already exited goes on, so the hook waits only for the child's start.
async function handleSessionEnd(input) {
  const endedAt = Date.now();
  const sessionId = input.session_id || process.env[SESSION_ID_ENV];
  if (!sessionId) {
    return;
  }
  const script = fileURLToPath(import.meta.url);
  const cwd = path.resolve(input.cwd || process.cwd());
  const child = spawn(process.execPath, [script, "cleanup", cwd, sessionId, String(endedAt), findRootWithoutGit(cwd)], {
    // Windows cannot delete a folder that a process works in, so not the user's folder.
    cwd: path.dirname(script),
    detached: true,
    stdio: "ignore",
    windowsHide: true
  });
  await once(child, "spawn");
  child.unref();
}

async function main() {
  useHookPluginData();
  if (process.argv[2] === "cleanup") {
    const [cwd, sessionId, endedAt, rootAtEnd] = process.argv.slice(3);
    await cleanupSessionJobs(cwd, sessionId, { endedAt: Number(endedAt), rootAtEnd });
    return;
  }

  const input = readHookInput();
  const eventName = process.argv[2] ?? input.hook_event_name ?? "";

  if (eventName === "SessionStart") {
    handleSessionStart(input);
    return;
  }

  if (eventName === "SessionEnd") {
    await handleSessionEnd(input);
  }
}

// Tests import this module to give the cleanup a stop that fails.
function isMainModule() {
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMainModule()) {
  main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  });
}
