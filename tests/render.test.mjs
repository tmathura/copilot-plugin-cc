// Changed from upstream codex-plugin-cc (Apache-2.0): renamed for the copilot plugin; only write tasks
// show a resume command.
import test from "node:test";
import assert from "node:assert/strict";

import {
  renderCancelReport,
  renderJobStatusReport,
  renderNativeReviewResult,
  renderReviewResult,
  renderStatusReport,
  renderStoredJobResult
} from "../plugins/copilot/scripts/lib/render.mjs";

// Splits a Markdown table row as CommonMark reads it: a backslash escapes the next character, so only
// a pipe that is not escaped ends a cell.
function tableCells(row) {
  const cells = [];
  let cell = "";
  for (let index = 0; index < row.length; index += 1) {
    if (row[index] === "\\") {
      cell += row.slice(index, index + 2);
      index += 1;
    } else if (row[index] === "|") {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += row[index];
    }
  }
  cells.push(cell.trim());
  return cells.slice(1, -1);
}

test("renderReviewResult degrades gracefully when JSON is missing required review fields", () => {
  const output = renderReviewResult(
    {
      parsed: {
        verdict: "approve",
        summary: "Looks fine."
      },
      rawOutput: JSON.stringify({
        verdict: "approve",
        summary: "Looks fine."
      }),
      parseError: null
    },
    {
      reviewLabel: "Adversarial Review",
      targetLabel: "working tree diff"
    }
  );

  assert.match(output, /Copilot returned JSON with an unexpected review shape\./);
  assert.match(output, /Missing array `findings`\./);
  assert.match(output, /Raw final message:/);
});

test("renderReviewResult says that a second try was made in each of its outputs, and only then", () => {
  const verdict = { verdict: "approve", summary: "Looks fine.", findings: [], next_steps: [] };
  const meta = { reviewLabel: "Adversarial Review", targetLabel: "working tree diff" };
  const note = /\n\nCopilot's first try ended without an answer, so the review asked it once more in the same session\.\n\n/;

  for (const [parsed, heading] of [
    [verdict, /Verdict: approve/],
    [null, /did not return valid structured JSON/],
    [{ verdict: "approve" }, /unexpected review shape/]
  ]) {
    const result = { parsed, rawOutput: "", parseError: parsed ? null : "no answer" };
    const output = renderReviewResult(result, { ...meta, secondTry: true });
    assert.match(output, heading);
    assert.match(output, note);
    assert.doesNotMatch(renderReviewResult(result, meta), /first try/);
  }
});

const NATIVE_META = { reviewLabel: "Review", targetLabel: "working tree diff", reasoningSummary: ["Looked at the request."] };

test("renderNativeReviewResult says first that a review failed, then why, then shows its text as raw", () => {
  const cases = [
    ["No issues found so far.", "model request failed", "```", "```"],
    ["Fix:\n````js\nrun();\n````\nDone.", "bad answer:\n```\n{}\n```", "````", "`````"]
  ];
  for (const [stdout, stderr, stderrFence, rawFence] of cases) {
    assert.equal(
      renderNativeReviewResult({ status: 1, stdout, stderr }, NATIVE_META),
      [
        "# Copilot Review",
        "",
        "Target: working tree diff",
        "",
        "Copilot review failed.",
        "",
        "stderr:",
        "",
        `${stderrFence}text`,
        stderr,
        stderrFence,
        "",
        "Raw final message:",
        "",
        `${rawFence}text`,
        stdout,
        rawFence,
        "",
        "Reasoning:",
        "- Looked at the request.",
        ""
      ].join("\n")
    );
  }
});

test("renderNativeReviewResult shows no raw block for a failed review without a text", () => {
  assert.equal(
    renderNativeReviewResult({ status: 1, stdout: "", stderr: "model request failed" }, { ...NATIVE_META, reasoningSummary: [] }),
    "# Copilot Review\n\nTarget: working tree diff\n\nCopilot review failed.\n\nstderr:\n\n```text\nmodel request failed\n```\n"
  );
});

test("renderNativeReviewResult shows the text of a review that succeeded as it is, then its warning", () => {
  assert.equal(
    renderNativeReviewResult({ status: 0, stdout: "No issues found.", stderr: "a warning" }, { ...NATIVE_META, reasoningSummary: [] }),
    "# Copilot Review\n\nTarget: working tree diff\n\nNo issues found.\n\nstderr:\n\n```text\na warning\n```\n"
  );
});

