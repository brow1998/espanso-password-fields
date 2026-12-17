const HOST = "io.github.brow1998.espanso_password_fields";

chrome.runtime.onMessage.addListener((request, _sender, reply) => {
  chrome.runtime.sendNativeMessage(HOST, request, (response) => {
    if (chrome.runtime.lastError) console.error(chrome.runtime.lastError.message);
    reply(response ?? null);
  });
  return true;
});
