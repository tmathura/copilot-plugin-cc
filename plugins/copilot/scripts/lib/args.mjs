// Changed from upstream codex-plugin-cc (Apache-2.0): a long option is split at the first "=" only, so
// its value keeps any later "=". The splitter keeps a backslash before a letter, a digit, "_", "." or "-".
// splitLeadingOptions is new: it splits only the options at the start of a text.
export function parseArgs(argv, config = {}) {
  const valueOptions = new Set(config.valueOptions ?? []);
  const booleanOptions = new Set(config.booleanOptions ?? []);
  const aliasMap = config.aliasMap ?? {};
  const options = {};
  const positionals = [];
  let passthrough = false;

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    if (passthrough) {
      positionals.push(token);
      continue;
    }

    if (token === "--") {
      passthrough = true;
      continue;
    }

    if (!token.startsWith("-") || token === "-") {
      positionals.push(token);
      continue;
    }

    if (token.startsWith("--")) {
      const separator = token.indexOf("=");
      const rawKey = separator === -1 ? token.slice(2) : token.slice(2, separator);
      const inlineValue = separator === -1 ? undefined : token.slice(separator + 1);
      const key = aliasMap[rawKey] ?? rawKey;

      if (booleanOptions.has(key)) {
        options[key] = inlineValue === undefined ? true : inlineValue !== "false";
        continue;
      }

      if (valueOptions.has(key)) {
        const nextValue = inlineValue ?? argv[index + 1];
        if (nextValue === undefined) {
          throw new Error(`Missing value for --${rawKey}`);
        }
        options[key] = nextValue;
        if (inlineValue === undefined) {
          index += 1;
        }
        continue;
      }

      positionals.push(token);
      continue;
    }

    const shortKey = token.slice(1);
    const key = aliasMap[shortKey] ?? shortKey;

    if (booleanOptions.has(key)) {
      options[key] = true;
      continue;
    }

    if (valueOptions.has(key)) {
      const nextValue = argv[index + 1];
      if (nextValue === undefined) {
        throw new Error(`Missing value for -${shortKey}`);
      }
      options[key] = nextValue;
      index += 1;
      continue;
    }

    positionals.push(token);
  }

  return { options, positionals };
}

// Reads from start to the next white space outside quotes, and returns the word and where it ends.
function readWord(raw, start) {
  let word = "";
  let quote = null;
  let index = start;

  for (; index < raw.length; index += 1) {
    const character = raw[index];

    // Before a letter, a digit, "_", "." or "-", or at the end, a backslash is most often part of a Windows
    // path. Before any other character it is an escape. Two code units hold any one character.
    if (character === "\\" && !/^(?:$|[\p{L}\p{N}_.-])/u.test(raw.slice(index + 1, index + 3))) {
      index += 1;
      word += raw[index];
      continue;
    }

    if (quote) {
      if (character === quote) {
        quote = null;
      } else {
        word += character;
      }
      continue;
    }

    if (character === "'" || character === "\"") {
      quote = character;
      continue;
    }

    if (/\s/.test(character)) {
      break;
    }

    word += character;
  }

  return { word, end: index };
}

export function splitRawArgumentString(raw) {
  const tokens = [];

  for (let index = 0; index < raw.length; index += 1) {
    const { word, end } = readWord(raw, index);
    if (word) {
      tokens.push(word);
    }
    index = end;
  }

  return tokens;
}

// Returns the words of the options at the start, then "--" and the rest of the text as one unchanged entry.
export function splitLeadingOptions(raw, config = {}) {
  const words = [];
  let rest = raw.trimStart();

  while (rest) {
    const { word, end } = readWord(rest, 0);
    const afterWord = rest.slice(end).trimStart();
    if (word === "--") {
      rest = afterWord;
      break;
    }

    // parseArgs decides what an option is: it leaves both entries when the word is none, and takes the
    // second one when the option needs a value.
    const { positionals } = parseArgs([word, "value"], config);
    if (positionals.length === 2) {
      break;
    }
    words.push(word);
    rest = afterWord;

    if (positionals.length === 0) {
      const value = readWord(rest, 0);
      if (!value.word) {
        // With no "--" after it, parseArgs reports the missing value.
        return words;
      }
      words.push(value.word);
      rest = rest.slice(value.end).trimStart();
    }
  }

  return rest ? [...words, "--", rest] : words;
}
