// Run: node test.mjs. Uses a temporary Chrome profile and fake passwords only.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const here = import.meta.dirname, tmp = mkdtempSync(join(tmpdir(), "espanso-password-fields-"));
const fake = 'Fake#1 "q" ção';
const yml = join(tmp, "base.yml"), bad = join(tmp, "bad.yml");
writeFileSync(bad, "matches: [");
writeFileSync(yml, `matches:
  - trigger: ":pass"
    replace: '${fake}'
  - triggers: [";gh", ";git"]
    replace: 0123
  - trigger: ":date"
    replace: "{{d}}"
  - trigger: "teh"
    replace: "the"
    word: true
`);
const server = createServer((_, r) => r.setHeader("content-type", "text/html").end(
  `<input id=p type=password><input id=t type=text><script>events=[];p.oninput=()=>events.push(p.value)</script>`));
await new Promise((r) => server.listen(0, "127.0.0.1", r));

const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", "--remote-debugging-pipe", "--enable-unsafe-extension-debugging", "--no-first-run", `--user-data-dir=${join(tmp, "profile")}`],
  { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
let id = 0, buf = ""; const wait = new Map();
chrome.stdio[4].on("data", (d) => {
  const parts = (buf += d).split("\0"); buf = parts.pop();
  for (const p of parts) { const m = JSON.parse(p); wait.get(m.id)?.(m); wait.delete(m.id); }
});
const cdp = (method, params = {}, sessionId) => new Promise((ok, no) => {
  wait.set(++id, (m) => m.error ? no(new Error(`${method}: ${m.error.message}`)) : ok(m.result));
  chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + "\0");
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const timer = setTimeout(() => { console.error("timeout"); chrome.kill(); process.exit(1); }, 40000);
try {
  const { id: extension } = await cdp("Extensions.loadUnpacked", { path: join(here, "extension") });
  const attach = async (url) => {
    const { targetId } = await cdp("Target.createTarget", { url });
    const { sessionId } = await cdp("Target.attachToTarget", { targetId, flatten: true });
    await sleep(1500);
    return sessionId;
  };
  const evaluate = async (session, expression) =>
    (await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, session)).result.value;
  const options = await attach(`chrome-extension://${extension}/options.html`);
  const choose = async (file) => {
    const { root } = await cdp("DOM.getDocument", {}, options);
    const { nodeId } = await cdp("DOM.querySelector", { nodeId: root.nodeId, selector: "#files" }, options);
    await cdp("DOM.setFileInputFiles", { nodeId, files: [file] }, options);
    await sleep(700);
    return evaluate(options, "document.getElementById('status').textContent");
  };
  assert.equal(await choose(yml), "3 triggers imported.", "imports static matches only");
  assert.match(await choose(bad), /^Could not import bad\.yml/, "reports a broken file");
  assert.equal(await evaluate(options, "document.querySelectorAll('li').length"), 3, "a broken file keeps the previous import");
  assert.equal(await evaluate(options, `import("./store.js").then(() => new Promise((ok) => {
    const open = indexedDB.open("espanso", 1);
    open.onsuccess = () => open.result.transaction("data").objectStore("data").get("matches").onsuccess = (e) =>
      ok(e.target.result.key.extractable || new TextDecoder().decode(e.target.result.data).includes("Fake"));
  }))`), false, "stored data is encrypted");
  const sessionId = await attach(`http://127.0.0.1:${server.address().port}/`);
  const js = (expression) => evaluate(sessionId, expression);
  const type = async (el, text) => {
    await js(`${el}.value="";${el}.focus()`);
    for (const c of text) await cdp("Input.dispatchKeyEvent", { type: "char", text: c }, sessionId);
    await sleep(1500);
    return js(`${el}.value`);
  };
  assert.equal(await type("p", ":pass"), fake, "expands in a password field");
  assert.equal(await js("p.type"), "password", "field stays hidden");
  assert.equal(await js("events.at(-1)"), fake, "page is notified");
  assert.equal(await type("p", "ab:passcd"), `ab${fake}cd`, "keeps surrounding text");
  assert.equal(await type("p", ";git"), "0123", "supports any prefix and several triggers");
  assert.equal(await type("p", ":date"), ":date", "ignores matches with variables");
  assert.equal(await type("t", ":pass"), ":pass", "leaves visible fields to espanso");
  await js(`p.value=":pass";p.setSelectionRange(5,5);p.dispatchEvent(new InputEvent("input",{bubbles:true}))`);
  await sleep(1500);
  assert.equal(await js("p.value"), ":pass", "page scripts cannot request a password");
  await evaluate(options, "document.getElementById('delete').click()");
  await sleep(500);
  assert.equal(await type("p", ":pass"), ":pass", "delete removes the triggers");
  console.log("ok");
} finally {
  clearTimeout(timer);
  const gone = new Promise((r) => chrome.once("exit", r)); chrome.kill(); await gone;
  server.close(); rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
