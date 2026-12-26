const importGame = async ({ data, timeout }) => {
  try {
    const res = await fetch("https://lichess.org/api/import", {
      method: "POST",
      credentials: "omit",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: data,
      signal: AbortSignal.timeout(timeout),
    });
    return { status: res.status, responseText: await res.text() };
  } catch (e) {
    return { timedOut: e.name === "TimeoutError" };
  }
};

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.type === "import") {
    importGame(message).then(reply);
    return true; // keeps the reply channel open for the fetch
  }
  if (message.type === "open") {
    chrome.tabs.create({
      url: message.url,
      active: message.active,
      index: sender.tab.index + 1,
      openerTabId: sender.tab.id,
    });
  }
});
