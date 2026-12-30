import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

import { makeTempDir, run } from "./helpers.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(ROOT, ".claude", "skills", "workflow-common", "tick-criteria.mjs");

function runScript(...args) {
  return run(process.execPath, [SCRIPT, ...args], { timeout: 30_000 });
}

function tick(body, criteria) {
  const dir = makeTempDir("tick-criteria-");
  const bodyFile = path.join(dir, "body.md");
  const criteriaFile = path.join(dir, "criteria.json");
  fs.writeFileSync(bodyFile, body);
  fs.writeFileSync(criteriaFile, typeof criteria === "string" ? criteria : JSON.stringify(criteria));
  return runScript(bodyFile, criteriaFile);
}

const met = (text) => ({ text, met: true });
const notMet = (text) => ({ text, met: false, reason: "No test shows it." });

const BODY = [
  "## Problem",
  "",
  "- [ ] One works.",
  "",
  "## Acceptance criteria",
  "",
  "- [ ] One works.",
  "- [ ] `npm test` and `a  b` pass.",
  "- [ ] A long text",
  "      goes on here.",
  "- [ ] Not done.",
  "- [x] Done before.",
  "",
  "## Notes",
  "",
  "- [ ] One works.",
  ""
].join("\n");
const CRITERIA = [
  met("One works."),
  met("`npm test` and `a  b` pass."),
  met("A long text goes on here."),
  notMet("Not done.")
];
const TICKED = BODY.replace(
  "criteria\n\n- [ ] One works.\n- [ ] `npm test` and `a  b` pass.\n- [ ] A long",
  "criteria\n\n- [x] One works.\n- [x] `npm test` and `a  b` pass.\n- [x] A long"
);

function assertPrints(result, expected) {
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, expected);
}

test("tick-criteria ticks only the met criteria of the section", () => {
  assertPrints(tick(BODY, CRITERIA), TICKED);
});

test("tick-criteria changes nothing on a second run", () => {
  assertPrints(tick(TICKED, CRITERIA), TICKED);
});

test("tick-criteria keeps Windows line ends", () => {
  assertPrints(tick(BODY.replace(/\n/g, "\r\n"), CRITERIA), TICKED.replace(/\n/g, "\r\n"));
});

test("tick-criteria keeps a missing last line end", () => {
  assertPrints(tick("## Acceptance criteria\n- [ ] é", [met("é")]), "## Acceptance criteria\n- [x] é");
});

test("tick-criteria matches a text that has its line break in the list", () => {
  assertPrints(
    tick("## Acceptance criteria\n- [ ] A long text\n", [met("A long\n  text")]),
    "## Acceptance criteria\n- [x] A long text\n"
  );
});

test("tick-criteria leaves boxes and headings in a fenced code block", () => {
  const body = [
    "```md",
    "## Acceptance criteria",
    "- [ ] One",
    "```",
    "## Acceptance criteria",
    "~~~~",
    "## Notes",
    "- [ ] Two",
    "~~~",
    "~~~~",
    "- [ ] One",
    ""
  ].join("\n");
  assertPrints(tick(body, [met("One")]), body.replace("~~~~\n- [ ] One", "~~~~\n- [x] One"));
});

test("tick-criteria leaves a criterion open when the list also calls it not met", () => {
  const body = "## Acceptance criteria\n- [ ] One\n";
  assertPrints(tick(body, [met("One"), notMet("One")]), body);
});

test("tick-criteria exits 3 and names each open criterion that is not in the list", () => {
  const result = tick(BODY, [met("One works."), notMet("Not done.")]);
  assert.equal(result.status, 3, result.stderr);
  assert.equal(result.stdout, "");
  assert.ok(result.stderr.includes("`npm test` and `a b` pass."), result.stderr);
  assert.ok(result.stderr.includes("A long text goes on here."), result.stderr);
  assert.ok(!result.stderr.includes("One works.") && !result.stderr.includes("Not done."), result.stderr);
});

for (const [name, body] of [
  ["is empty", ""],
  ["has only white space", " \r\n"],
  ["has no such heading", "## Problem\n\n- [ ] One\n"]
]) {
  test(`tick-criteria exits 1 when the body ${name}`, () => {
    const result = tick(body, [met("One")]);
    assert.equal(result.status, 1, result.stderr);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^tick-criteria: the body /);
  });
}

for (const [name, criteria] of [
  ["is not JSON", "[{"],
  ["is no list", { text: "One", met: true }],
  ["holds null", [null]],
  ["holds an entry with no text", [{ met: true }]],
  ["holds an empty text", [met(" ")]],
  ["holds a met that is no boolean", [{ text: "One", met: "true" }]],
  ["holds a not met entry with no reason", [{ text: "One", met: false }]],
  ["holds a not met entry with an empty reason", [{ text: "One", met: false, reason: " " }]]
]) {
  test(`tick-criteria exits 2 when the criteria file ${name}`, () => {
    const result = tick("## Acceptance criteria\n- [ ] One\n", criteria);
    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^tick-criteria: /);
  });
}

for (const args of [[], ["a"], ["a", "b", "c"]]) {
  test(`tick-criteria exits 2 with ${args.length} arguments`, () => {
    const result = runScript(...args);
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /^usage: node tick-criteria\.mjs <body file> <criteria file>/);
  });
}

test("tick-criteria exits 2 when a file cannot be read", () => {
  const dir = makeTempDir("tick-criteria-");
  const file = path.join(dir, "list.json");
  fs.writeFileSync(file, "[]");
  for (const args of [
    [path.join(dir, "none"), file],
    [file, path.join(dir, "none")]
  ]) {
    const result = runScript(...args);
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /^tick-criteria: .*ENOENT/);
  }
});
