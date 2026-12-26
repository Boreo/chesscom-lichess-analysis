// The GM_* functions that the userscript uses, built on extension APIs.
// Storage is asynchronous here, so GM_getValue and GM_setValue return promises.

const gmCommands = new Map();

async function GM_getValue(key, fallback) {
  const stored = await chrome.storage.local.get(key);
  return key in stored ? stored[key] : fallback;
}

function GM_setValue(key, value) {
  return chrome.storage.local.set({ [key]: value });
}

function GM_addStyle(css) {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  return style;
}

function GM_registerMenuCommand(label, run) {
  gmCommands.set(label, run);
}

function GM_openInTab(url, { active = true } = {}) {
  chrome.runtime.sendMessage({ type: "open", url, active });
}

// The background script always posts to the lichess import endpoint.
function GM_xmlhttpRequest({ data, timeout, onload, onerror, ontimeout }) {
  chrome.runtime.sendMessage({ type: "import", data, timeout }).then(
    (reply) => {
      if (reply?.status) onload(reply);
      else if (reply?.timedOut) ontimeout();
      else onerror();
    },
    () => onerror(),
  );
}

chrome.runtime.onMessage.addListener((message, _sender, reply) => {
  if (message.type === "commands") reply([...gmCommands.keys()]);
  if (message.type === "run") gmCommands.get(message.label)?.();
});
