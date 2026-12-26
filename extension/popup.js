(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  // Rejects on a page where the content script does not run.
  const labels = await chrome.tabs.sendMessage(tab.id, { type: "commands" })
    .catch(() => []);
  for (const label of labels) {
    const button = document.createElement("button");
    button.textContent = label;
    button.addEventListener("click", async () => {
      await chrome.tabs.sendMessage(tab.id, { type: "run", label })
        .catch(() => {});
      window.close();
    });
    document.body.append(button);
  }
  document.getElementById("hint").hidden = labels.length > 0;
})();
