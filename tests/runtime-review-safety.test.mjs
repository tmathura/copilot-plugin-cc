// Changed from upstream codex-plugin-cc (Apache-2.0): split out of tests/runtime.test.mjs;
// the review tests run the Copilot companion against the fake copilot CLI.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import test from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

import {
  buildEnv,
  installFakeCopilot,
  readFakeChildPids,
  readFakeCopilotRuns,
  readFakeVersionPids
} from "./fake-copilot-fixture.mjs";
import { withReviewPatches } from "../plugins/copilot/scripts/copilot-companion.mjs";
import { collectReviewContext, resolveReviewTarget } from "../plugins/copilot/scripts/lib/git.mjs";
import { resolveJobPatchDir } from "../plugins/copilot/scripts/lib/state.mjs";
import { DIFF_ARGS, git, gitBytes, initGitRepo, makeTempDir, noteChild, run } from "./helpers.mjs";
import {
  PLUGIN_ROOT,
  REVIEW_JSON,
  SCRIPT,
  addDirsOf,
  assertReadOnlyRun,
  breakStops,
  brokenStopEnv,
  busyPatchFolderEnv,
  findJob,
  findPatchDirs,
  isAlive,
  killLeftCopilots,
  largeText,
  makeLargeRepo,
  makeRepo,
  patchListEntry,
  patchesOf,
  readJobs,
  runReview,
  setUpTasks,
  snapshot,
  splitRepoPart,
  waitFor,
  withCompanionEnv,
  writeFile
} from "./runtime-helpers.mjs";

test("a review changes no file, even with --write and a Copilot that writes when it can", () => {
  for (const [subcommand, args] of [["review", []], ["adversarial-review", ["--write"]]]) {
    const repo = makeRepo();
    const before = snapshot(repo);
    const { result, runs, dataDir } = runReview(subcommand, repo, {
      behavior: "write-attempt",
      args,
      env: { FAKE_COPILOT_ANSWER: REVIEW_JSON }
    });

    assert.equal(result.status, 0, `${subcommand}: ${result.stderr}`);
    assertReadOnlyRun(runs[0], dataDir);
    assert.deepEqual(snapshot(repo), before, subcommand);
  }
});

test("a review refuses to run when Copilot is too old or rejects the read-only arguments", () => {
  const old = runReview("review", makeRepo(), { behavior: "old-version" });
  assert.equal(old.result.status, 1);
  assert.match(old.result.stderr, /Copilot CLI 1\.0\.92 is not supported/);
  assert.deepEqual(old.runs, []);

  const rejected = runReview("review", makeRepo(), { behavior: "reject-flags" });
  assert.equal(rejected.result.status, 1);
  assert.match(rejected.result.stdout, /Copilot stopped before it sent a result \(exit 1\)/);
  assert.match(rejected.result.stdout, /unknown option '--available-tools=view,glob,grep'/);
  assert.deepEqual(rejected.runs, []);
});

test("an adversarial review asks for the JSON as plain text in the final message, not through a tool", () => {
  const { runs } = runReview("adversarial-review", makeRepo(), { env: { FAKE_COPILOT_ANSWER: REVIEW_JSON } });

  assert.match(runs[0].prompt, /Write your answer as plain text in your final message: only valid JSON/);
  assert.match(runs[0].prompt, /Do not call a tool to return it/);
  assert.doesNotMatch(runs[0].prompt, /the provided schema/);
});

test("an adversarial review whose last turn has no answer fails with a clear error, not an earlier message", () => {
  const approval = JSON.stringify({ verdict: "approve", summary: "Ship it.", findings: [], next_steps: [] });
  for (const earlier of [undefined, approval]) {
    const env = earlier ? { FAKE_COPILOT_ANSWER: earlier } : {};
    const { result } = runReview("adversarial-review", makeRepo(), { behavior: "no-final-message", args: ["--json"], env });
    const payload = JSON.parse(result.stdout);

    assert.equal(result.status, 1);
    assert.equal(payload.result, null);
    assert.match(payload.parseError, /Copilot ended its last turn without an answer, so the review has no verdict\. Run the review again\./);
    assert.equal(payload.copilot.stdout, "");

    const rendered = runReview("adversarial-review", makeRepo(), { behavior: "no-final-message", env });
    assert.equal(rendered.result.status, 1);
    assert.doesNotMatch(rendered.result.stdout, /Verdict: approve|Need to check what setup prints/);
    assert.match(rendered.result.stdout, /without an answer/);
    assert.match(rendered.result.stdout, /I would approve/);
  }
});

const SECOND_TRY_NOTE = /Copilot's first try ended without an answer, so the review asked it once more in the same session\./;

// Copilot's first run ends with an empty message; the second one, in the same session, does what the
// test chooses.
function runEmptyThen(resumeBehavior, options = {}) {
  return runReview("adversarial-review", options.repo ?? makeRepo(), {
    behavior: "empty-last-turn",
    args: options.args,
    env: {
      FAKE_COPILOT_RESUME_BEHAVIOR: resumeBehavior,
      FAKE_COPILOT_ANSWER: options.answer ?? REVIEW_JSON,
      FAKE_COPILOT_EMPTY_TEXT: options.emptyText ?? ""
    }
  });
}

