import { load, FAILSAFE_SCHEMA } from "./vendor/js-yaml.mjs";

// Only plain single-line text can go into a password field as is. Espanso itself must render the rest.
const isStatic = (m) =>
  typeof m.replace === "string" && m.replace !== "" && !/\{\{|[\r\n]/.test(m.replace) &&
  ![m.word, m.left_word, m.right_word].includes("true");

// FAILSAFE_SCHEMA keeps every scalar as text, so 0123 stays 0123.
export function parse(yaml) {
  const replacements = new Map();
  for (const m of load(yaml, { schema: FAILSAFE_SCHEMA })?.matches || []) {
    if (!isStatic(m)) continue;
    for (const trigger of m.triggers ?? [m.trigger]) {
      if (trigger && !replacements.has(trigger)) replacements.set(trigger, m.replace);
    }
  }
  return replacements;
}
