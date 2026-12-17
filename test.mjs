// Run: node test.mjs. Uses a temporary Chrome profile and fake espanso passwords only.
import { spawn, execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const here = import.meta.dirname, tmp = mkdtempSync(join(tmpdir(), "espanso-password-fields-"));
const fake = 'Fake#1 "q" ção';
for (const d of ["cfg/config", "cfg/match", "home"]) mkdirSync(join(tmp, d), { recursive: true });
writeFileSync(join(tmp, "cfg/config/default.yml"), "");
writeFileSync(join(tmp, "cfg/match/base.yml"), `matches:\n  - trigger: ":pass"\n    replace: '${fake}'\n  - triggers: [";gh", ";git"]\n    replace: "two"\n  - trigger: ":date"\n    replace: "{{d}}"\n    vars:\n      - name: d\n        type: date\n        params: { format: "%Y" }\n`);
execFileSync(join(here, "install.sh"), [join(tmp, "profile")], { env: { ...process.env, HOME: join(tmp, "home") } });
const server = createServer((_, r) => r.setHeader("content-type", "text/html").end(
  `<input id=p type=password><input id=t type=text><script>events=[];p.oninput=()=>events.push(p.value)</script>`));
await new Promise((r) => server.listen(0, "127.0.0.1", r));

const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", "--remote-debugging-pipe", "--enable-unsafe-extension-debugging", "--no-first-run", `--user-data-dir=${join(tmp, "profile")}`],
  { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"], env: { ...process.env, ESPANSO_CONFIG_DIR: join(tmp, "cfg") } });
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
  await cdp("Extensions.loadUnpacked", { path: join(here, "extension") });
  const { targetId } = await cdp("Target.createTarget", { url: `http://127.0.0.1:${server.address().port}/` });
  const { sessionId } = await cdp("Target.attachToTarget", { targetId, flatten: true });
  await sleep(1500);
  const js = async (expression) => (await cdp("Runtime.evaluate", { expression, returnByValue: true }, sessionId)).result.value;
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
  assert.equal(await type("p", ";git"), "two", "supports any prefix and several triggers");
  assert.equal(await type("p", ":date"), ":date", "ignores matches with variables");
  assert.equal(await type("t", ":pass"), ":pass", "leaves visible fields to espanso");
  await js(`p.value=":pass";p.setSelectionRange(5,5);p.dispatchEvent(new InputEvent("input",{bubbles:true}))`);
  await sleep(1500);
  assert.equal(await js("p.value"), ":pass", "page scripts cannot request a password");
  console.log("ok: 8 checks");
} finally {
  clearTimeout(timer);
  const gone = new Promise((r) => chrome.once("exit", r)); chrome.kill(); await gone;
  server.close(); rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