test("an adversarial review with an empty last turn asks once more in the same session and gives that verdict", () => {
  const { result, runs, dataDir } = runEmptyThen("ok", { repo: makeLargeRepo(), args: ["--model", "test-model"] });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Verdict: needs-attention/);
  assert.match(result.stdout, SECOND_TRY_NOTE);
  assert.match(result.stdout, /Reasoning:\n- Read the diff first\.\n- Looked at the request\./);
  assert.doesNotMatch(result.stdout, /Ship it early/);
  assert.match(result.stderr, /Copilot ended its last turn without an answer\. Asking once more in the same session\./);

  assert.equal(runs.length, 2);
  const [first, second] = runs;
  const sessionId = first.args.find((arg) => arg.startsWith("--session-id=")).slice("--session-id=".length);
  assert.ok(second.args.includes(`--resume=${sessionId}`), second.args.join(" "));
  // Only the session argument differs, so the model and the read-only arguments are the same.
  const otherArgs = (copilotRun) => copilotRun.args.filter((arg) => !/^--(session-id|resume)=/.test(arg));
  assert.deepEqual(otherArgs(second), otherArgs(first));
  assert.ok(second.args.some((arg) => arg.includes("test-model")), second.args.join(" "));
  for (const copilotRun of runs) {
    assertReadOnlyRun(copilotRun, dataDir);
  }
  assert.ok(Object.keys(patchesOf(first)).length > 0);
  assert.deepEqual(patchesOf(second), patchesOf(first));
  assert.deepEqual(findPatchDirs(dataDir), []);
  assert.match(second.prompt, /Finish the review\./);
  assert.match(second.prompt, /only the JSON verdict that the first message of this session asks for, as plain text/);
  assert.match(second.prompt, /Do not call a tool to return it/);

  for (const emptyText of ["", " \n"]) {
    const payload = JSON.parse(runEmptyThen("ok", { args: ["--json"], emptyText }).result.stdout);
    assert.equal(payload.secondTry, true);
    assert.equal(payload.result.verdict, "needs-attention");
    assert.deepEqual(payload.reasoningSummary, ["Read the diff first.", "Looked at the request."]);
  }
});

test("an adversarial review whose second try gives no valid verdict fails after exactly two runs and says why", () => {
  const wrongShape = JSON.stringify({ verdict: "approve" });
  const bothReasonings = ["Read the diff first.", "Looked at the request."];
  const noAnswer = /^Copilot ended its last turn without an answer, so the review has no verdict\. Run the review again\.$/;
  for (const [resumeBehavior, answer, expectedError, reasoning, emptyText] of [
    ["empty-last-turn", undefined, noAnswer, ["Read the diff first."]],
    ["empty-last-turn", undefined, noAnswer, ["Read the diff first."], " \n"],
    ["fail", undefined, /^fake copilot: model request failed$/, bothReasonings],
    ["ok", wrongShape, /^The JSON does not match the review schema: /, bothReasonings]
  ]) {
    const { result, runs } = runEmptyThen(resumeBehavior, { answer, emptyText, args: ["--json"] });
    const payload = JSON.parse(result.stdout);

    assert.equal(result.status, 1, resumeBehavior);
    assert.equal(runs.length, 2, resumeBehavior);
    assert.equal(payload.result, null, resumeBehavior);
    assert.match(payload.parseError, expectedError);
    assert.equal(payload.secondTry, true, resumeBehavior);
    assert.deepEqual(payload.reasoningSummary, reasoning, resumeBehavior);

    const rendered = runEmptyThen(resumeBehavior, { answer, emptyText });
    assert.equal(rendered.result.status, 1, resumeBehavior);
    assert.match(rendered.result.stdout, SECOND_TRY_NOTE);
    assert.doesNotMatch(rendered.result.stdout, /Verdict:/);
  }
});

test("an adversarial review that failed, was stopped or gave text gets no second try", () => {
  for (const [behavior, answer] of [
    ["fail", undefined],
    ["truncated", undefined],
    ["forbidden-tool", undefined],
    ["ok", "This is not JSON."],
    ["ok", REVIEW_JSON]
  ]) {
    const env = answer ? { FAKE_COPILOT_ANSWER: answer } : {};
    const { result, runs } = runReview("adversarial-review", makeRepo(), { behavior, args: ["--json"], env });
    const label = `${behavior} ${answer}`;

    assert.equal(result.status, answer === REVIEW_JSON ? 0 : 1, label);
    assert.equal(runs.length, 1, label);
    assert.equal("secondTry" in JSON.parse(result.stdout), false, label);

    const rendered = runReview("adversarial-review", makeRepo(), { behavior, env });
    assert.equal(rendered.runs.length, 1, label);
    assert.doesNotMatch(rendered.result.stdout, SECOND_TRY_NOTE);
  }
});

test("a job that is cancelled after an empty last turn starts no second Copilot and stays cancelled", () => {
  const { result, runs, dataDir } = runReview("adversarial-review", makeLargeRepo(), { behavior: "empty-then-cancelled" });

  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.match(
    result.stderr,
    /Copilot's last turn had no answer, and the second try failed: The job was cancelled or removed before Copilot started/
  );
  assert.equal(runs.length, 1);
  assert.equal(addDirsOf(runs[0]).length, 1);
  assert.equal(readJobs(dataDir)[0].status, "cancelled");
  assert.deepEqual(findPatchDirs(dataDir), []);
});

