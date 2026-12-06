const key = document.querySelector("#key");
const statusLine = document.querySelector("#status");
chrome.storage.local.get(["apiKey","status","pauseUntil"]).then(state => {
  key.value = state.apiKey || "";
  statusLine.textContent = state.pauseUntil > Date.now() ? state.status : state.apiKey ? "Key saved on this device." : "Ready to use without a key.";
});
document.querySelector("form").onsubmit = async event => {
  event.preventDefault();

  await chrome.storage.local.set({apiKey:key.value.trim(), pauseUntil:0, status:"", settingsVersion:Date.now()});
  statusLine.textContent = key.value.trim() ? "Key saved. Visible thumbnails will update." : "Optional key removed. IMDb ratings remain enabled.";
};

document.querySelector("#test").onsubmit = async event => {
  event.preventDefault();
  const result = document.querySelector("#result");
  result.textContent = "Checking IMDb ratings...";
  try {
    const response = await chrome.runtime.sendMessage({kind:"testRating", id:document.querySelector("#imdbId").value.trim()});
    result.textContent = response.reason;
  } catch { result.textContent = "Could not reach extension worker"; }
};
