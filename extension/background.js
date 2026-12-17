import { load } from "./store.js";

chrome.runtime.onMessage.addListener((request, _sender, reply) => {
  load().then(
    (replacements) => reply(request.list
      ? { triggers: [...replacements.keys()] }
      : { replace: replacements.get(request.trigger) ?? null }),
    (error) => { console.error(error); reply(null); },
  );
  return true;
});

chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") chrome.runtime.openOptionsPage();
});