test("a second try whose Copilot cannot be stopped keeps its answer and the Copilot pid, so a cancel can still stop it", async () => {
  const cwd = makeRepo();
  const tasks = setUpTasks("empty-last-turn", {
    cwd,
    env: { FAKE_COPILOT_RESUME_BEHAVIOR: "hang-after-result", FAKE_COPILOT_ANSWER: REVIEW_JSON }
  });
  await withCompanionEnv(tasks.env, async ({ cancelJob, executeReviewRun }) => {
    const { runTrackedJob } = await import("../plugins/copilot/scripts/lib/tracked-jobs.mjs");
    const summary = "Adversarial Review working tree diff";
    const job = { id: "review-stuck-copilot", jobClass: "review", workspaceRoot: cwd, summary };
    const target = resolveReviewTarget(cwd, {});
    const request = { cwd, workspaceRoot: cwd, target, jobId: job.id, reviewName: "Adversarial Review" };
    // The first run ends by itself, so only the second one meets the broken stop.
    const mendStops = breakStops();
    try {
      const { exitStatus, rendered } = await runTrackedJob(job, () => executeReviewRun(request)).finally(mendStops);

      assert.equal(exitStatus, 1);
      assert.match(rendered, SECOND_TRY_NOTE);
      assert.ok(rendered.includes(REVIEW_JSON), rendered);
      assert.match(rendered, /Copilot \(process \d+\) could not be stopped: the stop failed/);
      const [[copilotPid, childPid]] = readFakeChildPids(tasks.binDir);
      const failed = findJob(tasks.dataDir, job.id);
      assert.deepEqual([failed.status, failed.pid, failed.copilotPid], ["failed", null, copilotPid]);
      assert.equal(tasks.runs().length, 2);
      assert.ok(isAlive(copilotPid));

      await cancelJob(cwd, job.id);

      await waitFor(() => !isAlive(copilotPid) && !isAlive(childPid));
      const stopped = findJob(tasks.dataDir, job.id);
      assert.deepEqual([stopped.copilotPid, stopped.summary], [null, summary]);
    } finally {
      killLeftCopilots(tasks.binDir);
    }
  });
});

test("a review whose Copilot cannot be stopped shows its answer and starts Copilot only once", () => {
  for (const [subcommand, answer] of [["review", "Do not ship yet."], ["adversarial-review", REVIEW_JSON]]) {
    const tasks = setUpTasks("hang-after-result", { cwd: makeRepo(), env: { FAKE_COPILOT_ANSWER: answer } });
    try {
      const { status, stdout } = tasks.companion([subcommand], brokenStopEnv());

      assert.equal(status, 1, subcommand);
      assert.ok(stdout.includes(answer), stdout);
      assert.match(stdout, /Copilot \(process \d+\) could not be stopped: the stop failed/);
      assert.equal(tasks.runs().length, 1, subcommand);
      const [[copilotPid]] = readFakeChildPids(tasks.binDir);
      const [job] = readJobs(tasks.dataDir);
      assert.deepEqual([job.status, job.copilotPid], ["failed", copilotPid], subcommand);
      assert.equal(job.summary, job.errorMessage, subcommand);
    } finally {
      killLeftCopilots(tasks.binDir);
    }
  }
});

test("an adversarial review takes the JSON from the last turn, after an earlier message", () => {
  const { result } = runReview("adversarial-review", makeRepo(), {
    args: ["--json"],
    env: { FAKE_COPILOT_EARLIER: "Need to check what setup prints.", FAKE_COPILOT_ANSWER: REVIEW_JSON }
  });
  const payload = JSON.parse(result.stdout);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(payload.result.verdict, "needs-attention");
  assert.equal(payload.copilot.stdout, REVIEW_JSON);
});

test("an adversarial review whose run fails with an empty last turn reports the failure", () => {
  const { result } = runReview("adversarial-review", makeRepo(), { behavior: "truncated", args: ["--json"] });
  const payload = JSON.parse(result.stdout);

  assert.equal(result.status, 1);
  assert.equal(payload.result, null);
  assert.match(payload.parseError, /fake copilot: connection lost/);
  assert.doesNotMatch(payload.parseError, /without an answer/);
  assert.equal(payload.copilot.stdout, "");
});

test("an adversarial review whose Copilot calls a json tool is stopped with a clear error", async () => {
  const { result, runs } = runReview("adversarial-review", makeRepo(), {
    behavior: "forbidden-tool",
    env: { FAKE_COPILOT_TOOL: "json" }
  });

  assert.equal(result.status, 1);
  assert.match(result.stdout, /Copilot started the tool "json", which a read-only run does not allow\. The run was stopped\./);
  await waitFor(() => !isAlive(runs[0].pid));
});

test("a review whose Copilot searches text gives its answer, under both names of the search tool", () => {
  for (const tool of ["rg", "grep"]) {
    for (const [subcommand, expected] of [
      ["review", /Do not ship yet\./],
      ["adversarial-review", /Verdict: needs-attention/]
    ]) {
      const { result } = runReview(subcommand, makeRepo(), {
        env: { FAKE_COPILOT_TOOL: tool, FAKE_COPILOT_ANSWER: REVIEW_JSON }
      });

      assert.equal(result.status, 0, `${subcommand}, ${tool}: ${result.stdout}`);
      assert.match(result.stderr, new RegExp(`Running tool: ${tool}\\.`));
      assert.match(result.stdout, expected);
    }
  }
});

test("a review whose Copilot starts a write tool is stopped and its process is killed", async () => {
  for (const subcommand of ["review", "adversarial-review"]) {
    const repo = makeRepo();
    const before = snapshot(repo);
    const { result, runs, dataDir } = runReview(subcommand, repo, { behavior: "forbidden-tool" });

    assert.equal(result.status, 1, subcommand);
    assert.match(result.stdout, /Copilot started the tool "create", which a read-only run does not allow/);
    assert.equal(readJobs(dataDir)[0].status, "failed");
    assert.deepEqual(snapshot(repo), before);
    await waitFor(() => !isAlive(runs[0].pid));
  }
});

