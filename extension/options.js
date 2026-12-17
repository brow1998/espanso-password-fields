import { clear, load, save } from "./store.js";
import { parse } from "./parse.js";

const $ = (id) => document.getElementById(id);

async function show(message) {
  const names = [...(await load()).keys()];
  $("status").textContent = message ?? (names.length ? `${names.length} triggers imported.` : "No triggers imported yet.");
  $("triggers").replaceChildren(...names.map((name) => {
    const item = document.createElement("li");
    item.textContent = name;
    return item;
  }));
  $("delete").hidden = !names.length;
}

$("files").addEventListener("change", async ({ target }) => {
  const replacements = new Map();
  let current;
  try {
    for (const file of target.files) {
      current = file.name;
      for (const [trigger, text] of parse(await file.text())) {
        if (!replacements.has(trigger)) replacements.set(trigger, text);
      }
    }
    if (!replacements.size) return await show("No usable triggers in these files. Nothing was changed.");
    await save(replacements);
    await show();
  } catch (error) {
    // error.message from the YAML parser can quote file content, so do not show it.
    await show(`Could not import ${current}. Nothing was changed.`);
  } finally {
    target.value = "";
  }
});

$("delete").addEventListener("click", async () => {
  await clear();
  await show();
});

show();
