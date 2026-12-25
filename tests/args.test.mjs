import test from "node:test";
import assert from "node:assert/strict";

import { parseArgs, splitLeadingOptions, splitRawArgumentString } from "../plugins/copilot/scripts/lib/args.mjs";

const config = { valueOptions: ["option"], booleanOptions: ["flag"], aliasMap: { x: "option" } };

test("a long option value keeps every equals sign after the first", () => {
  assert.deepEqual(parseArgs(["--option=a=b"], config).options, { option: "a=b" });
  assert.deepEqual(parseArgs(["--option=refs/x=y=="], config).options, { option: "refs/x=y==" });
});

test("a long option written with an empty inline value gives an empty string", () => {
  assert.deepEqual(parseArgs(["--option="], config).options, { option: "" });
});

test("flags, separate values, short aliases and -- keep their behaviour", () => {
  assert.deepEqual(parseArgs(["--flag"], config).options, { flag: true });
  assert.deepEqual(parseArgs(["--flag=false"], config).options, { flag: false });
  assert.deepEqual(parseArgs(["--flag=true"], config).options, { flag: true });
  assert.deepEqual(parseArgs(["--option", "a=b"], config).options, { option: "a=b" });
  assert.deepEqual(parseArgs(["-x", "value"], config).options, { option: "value" });
  assert.deepEqual(parseArgs(["--", "--option=a", "-x"], config), { options: {}, positionals: ["--option=a", "-x"] });
  assert.deepEqual(parseArgs(["--other=a=b", "word"], config), { options: {}, positionals: ["--other=a=b", "word"] });
  assert.throws(() => parseArgs(["--option"], config), /Missing value for --option/);
});

test('the splitter keeps a backslash before a letter, a digit, "_", "." or "-", and at the end', () => {
  for (const [raw, words] of [
    [String.raw`--cwd ".\worktrees\qa" x`, ["--cwd", String.raw`.\worktrees\qa`, "x"]],
    [String.raw`--cwd C:\repo\x --json`, ["--cwd", String.raw`C:\repo\x`, "--json"]],
    [String.raw`--cwd "C:\\dir\\" --json`, ["--cwd", "C:\\dir\\", "--json"]],
    [String.raw`--cwd some\ dir \"a\' b`, ["--cwd", "some dir", "\"a'", "b"]],
    [String.raw`last \ `, ["last", " "]],
    [String.raw`--cwd /tmp/my\ dir\ \(1\) x`, ["--cwd", "/tmp/my dir (1)", "x"]],
    [String.raw`C:\_x\.y\-z\1`, [String.raw`C:\_x\.y\-z\1`]],
    ["C:\\\u00e9t\u00e9 C:\\\u{20000}", ["C:\\\u00e9t\u00e9", "C:\\\u{20000}"]],
    ["\\\u{1f600} a", ["\u{1f600}", "a"]],
    ["last \\", ["last", "\\"]]
  ]) {
    assert.deepEqual(splitRawArgumentString(raw), words, raw);
  }
});

test("only the known options at the start are split from the free text", () => {
  const free = {
    valueOptions: ["model", "cwd"],
    booleanOptions: ["json"],
    aliasMap: { m: "model", C: "cwd" }
  };
  const text = "it's  \"a b\" in C:\\repo\\x\n\n- --json -- \\\\ last ";
  for (const [raw, words] of [
    ["", []],
    [" \n", []],
    ["--json --model a", ["--json", "--model", "a"]],
    [text, ["--", text]],
    [` --json  --model a \n${text}`, ["--json", "--model", "a", "--", text]],
    [`--json\n${text}`, ["--json", "--", text]],
    [`--cwd "a b" ${text}`, ["--cwd", "a b", "--", text]],
    [`--cwd="a b" --json=false ${text}`, ["--cwd=a b", "--json=false", "--", text]],
    [`-m a -C .\\b ${text}`, ["-m", "a", "-C", ".\\b", "--", text]],
    [`--json -- --json ${text}`, ["--json", "--", `--json ${text}`]],
    ["--json --", ["--json"]],
    [`--other --json ${text}`, ["--", `--other --json ${text}`]],
    ['"--json" a', ["--json", "--", "a"]],
    ['"--cwd=a b" text', ["--cwd=a b", "--", "text"]],
    ['"look" at --json', ["--", '"look" at --json']],
    ["- a", ["--", "- a"]],
    ["--json --model", ["--json", "--model"]],
    ['--model "" a', ["--model"]]
  ]) {
    assert.deepEqual(splitLeadingOptions(raw, free), words, raw);
  }
  assert.deepEqual(parseArgs(splitLeadingOptions(`-m a ${text}`, free), free), {
    options: { model: "a" },
    positionals: [text]
  });
  assert.throws(() => parseArgs(splitLeadingOptions('--model "" a', free), free), /Missing value for --model/);
});