test("an adversarial review whose run fails or is stopped after valid JSON still fails and says why", () => {
  const approval = JSON.stringify({ verdict: "approve", summary: "Ship it.", findings: [], next_steps: [] });
  const cases = [
    ["forbidden-tool", /Copilot started the tool "create"/],
    ["fail", /fake copilot: model request failed/]
  ];

  for (const [behavior, expectedError] of cases) {
    const { result } = runReview("adversarial-review", makeRepo(), {
      behavior,
      args: ["--json"],
      env: { FAKE_COPILOT_ANSWER: approval }
    });
    const payload = JSON.parse(result.stdout);

    assert.equal(result.status, 1, behavior);
    assert.equal(payload.result, null, behavior);
    assert.equal(payload.rawOutput, approval, behavior);
    assert.match(payload.parseError, expectedError);

    const rendered = runReview("adversarial-review", makeRepo(), { behavior, env: { FAKE_COPILOT_ANSWER: approval } });
    assert.equal(rendered.result.status, 1, behavior);
    assert.doesNotMatch(rendered.result.stdout, /Verdict: approve/);
    assert.match(rendered.result.stdout, expectedError);
  }
});

test("above the inline limit, a working-tree review reads the exact patches from a folder that is then removed", () => {
  const repo = makeTempDir();
  initGitRepo(repo);
  for (const name of ["a.txt", "b.txt", "c.txt", "deleted.txt", "latin1.txt"]) {
    writeFile(repo, name, `${name} v1\n`);
  }
  git(repo, "add", ".");
  git(repo, "commit", "-q", "-m", "init");
  git(repo, "rm", "-q", "deleted.txt");
  writeFile(repo, "a.txt", "a.txt STAGED_MARKER\n");
  git(repo, "add", "a.txt");
  writeFile(repo, "a.txt", "a.txt UNSTAGED_MARKER\n");
  writeFile(repo, "b.txt", "b.txt UNSTAGED_MARKER\n");
  // More than spawnSync's default 1 MiB buffer.
  writeFile(repo, "c.txt", `${Array.from({ length: 15000 }, (_, index) => `line ${index} ${"x".repeat(90)}`).join("\n")}\nBIG_END\n`);
  git(repo, "add", "c.txt");
  // "café" in Latin-1: bytes that are not UTF-8 must reach the patch unchanged.
  fs.writeFileSync(path.join(repo, "latin1.txt"), Buffer.from([0x63, 0x61, 0x66, 0xe9, 0x0a]));
  writeFile(repo, "new.txt", "untracked file\n");
  const before = snapshot(repo);

  const { result, runs } = runReview("adversarial-review", repo, { env: { FAKE_COPILOT_ANSWER: REVIEW_JSON } });

  assert.equal(result.status, 0, result.stderr);
  const [patchDir] = addDirsOf(runs[0]);
  assert.ok(patchDir);
  assert.equal(fs.existsSync(patchDir), false);
  const patches = patchesOf(runs[0]);
  assert.deepEqual(Object.keys(patches).sort(), [
    "staged-001.patch",
    "staged-002.patch",
    "staged-003.patch",
    "unstaged-001.patch",
    "unstaged-002.patch",
    "unstaged-003.patch",
    "untracked.md"
  ]);
  const join = (prefix) => Buffer.concat(["001", "002", "003"].map((number) => patches[`${prefix}-${number}.patch`]));
  assert.ok(join("staged").equals(gitBytes(repo, "diff", "--cached", ...DIFF_ARGS)));
  assert.ok(join("unstaged").equals(gitBytes(repo, "diff", ...DIFF_ARGS)));
  assert.ok(patches["staged-002.patch"].length > 1024 * 1024);
  assert.ok(patches["unstaged-003.patch"].includes(Buffer.from([0x2b, 0x63, 0x61, 0x66, 0xe9, 0x0a])));
  assert.match(patches["staged-001.patch"].toString("utf8"), /^diff --git a\/a\.txt b\/a\.txt\n[\s\S]*\+a\.txt STAGED_MARKER/);
  assert.match(patches["staged-002.patch"].toString("utf8"), /^diff --git a\/c\.txt b\/c\.txt\n[\s\S]*\+BIG_END\n$/);
  assert.match(patches["staged-003.patch"].toString("utf8"), /^diff --git a\/deleted\.txt b\/deleted\.txt\ndeleted file mode 100644\n[^\n]*\n--- a\/deleted\.txt/);
  assert.match(patches["unstaged-001.patch"].toString("utf8"), /-a\.txt STAGED_MARKER\n\+a\.txt UNSTAGED_MARKER/);
  assert.match(patches["untracked.md"].toString("utf8"), /### new\.txt\n```\nuntracked file\n```/);
  assert.match(runs[0].prompt, /lightweight summary/i);
  assert.match(runs[0].prompt, /Read every file listed below with the view tool/);
  assert.match(runs[0].prompt, /read each file to its last line, in line ranges where needed/);
  const entry = (name, label) => patchListEntry(patchDir, patches, name, label);
  assert.ok(
    runs[0].prompt.includes(
      [
        "## Patch Files",
        "",
        entry("staged-001.patch", "diff --git a/a.txt b/a.txt"),
        entry("staged-002.patch", "diff --git a/c.txt b/c.txt"),
        entry("staged-003.patch", "diff --git a/deleted.txt b/deleted.txt"),
        entry("unstaged-001.patch", "diff --git a/a.txt b/a.txt"),
        entry("unstaged-002.patch", "diff --git a/b.txt b/b.txt"),
        entry("unstaged-003.patch", "diff --git a/latin1.txt b/latin1.txt"),
        entry("untracked.md", "untracked files"),
        ""
      ].join("\n")
    ),
    runs[0].prompt
  );
  assert.doesNotMatch(runs[0].prompt, /STAGED_MARKER|UNSTAGED_MARKER|BIG_END/);
  assert.deepEqual(snapshot(repo), before);
});

test("a review sends Copilot no file behind a folder link or junction that leads outside the repo", () => {
  const base = makeTempDir();
  const repo = path.join(base, "repo");
  const outside = path.join(base, "outside");
  fs.mkdirSync(outside);
  fs.mkdirSync(repo);
  fs.writeFileSync(path.join(outside, "key.txt"), "SECRET_OUTSIDE_MARKER\n");
  makeRepo(repo);
  // A junction needs no extra rights on Windows; elsewhere git lists the folder link itself.
  fs.symlinkSync(outside, path.join(repo, "linkdir"), process.platform === "win32" ? "junction" : "dir");
  const note = "### linkdir\n(skipped: symlink)";

  const inline = runReview("review", repo, { env: { FAKE_COPILOT_ANSWER: REVIEW_JSON } });
  assert.equal(inline.result.status, 0, inline.result.stderr);
  assert.ok(inline.runs[0].prompt.includes(note), inline.runs[0].prompt);
  assert.doesNotMatch(inline.runs[0].prompt, /SECRET_OUTSIDE_MARKER|linkdir\/key\.txt/);

  // More than the inline limit, so the untracked files go to untracked.md.
  writeFile(repo, "big.txt", `${Array.from({ length: 15000 }, (_, index) => `line ${index} ${"x".repeat(90)}`).join("\n")}\n`);
  git(repo, "add", "big.txt");
  const above = runReview("review", repo, { env: { FAKE_COPILOT_ANSWER: REVIEW_JSON } });
  assert.equal(above.result.status, 0, above.result.stderr);
  const patches = patchesOf(above.runs[0]);
  assert.ok(patches["untracked.md"].toString("utf8").includes(note));
  for (const text of [above.runs[0].prompt, ...Object.values(patches).map((data) => data.toString("utf8"))]) {
    assert.doesNotMatch(text, /SECRET_OUTSIDE_MARKER|linkdir\/key\.txt/);
  }
});

test(
  "a review stopped with SIGTERM or SIGINT removes its patch folder, before or while Copilot runs",
  { skip: process.platform === "win32" && "Windows stops the tree with taskkill /T" },
  async () => {
    for (const [behavior, signal, exitCode] of [
      ["hang", "SIGTERM", 143],
      ["hang", "SIGINT", 130],
      ["hang-version", "SIGTERM", 143],
      ["hang-version", "SIGINT", 130]
    ]) {
      const repo = makeTempDir();
      initGitRepo(repo);
      for (const name of ["a.txt", "b.txt", "c.txt"]) {
        writeFile(repo, name, `${name} v1\n`);
      }
      git(repo, "add", ".");
      git(repo, "commit", "-q", "-m", "init");
      for (const name of ["a.txt", "b.txt"]) {
        writeFile(repo, name, `${name} v2\n`);
      }
      writeFile(repo, "c.txt", largeText("c.txt v2"));
      const binDir = makeTempDir();
      const dataDir = makeTempDir();
      const { recordPath } = installFakeCopilot(binDir, behavior);
      const args = [SCRIPT, "adversarial-review"];
      const companion = spawn(process.execPath, args, {
        cwd: repo,
        env: buildEnv(binDir, { CLAUDE_PLUGIN_DATA: dataDir }),
        stdio: ["ignore", "pipe", "pipe"]
      });
      noteChild(companion, process.execPath, args);
      const exited = new Promise((resolve) => companion.on("close", (code) => resolve(code)));
      // A stop that does not work must fail the test, not hang it.
      const fallback = setTimeout(() => companion.kill("SIGKILL"), 15000);
      await waitFor(() =>
        behavior === "hang" ? readFakeCopilotRuns(recordPath).length > 0 : readFakeVersionPids(binDir).length > 0
      );
      const label = `${behavior} ${signal}`;
      assert.equal(findPatchDirs(dataDir).length, 1, label);

      companion.kill(signal);
      const code = await exited;
      clearTimeout(fallback);

      assert.equal(code, exitCode, label);
      assert.deepEqual(findPatchDirs(dataDir), [], label);
    }
  }
);

test("above the inline limit, a branch review gets one patch per changed file, without local edits", () => {
  const repo = makeTempDir();
  initGitRepo(repo);
  for (const name of ["a.txt", "b.txt", "c.txt"]) {
    writeFile(repo, name, `${name} v1\n`);
  }
  git(repo, "add", ".");
  git(repo, "commit", "-q", "-m", "init");
  git(repo, "checkout", "-q", "-b", "feature");
  writeFile(repo, "a.txt", "a.txt BRANCH_MARKER\n");
  writeFile(repo, "c.txt", largeText("c.txt BRANCH_MARKER"));
  git(repo, "mv", "b.txt", "renamed.txt");
  git(repo, "commit", "-qam", "change");
  writeFile(repo, "a.txt", "a.txt LOCAL_MARKER\n");

  const { result, runs } = runReview("review", repo, { args: ["--base", "main"] });

  assert.equal(result.status, 0, result.stderr);
  const [patchDir] = addDirsOf(runs[0]);
  assert.equal(fs.existsSync(patchDir), false);
  const patches = patchesOf(runs[0]);
  assert.deepEqual(Object.keys(patches).sort(), ["branch-001.patch", "branch-002.patch", "branch-003.patch"]);
  const mergeBase = git(repo, "merge-base", "HEAD", "main").trim();
  const joined = Buffer.concat(Object.keys(patches).sort().map((name) => patches[name]));
  assert.ok(joined.equals(gitBytes(repo, "diff", ...DIFF_ARGS, `${mergeBase}..HEAD`)));
  assert.match(patches["branch-002.patch"].toString("utf8"), /^diff --git a\/c\.txt b\/c\.txt\n[\s\S]*\+c\.txt BRANCH_MARKER\n/);
  // The rename is one patch with both names.
  assert.match(patches["branch-003.patch"].toString("utf8"), /^diff --git a\/b\.txt b\/renamed\.txt\nsimilarity index 100%\nrename from b\.txt\nrename to renamed\.txt\n$/);
  assert.doesNotMatch(joined.toString("utf8"), /LOCAL_MARKER/);
  assert.ok(runs[0].prompt.includes(`- ${path.join(patchDir, "branch-003.patch")} (4 lines): diff --git a/b.txt b/renamed.txt\n`));
  assert.doesNotMatch(runs[0].prompt, /LOCAL_MARKER/);
});

test("a patch file that cannot be written stops the review before Copilot starts and removes the folder", async (t) => {
  const repo = makeTempDir();
  initGitRepo(repo);
  for (const name of ["a.txt", "b.txt"]) {
    writeFile(repo, name, `${name} v1\n`);
  }
  git(repo, "add", ".");
  git(repo, "commit", "-q", "-m", "init");
  for (const name of ["a.txt", "b.txt"]) {
    writeFile(repo, name, `${name} v2\n`);
  }
  const workspaceRoot = makeTempDir();
  // tests/helpers.mjs removes the companion's own data folder export, so this one is used.
  const previousDataDir = process.env.CLAUDE_PLUGIN_DATA;
  process.env.CLAUDE_PLUGIN_DATA = makeTempDir();
  t.after(() => {
    if (previousDataDir === undefined) {
      delete process.env.CLAUDE_PLUGIN_DATA;
    } else {
      process.env.CLAUDE_PLUGIN_DATA = previousDataDir;
    }
  });
  const patchDir = resolveJobPatchDir(workspaceRoot, "review-write-fail");
  const context = collectReviewContext(repo, resolveReviewTarget(repo, {}), { maxInlineFiles: 0 });
  const writeFileSync = fs.writeFileSync;
  let patchWrites = 0;
  t.mock.method(fs, "writeFileSync", (file, ...rest) => {
    if (String(file).endsWith(".patch") && ++patchWrites === 2) {
      throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
    }
    return writeFileSync(file, ...rest);
  });
  let started = false;

  await assert.rejects(
    withReviewPatches(context, { workspaceRoot, jobId: "review-write-fail" }, () => {
      started = true;
    }),
    /disk full/
  );

  assert.equal(patchWrites, 2);
  assert.equal(started, false);
  assert.equal(fs.existsSync(patchDir), false);
});

// What the job log says about a patch folder that stays.
const BUSY_FOLDER_NOTE = /EBUSY.*holds the whole diff.*The plugin tries again when it removes the job\./;

test("a finished review comes back when its patch folder cannot be removed, and the job log names the folder", () => {
  const { result, dataDir } = runReview("review", makeLargeRepo(), { env: busyPatchFolderEnv() });

  assert.equal(result.status, 0, result.stderr);
  assert.notEqual(result.stdout.trim(), "");
  const [job] = readJobs(dataDir);
  assert.equal(job.status, "completed");
  const [patchDir] = findPatchDirs(dataDir);
  const note = fs.readFileSync(job.logFile, "utf8").split("\n").find((line) => line.includes(patchDir));
  assert.match(note ?? "", BUSY_FOLDER_NOTE);
});

// Runs withReviewPatches in this process, where no patch folder can be removed.
async function withBusyPatchFolder(t, jobId, fn) {
  const repo = makeLargeRepo();
  const context = collectReviewContext(repo, resolveReviewTarget(repo, {}));
  const { rmSync } = fs;
  t.mock.method(fs, "rmSync", (target, ...rest) => {
    if (String(target).endsWith(".patches")) {
      throw Object.assign(new Error("EBUSY: resource busy or locked"), { code: "EBUSY" });
    }
    return rmSync(target, ...rest);
  });
  await withCompanionEnv({ CLAUDE_PLUGIN_DATA: makeTempDir() }, () =>
    fn({ repo, context, patchDir: resolveJobPatchDir(repo, jobId) })
  );
}

test("a run that says Copilot still runs keeps its error and the Copilot pid when the patch folder cannot be removed", async (t) => {
  const { createJobLogFile, createProgressReporter, guardCopilotStart, runTrackedJob } = await import(
    "../plugins/copilot/scripts/lib/tracked-jobs.mjs"
  );
  const id = "review-busy-still-running";
  await withBusyPatchFolder(t, id, async ({ repo, context, patchDir }) => {
    const logFile = createJobLogFile(repo, id);
    const onProgress = createProgressReporter({ logFile });
    const stillRunning = Object.assign(new Error("Copilot could not be stopped"), { copilotStillRunning: true });

    await assert.rejects(
      runTrackedJob(
        { id, jobClass: "review", workspaceRoot: repo },
        () =>
          withReviewPatches(context, { workspaceRoot: repo, jobId: id, onProgress }, async () => {
            // Any live process can stand in for Copilot.
            guardCopilotStart(repo, id)(() => process.pid);
            throw stillRunning;
          }),
        { logFile }
      ),
      (error) => error === stillRunning
    );

    const job = findJob(process.env.CLAUDE_PLUGIN_DATA, id);
    assert.deepEqual([job.status, job.errorMessage, job.copilotPid], ["failed", stillRunning.message, process.pid]);
    const note = fs.readFileSync(logFile, "utf8").split("\n").find((line) => line.includes(patchDir));
    assert.match(note ?? "", BUSY_FOLDER_NOTE);
  });
});

test("an error of the patch files comes out when the patch folder cannot be removed", async (t) => {
  const jobId = "review-busy-write-fail";
  await withBusyPatchFolder(t, jobId, async ({ repo, context, patchDir }) => {
    const { writeFileSync } = fs;
    t.mock.method(fs, "writeFileSync", (file, ...rest) => {
      if (String(file).endsWith(".patch")) {
        throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
      }
      return writeFileSync(file, ...rest);
    });
    const notes = [];
    const request = { workspaceRoot: repo, jobId, onProgress: (note) => notes.push(note) };

    await assert.rejects(withReviewPatches(context, request, () => assert.fail("Copilot started")), /disk full/);

    assert.equal(notes.length, 1);
    assert.ok(notes[0].includes(patchDir), notes[0]);
  });
});

test("a finished review comes back when the report of the busy patch folder fails too", async (t) => {
  const jobId = "review-busy-no-report";
  await withBusyPatchFolder(t, jobId, async ({ repo, context }) => {
    let reports = 0;
    const onProgress = () => {
      reports += 1;
      throw new Error("no report");
    };

    const review = await withReviewPatches(context, { workspaceRoot: repo, jobId, onProgress }, async () => "the review");

    assert.equal(review, "the review");
    assert.equal(reports, 1);
  });
});

test("a signal while Copilot runs ends the review with its exit code when the patch folder cannot be removed", async () => {
  for (const [signal, exitCode] of [["SIGTERM", 143], ["SIGINT", 130]]) {
    const { binDir, dataDir, cwd, env } = setUpTasks("hang", { cwd: makeLargeRepo(), env: busyPatchFolderEnv() });
    const args = [SCRIPT, "review"];
    const companion = spawn(process.execPath, args, { cwd, env, stdio: ["ignore", "pipe", "pipe", "ipc"] });
    noteChild(companion, process.execPath, args);
    const exited = new Promise((resolve) => companion.on("close", (code) => resolve(code)));
    // A stop that does not work must fail the test, not hang it.
    const fallback = setTimeout(() => companion.kill("SIGKILL"), 30000);
    try {
      await waitFor(() => readFakeChildPids(binDir).length > 0, 20000);
      companion.send(signal);

      assert.equal(await exited, exitCode, signal);
      const [patchDir] = findPatchDirs(dataDir);
      assert.ok(fs.readFileSync(readJobs(dataDir)[0].logFile, "utf8").includes(patchDir), signal);
      await waitFor(() => !readFakeChildPids(binDir).flat().some(isAlive));
    } finally {
      clearTimeout(fallback);
      for (const pid of [companion.pid, ...readFakeChildPids(binDir).flat()].filter(isAlive)) {
        process.kill(pid, "SIGKILL");
      }
    }
  }
});

test("a signal before Copilot starts ends the review with its exit code when the patch folder cannot be removed", () => {
  const moduleUrl = (file) => JSON.stringify(pathToFileURL(file).href);
  // The run stands for the time when only the handler of the patch folder is there.
  const source = `
import { withReviewPatches } from ${moduleUrl(SCRIPT)};
import { collectReviewContext, resolveReviewTarget } from ${moduleUrl(path.join(PLUGIN_ROOT, "scripts", "lib", "git.mjs"))};
const cwd = process.cwd();
const request = { workspaceRoot: cwd, jobId: "review-early-signal", onProgress: () => {} };
await withReviewPatches(collectReviewContext(cwd, resolveReviewTarget(cwd, {})), request, () => {
  process.emit(process.argv[1], process.argv[1]);
});
`;
  for (const [signal, exitCode] of [["SIGTERM", 143], ["SIGINT", 130]]) {
    const result = run(process.execPath, ["--input-type=module", "-e", source, signal], {
      cwd: makeLargeRepo(),
      env: { ...process.env, ...busyPatchFolderEnv(), CLAUDE_PLUGIN_DATA: makeTempDir() }
    });

    assert.equal(result.status, exitCode, result.stderr);
  }
});

test("above the inline limit, a branch review keeps a trailing no-break space on the last changed file name", () => {
  const repo = makeTempDir();
  initGitRepo(repo);
  const names = ["a.txt", "b.txt", "z.txt "];
  for (const name of names) {
    writeFile(repo, name, `${name} v1\n`);
  }
  git(repo, "add", ".");
  git(repo, "commit", "-q", "-m", "init");
  git(repo, "checkout", "-q", "-b", "feature");
  writeFile(repo, "a.txt", largeText("a.txt v2"));
  for (const name of names.slice(1)) {
    writeFile(repo, name, `${name} v2\n`);
  }
  git(repo, "commit", "-qam", "change");

  const { result, runs } = runReview("review", repo, { args: ["--base", "main"] });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(addDirsOf(runs[0]).length, 1);
  assert.ok(runs[0].prompt.includes("## Changed Files\n\na.txt\nb.txt\nz.txt \n\n## Patch Files"), runs[0].prompt);
});

test("focus text with shell characters reaches the prompt unchanged, in a repo path with spaces", () => {
  const repo = path.join(makeTempDir(), "repo with spaces & more");
  fs.mkdirSync(repo);
  makeRepo(repo);
  const focus = `$(touch pwned) & echo "hi" | more; 'quoted' %PATH% \`id\``;

  const { result, runs } = runReview("adversarial-review", repo, {
    args: ["--scope", "working-tree", focus],
    env: { FAKE_COPILOT_ANSWER: REVIEW_JSON }
  });

  assert.equal(result.status, 0, result.stderr);
  assert.ok(runs[0].prompt.includes(`User focus: ${focus}\n`));
  assert.equal(fs.existsSync(path.join(repo, "pwned")), false);
});

// The only change is new files with more than 256 KB of text together.
function makeRepoWithNewFiles() {
  const repo = makeTempDir();
  initGitRepo(repo);
  writeFile(repo, "app.txt", "v1\n");
  git(repo, "add", "app.txt");
  git(repo, "commit", "-q", "-m", "init");
  const files = Array.from({ length: 30 }, (_, index) => {
    const number = String(index + 1).padStart(2, "0");
    return { name: `new-${number}.txt`, text: `NEW_TEXT_MARKER_${number} ${"x".repeat(10 * 1024)}` };
  });
  for (const { name, text } of files) {
    writeFile(repo, name, `${text}\n`);
  }
  return { repo, files };
}

test("a review of many small new files names them in the prompt and gives Copilot their text in parts", () => {
  const { repo, files } = makeRepoWithNewFiles();

  const { result, runs } = runReview("review", repo);

  assert.equal(result.status, 0, result.stderr);
  const { prompt } = runs[0];
  assert.doesNotMatch(prompt, /NEW_TEXT_MARKER/);
  const [patchDir] = addDirsOf(runs[0]);
  assert.ok(patchDir, "the review has no patch folder");
  assert.equal(fs.existsSync(patchDir), false);
  assert.ok(prompt.includes(`## Changed Files\n\n${files.map(({ name }) => name).join("\n")}\n`), prompt);
  const patches = patchesOf(runs[0]);
  // Two of these new files do not fit in one part.
  const parts = files.map((_, index) => (index === 0 ? "untracked.md" : `untracked-${String(index + 1).padStart(3, "0")}.md`));
  assert.deepEqual(Object.keys(patches).sort(), [...parts].sort());
  assert.ok(
    prompt.includes(`${parts.map((name) => patchListEntry(patchDir, patches, name, "untracked files")).join("\n")}\n`),
    prompt
  );
  assert.match(prompt, /## Untracked Files\n\n[^\n]*untracked\.md[^\n]*untracked-NNN\.md[^\n]*or the reason why it was skipped/);
  const { before, inside } = splitRepoPart(prompt);
  assert.match(before, /Do not open a new file by its own name, because it can be a link/);
  assert.doesNotMatch(inside, /Do not open/);
  assert.equal(
    Buffer.concat(parts.map((name) => patches[name])).toString("utf8"),
    files.map(({ name, text }) => `### ${name}\n\`\`\`\n${text}\n\`\`\``).join("\n\n")
  );
});

test("a review sends Copilot a new file with a code block inside one block, in the prompt and in untracked.md", () => {
  const repo = makeRepo();
  const text = "```js\nx\n```\n### src/auth.js";
  const block = `### guide.md\n\`\`\`\`\n${text}\n\`\`\`\``;
  writeFile(repo, "guide.md", `${text}\n`);

  const inline = runReview("review", repo);
  assert.equal(inline.result.status, 0, inline.result.stderr);
  assert.ok(inline.runs[0].prompt.includes(`## Untracked Files\n\n${block}\n`), inline.runs[0].prompt);

  // More than the inline limit, so the text of the new file goes to untracked.md.
  writeFile(repo, "src/app.js", largeText("v2"));
  const above = runReview("review", repo);
  assert.equal(above.result.status, 0, above.result.stderr);
  assert.doesNotMatch(above.runs[0].prompt, /### guide\.md/);
  assert.equal(patchesOf(above.runs[0])["untracked.md"].toString("utf8"), block);
});

test("a failed write of the second part of the new files' text stops the review before Copilot starts", async (t) => {
  const { repo } = makeRepoWithNewFiles();
  const workspaceRoot = makeTempDir();
  const previousDataDir = process.env.CLAUDE_PLUGIN_DATA;
  process.env.CLAUDE_PLUGIN_DATA = makeTempDir();
  t.after(() => {
    if (previousDataDir === undefined) {
      delete process.env.CLAUDE_PLUGIN_DATA;
    } else {
      process.env.CLAUDE_PLUGIN_DATA = previousDataDir;
    }
  });
  const patchDir = resolveJobPatchDir(workspaceRoot, "review-untracked-fail");
  const context = collectReviewContext(repo, resolveReviewTarget(repo, {}), { maxInlineFiles: 0 });
  const { writeFileSync } = fs;
  const untrackedWrites = [];
  t.mock.method(fs, "writeFileSync", (file, ...rest) => {
    const name = path.basename(String(file));
    if (name.startsWith("untracked") && untrackedWrites.push(name) === 2) {
      throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
    }
    return writeFileSync(file, ...rest);
  });
  let started = false;

  await assert.rejects(
    withReviewPatches(context, { workspaceRoot, jobId: "review-untracked-fail" }, () => {
      started = true;
    }),
    /disk full/
  );

  assert.deepEqual(untrackedWrites, ["untracked.md", "untracked-002.md"]);
  assert.equal(started, false);
  assert.equal(fs.existsSync(patchDir), false);
});
