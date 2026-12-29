// Read the records of review rounds: REVIEW-LOOP.md "The record of a round", and the form before it.
// Shared by collect-rejected.mjs and review-stats.mjs.

// Round commits are never amended, so an entry behind a list marker or an indent is set right here.
const makeForm = (entry, hint) => ({
  entry: new RegExp(`^(?:${entry})`),
  wrong: new RegExp(`^(?:\\s+|\\s*(?:[-*+]|\\d+[.)])\\s*)(${entry})`, "i"),
  hint
});
export const oldForm = makeForm(
  "rejected:",
  "Write each entry as `rejected: <reviewer>: <finding>: <reason>` at the start of a line."
);
// The two fields before `the owner's choice` hold no `: `: an open line can end with the same words.
export const newForm = makeForm(
  "rejected:|repeat:|not applied:(?=(?: (?:(?!: ).)+:){2} the owner's choice\\s*$)",
  'Write each entry at the start of a line, in the form of REVIEW-LOOP.md "The record of a round".'
);
// An older round can also have the two other kinds. As in the old form, an entry can have more than one line.
export const oldRound = makeForm("rejected:|repeat:|not applied:", oldForm.hint);
const everyLine = makeForm("fixed:|rejected:|repeat:|not applied:", newForm.hint);

export const toLines = (text) => text.replace(/\r\n/g, "\n").split("\n");

// In the old form a list often has no blank lines, so after a wrong-form entry a list item or a record line
// ends the entry too, at any indent. A nested list is cut on purpose: it can not be told from an open finding.
const recordLine = /^\s*(?:(?:[-*+]|\d+[.)])\s*)?(?:fixed|not applied|head moved|reviewed head|loop ended):/i;
const listItem = /^\s*(?:[-*+]|\d+[.)])\s/;

// The entries of a body, each a list of lines that goes up to the next entry or blank line.
export function entriesIn(lines, form) {
  const entries = [];
  let inEntry = false;
  let setRight = false;
  // An entry of the new form is one line, so a blank line after each line ends it there.
  for (const raw of [oldForm, oldRound].includes(form) ? [...lines, ""] : lines.flatMap((line) => [line, ""])) {
    setRight = raw !== "" && (setRight || form.wrong.test(raw));
    let entryLine = raw.replace(form.wrong, (match, entry) => entry.toLowerCase());
    if (form.wrong.test(raw)) {
      // Only the prefix and the closing words are set in lower case, never the finding.
      entryLine = entryLine.replace(/^(not applied:.*)the owner's choice(?=\s*$)/i, "$1the owner's choice");
    }
    const isEntry = form.entry.test(entryLine);
    const endsEntry = setRight && !isEntry && (listItem.test(entryLine) || recordLine.test(entryLine));
    const line = endsEntry ? "" : entryLine;
    if (isEntry) {
      inEntry = true;
      entries.push([]);
    }
    if (inEntry) {
      entries.at(-1).push(line);
    }
    if (line === "") {
      inEntry = false;
    }
  }
  return entries;
}

// The record names of "Reviewers" in REFERENCE.md and "The record of a round" in REVIEW-LOOP.md.
export const ONLINE = ["Copilot (GitHub)", "CodeRabbit"];
export const REVIEWERS = ["Codex", "Copilot CLI", "code-review", "docs check", "speckit-analyze", ...ONLINE];
// A name in a path, a command or a file name is no reviewer.
export const NAME =
  "(?<![\\w/.-])`?/?(?:Copilot(?: CLI| \\(GitHub\\)| on GitHub)?|Codex|CodeRabbit|code-review|docs check|speckit-analyze)`?(?![\\w/-]|\\.\\w|'s)";

// The record name of the reviewer that `text` starts with. An old `Copilot` goes by its loop.
export function nameOf(text, online) {
  const name = new RegExp(`^\\s*${NAME}`, "i").exec(text)?.[0];
  if (name === undefined) {
    return undefined;
  }
  if (!/copilot/i.test(name)) {
    return REVIEWERS.find((reviewer) => reviewer.toLowerCase() === name.replace(/[`/]/g, "").trim().toLowerCase());
  }
  const isLocal = / CLI/i.test(name) || /^\s*\(local/i.test(text.slice(name.length));
  return !isLocal && (online || /github/i.test(name)) ? "Copilot (GitHub)" : "Copilot CLI";
}

// `Codex, Copilot: <finding>` is one finding of each. No known name gives `unknown`.
export function namesOf(text, online) {
  const names = text
    .split(/:(?:\s|$)/, 1)[0]
    .split(/\s*,\s*(?:and\s+)?|\s+and\s+/)
    .map((part) => nameOf(part, online))
    .filter((name) => name !== undefined);
  return names.length > 0 ? [...new Set(names)] : ["unknown"];
}

// What became of a finding that was not fixed. With no class, it is not known why it was rejected.
export function outcomeOf(text) {
  const reason = /: (wrong|out of scope|by design|rare case|wording only|other|the owner's choice)(?=:|\s*$)/.exec(text)?.[1];
  if (reason === undefined) {
    return "unknown";
  }
  return reason === "wrong" ? "wrong" : reason === "the owner's choice" ? "notApplied" : "other";
}

// The findings of the entry lines of a body: `{ name, outcome }`, one for each reviewer.
export function findingsIn(lines, form, online) {
  return entriesIn(lines, form)
    .map((entry) => entry.join(" ").trim())
    .filter((entry) => !entry.includes("(part of the finding above)"))
    .flatMap((entry) => {
      const [, kind, rest] = /^([a-z ]+):\s*([^]*)$/.exec(entry);
      const outcome = kind === "fixed" ? "fixed" : kind === "not applied" ? "notApplied" : outcomeOf(rest);
      return namesOf(rest, online).map((name) => ({ name, outcome }));
    });
}

// A record in the present form, or null for any other text. `items` are the texts of its verdict list.
export function parseRecord(text) {
  const lines = toLines(text);
  const [, loop, list] = /^(Code|PR) review round \d+ \([^()]*\): (.*)$/.exec(lines[0]) ?? [];
  if (loop === undefined) {
    return null;
  }
  const online = loop === "PR";
  return { online, items: list.split("; "), findings: findingsIn(lines, everyLine, online) };
}

// The records in the text of a review-rounds.md file: each stands in a `text` fence below its heading.
export function recordsInFile(text) {
  return [...toLines(text).join("\n").matchAll(/^### .*\n\n(`{3,})text\n([^]*?)\n\1$/gm)].map((match) => match[2]);
}
