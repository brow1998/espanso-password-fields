// macOS Secure Input hides password-field keystrokes from Espanso, so expand them in the page.
let triggers = null;
let pending = false;

const loadTriggers = () =>
  chrome.runtime.sendMessage({ list: true }).then((r) => r?.triggers ?? [], () => []);

const passwordField = (event) => {
  const el = event.composedPath()[0];
  return el instanceof HTMLInputElement && el.type === "password" ? el : null;
};

// Reload the names on focus, so edits to the Espanso config apply without a page refresh.
addEventListener("focusin", (event) => {
  if (passwordField(event)) triggers = loadTriggers();
}, true);

addEventListener("input", async (event) => {
  const el = passwordField(event);
  // isTrusted: a page script must not be able to request a password.
  if (!event.isTrusted || !el) return;

  const names = await (triggers ??= loadTriggers());
  if (pending) return;
  const end = el.selectionEnd;
  const trigger = names.find((name) => el.value.slice(0, end).endsWith(name));
  if (!trigger) return;
  const start = end - trigger.length;

  pending = true;
  try {
    const text = (await chrome.runtime.sendMessage({ trigger }))?.replace;
    if (text == null || el.type !== "password" || el.value.slice(start, end) !== trigger) return;
    const typedAfter = Math.max(0, el.selectionEnd - end);
    el.setRangeText(text, start, end, "end");
    const caret = start + text.length + typedAfter;
    el.setSelectionRange(caret, caret);
    el.dispatchEvent(new InputEvent("input", { bubbles: true, composed: true, inputType: "insertText" }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  } finally {
    pending = false;
  }
}, true);

// Do not submit the raw trigger if Enter arrives before the replacement.
addEventListener("keydown", (event) => {
  if (pending && event.key === "Enter") {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}, true);
