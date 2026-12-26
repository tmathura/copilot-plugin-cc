// Print the findings that a ticket's review round commits settled: do not raise them again.
// Usage: node collect-rejected.mjs <issue number>
// A body whose first line starts with `Code review round <k> (` is in the form of REVIEW-LOOP.md "The
// record of a round": its entries are the `rejected:` and `repeat:` lines, and the
// `not applied: <name>: <finding>: the owner's choice` lines, one line each. Any other body is in the old
// form: its entries are the `rejected: <reviewer>: <finding>: <reason>` lines, each up to the next blank line.
// Exit 0: the entries (nothing when there are none). Exit 2: bad
// arguments (prints the usage line) or git failed (prints "git failed"). Exit 3, not a failure: the
// same list, with each entry that was in another form set into the right one; stderr names the
// commit and the line of each.
// In the old form, from an entry in another form to the next blank line, an entry also ends at any list
// item or record line, and a blank line is printed there. This cuts a nested list too: a shorter reason is
// safer than an open finding printed as rejected.
//
// Reads the same commits as REVIEW-LOOP.md "Code review round": the first-parent commits in
// origin/main..HEAD whose message matches `^\[#<n>\] Address review round [0-9]`.
import { execFileSync } from "node:child_process";

import { entriesIn, newForm, oldForm, toLines } from "./review-records.mjs";

const args = process.argv.slice(2);
if (args.length !== 1 || !/^[1-9]\d*$/.test(args[0])) {
  console.error("usage: node collect-rejected.mjs <issue number>");
  process.exit(2);
}
const issue = args[0];

let output;
try {
  output = execFileSync(
    "git",
    [
      // A signature check would print its text before a record and break the record split.
      "-c",
      "log.showSignature=false",
      "log",
      "--first-parent",
      `--grep=^\\[#${issue}\\] Address review round [0-9]`,
      "--format=%h%x00%s%x00%b%x1e",
      "origin/main..HEAD"
    ],
    { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] }
  );
} catch (error) {
  console.error(`git failed: ${error.stderr?.trim() || error.message}`);
  process.exit(2);
}

const commits = output
  .split("\x1e")
  .filter((record) => record.trim() !== "")
  .map((record) => {
    const [sha, subject, ...body] = record.replace(/^\n/, "").split("\x00");
    const lines = toLines(body.join("\x00"));
    return { sha, subject, lines, form: /^Code review round \d+ \(/.test(lines[0]) ? newForm : oldForm };
  });

const problems = commits.flatMap(({ sha, subject, lines, form }) =>
  lines
    .filter((line) => form.wrong.test(line))
    .map((line) => ({ text: `${sha} "${subject}": ${JSON.stringify(line)}`, hint: form.hint }))
);
if (problems.length > 0) {
  console.error("collect-rejected: these lines hold an entry in another form:");
  for (const problem of problems) {
    console.error(`  ${problem.text}`);
  }
  for (const hint of new Set(problems.map((problem) => problem.hint))) {
    console.error(hint);
  }
  process.exitCode = 3;
}

// `git log --format=%b` ends each body with a blank line, which ends its last entry.
const printed = commits.flatMap(({ lines, form }) => entriesIn(lines, form)).flat();
if (printed.length > 0) {
  process.stdout.write(`${printed.join("\n")}\n`);
}