test("renderStoredJobResult prefers rendered output for structured review jobs", () => {
  const output = renderStoredJobResult(
    {
      id: "review-123",
      status: "completed",
      title: "Copilot Adversarial Review",
      jobClass: "review",
      threadId: "thr_123"
    },
    {
      threadId: "thr_123",
      rendered: "# Copilot Adversarial Review\n\nTarget: working tree diff\nVerdict: needs-attention\n",
      result: {
        result: {
          verdict: "needs-attention",
          summary: "One issue.",
          findings: [],
          next_steps: []
        },
        rawOutput:
          '{"verdict":"needs-attention","summary":"One issue.","findings":[],"next_steps":[]}'
      }
    }
  );

  assert.match(output, /^# Copilot Adversarial Review/);
  assert.doesNotMatch(output, /^\{/);
  assert.match(output, /Copilot session ID: thr_123/);
  assert.doesNotMatch(output, /Resume in Copilot/);
});

test("renderStoredJobResult shows a resume command for a write task only", () => {
  const job = { id: "task-1", status: "completed", jobClass: "task", threadId: "sess-1" };
  const storedJob = { threadId: "sess-1", result: { rawOutput: "Done." } };

  const writeOutput = renderStoredJobResult({ ...job, write: true }, { ...storedJob, write: true });
  const readOnlyOutput = renderStoredJobResult(job, storedJob);

  assert.equal(writeOutput, "Done.\n\nCopilot session ID: sess-1\nResume in Copilot: copilot --resume=sess-1\n");
  assert.equal(readOnlyOutput, "Done.\n\nCopilot session ID: sess-1\n");
});

test("renderStoredJobResult reads the native review text from the copilot payload", () => {
  const output = renderStoredJobResult(
    { id: "review-1", status: "completed", jobClass: "review" },
    { result: { copilot: { stdout: "No issues found." } } }
  );

  assert.equal(output, "No issues found.\n");
});

test("renderStatusReport keeps each value with a backslash or a pipe in its own status table cell", () => {
  const output = renderStatusReport({
    sessionRuntime: { label: "direct" },
    config: { stopReviewGate: false },
    running: [
      {
        id: "task-1",
        kindLabel: " rescue\r\nrun ",
        status: "running",
        phase: "x\\",
        elapsed: "`C:\\a` `x\\|y`",
        threadId: "c\\\\|d",
        summary: "a\\|b"
      }
    ],
    latestFinished: null,
    recent: [],
    needsReview: false
  });
  const lines = output.split("\n");
  const header = lines.find((line) => line.startsWith("| Job |"));
  const row = lines.find((line) => line.startsWith("| task-1 |"));

  assert.equal(tableCells(header).length, 8);
  assert.deepEqual(tableCells(row).slice(0, 7), [
    "task-1",
    "rescue run",
    "running",
    "x\\",
    "`C:\\a` `x\\\\\\|y`",
    "c\\\\\\\\\\|d",
    "a\\\\\\|b"
  ]);
  assert.equal(tableCells(row).length, 8);
});

test("renderCancelReport says when a failed job keeps its outcome", () => {
  assert.match(renderCancelReport({ id: "task-1", status: "cancelled" }), /\nCancelled task-1\.\n/);
  assert.match(renderCancelReport({ id: "task-2", status: "failed" }), /\nStopped the remaining processes of task-2, which stays failed\.\n/);
});

test("renderCancelReport names each pid that now belongs to another program", () => {
  const note = (pid) => `PID ${pid} now belongs to another program, so it was not stopped.`;
  const report = renderCancelReport({ id: "task-1", status: "cancelled", errorMessage: `Cancelled by user. ${note(12)} ${note(34)}` });
  assert.ok(report.includes(`\n- ${note(12)}\n- ${note(34)}\n`), report);
  assert.doesNotMatch(renderCancelReport({ id: "task-1", status: "cancelled", errorMessage: "Cancelled by user." }), /by user/);
});

test("renderJobStatusReport uses copilot hints and keeps read-only sessions without a command", () => {
  const output = renderJobStatusReport({
    id: "task-2",
    status: "running",
    kindLabel: "rescue",
    jobClass: "task",
    threadId: "sess-2"
  });

  assert.match(output, /^# Copilot Job Status/);
  assert.match(output, /Copilot session ID: sess-2/);
  assert.match(output, /Cancel: \/copilot:cancel task-2/);
  assert.doesNotMatch(output, /Resume in Copilot/);
});
