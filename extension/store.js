// Replacements are encrypted at rest. The key is non-extractable and never leaves this browser profile.
const request = (r) => new Promise((resolve, reject) => {
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});

async function objects(mode) {
  const open = indexedDB.open("espanso", 1);
  open.onupgradeneeded = () => open.result.createObjectStore("data");
  return (await request(open)).transaction("data", mode).objectStore("data");
}

export async function save(replacements) {
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify([...replacements]));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain);
  await request((await objects("readwrite")).put({ key, iv, data }, "matches"));
}

export async function load() {
  const saved = await request((await objects("readonly")).get("matches"));
  if (!saved) return new Map();
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: saved.iv }, saved.key, saved.data);
  return new Map(JSON.parse(new TextDecoder().decode(plain)));
}

export const clear = async () => request((await objects("readwrite")).clear());
