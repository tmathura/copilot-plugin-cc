// Changed from upstream codex-plugin-cc (Apache-2.0): adds createPromptTag, the tag around text that
// can come from the repo.
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// The reviewed text must not be able to close its own part of the prompt, so the tag is new for each prompt.
export function createPromptTag(name) {
  return `${name}_${randomUUID()}`;
}

export function loadPromptTemplate(rootDir, name) {
  const promptPath = path.join(rootDir, "prompts", `${name}.md`);
  return fs.readFileSync(promptPath, "utf8");
}

export function interpolateTemplate(template, variables) {
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    return Object.prototype.hasOwnProperty.call(variables, key) ? variables[key] : "";
  });
}
