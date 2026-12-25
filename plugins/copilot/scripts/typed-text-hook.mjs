#!/usr/bin/env node
// Refuses typed text that would end a command's heredoc or shell block early, because the rest of the
// text would then be shell commands, or would be lost.

import process from "node:process";

import { readStdinSync } from "./lib/fs.mjs";

const END_WORDS = new Map([
  ["copilot:setup", "COPILOT_ARGUMENTS"],
  ["copilot:review", "COPILOT_ARGUMENTS"],
  ["copilot:adversarial-review", "COPILOT_ARGUMENTS"],
  ["copilot:status", "COPILOT_ARGUMENTS"],
  ["copilot:result", "COPILOT_ARGUMENTS"],
  ["copilot:cancel", "COPILOT_ARGUMENTS"],
  ["copilot:rescue", "COPILOT_REQUEST"]
]);
// Claude Code runs the shell block of these commands itself, and any three backticks end that block.
const SHELL_BLOCK_COMMANDS = new Set(["copilot:status", "copilot:result", "copilot:cancel"]);

function findRefusal({ command_name: command, command_args: text }) {
  const endWord = END_WORDS.get(command);
  if (!endWord) {
    throw new Error(`unknown command ${JSON.stringify(command)}`);
  }
  if (typeof text !== "string") {
    throw new Error("the hook input has no command_args text");
  }
  if (text.split(/[\r\n]/).some((line) => line.trim() === endWord)) {
    return `The text after /${command} has a line that is only ${endWord}. The plugin uses this word to mark the end of the text. Change that line and try again.`;
  }
  if (SHELL_BLOCK_COMMANDS.has(command) && text.includes("```")) {
    return `The text after /${command} holds three backticks in a row, which would end the command early. Remove them and try again.`;
  }
  return null;
}

let refusal;
try {
  refusal = findRefusal(JSON.parse(readStdinSync()));
} catch (error) {
  refusal = `The Copilot plugin could not check the typed text, so the command did not run: ${error instanceof Error ? error.message : String(error)}`;
}
if (refusal) {
  process.stderr.write(`${refusal}\n`);
  // Claude Code goes on after every exit code but 2.
  process.exitCode = 2;
}
