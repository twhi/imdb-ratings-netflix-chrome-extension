const log = (...parts) => console.info("[Netflix IMDb]", ...parts);
log("Content script loaded");
let lastCount = -1;
const selector = 'a[data-uia="standard-card"], a[href*="/watch/"], a[href*="/title/"], a[href*="jbv="]';
const watched = new Set();
const visible = new Set();
const requests = new WeakMap();
const observer = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (isIntersecting) { visible.add(target); render(target); }
    else visible.delete(target);
  }
});

function render(card) {
  const art = card.querySelector('[data-uia="card-image-focus-host"], .boxart-container, .boxart-size-16x9, .boxart-size-7x10') || card;
  const image = art.querySelector("img");
  const fallback = card.querySelector(".fallback-text")?.textContent;
  const label = card.getAttribute("aria-label")?.trim();
  const standard = card.matches('a[data-uia="standard-card"]');
  const title = (standard && label) || fallback?.trim() || image?.alt.trim() || label || "";
  const year = card.dataset.year || "";
  const type = card.dataset.type || "";
  const identity = JSON.stringify([card.href, title, year, type, Boolean(image || fallback)]);
  const old = requests.get(card);
  if (old?.identity === identity && old.art === art && (!old.badge || art.contains(old.badge))) return;
  card.querySelector(".nfr-score")?.remove();
  const request = {identity, art};
  requests.set(card, request);
  if (!standard && !image && !fallback && art === card) return;
  if (!title) {
    log("Could not read thumbnail title", card.getAttribute("href"));
    return;
  }
  log("Looking up", title, card.getAttribute("href"));
  const url = new URL(card.href);
  const netflixId = url.searchParams.get("jbv") || url.pathname.match(/\/(?:watch|title)\/(\d+)/)?.[1];
  chrome.runtime.sendMessage({kind:"rating", title, year, type, netflixId}).then(result => {
    log(title, result?.reason || "No worker response", result?.score ?? "");
    if (requests.get(card) !== request || !card.isConnected || !card.contains(art)) return;
    if (result?.retry) {
      setTimeout(() => {
        if (requests.get(card) !== request || !card.isConnected) return;
        requests.delete(card);
        if (visible.has(card)) render(card);
      }, 60000);
    }
    if (!result) return;
    const badge = document.createElement("span");
    badge.className = "nfr-score";
    request.badge = badge;
    badge.dataset.band = !result.score ? "unknown" : result.score > 9 ? "exceptional" : result.score >= 8 ? "high" : result.score >= 7 ? "good" : result.score >= 5 ? "mid" : "low";
    badge.textContent = result.score ? "IMDb " + result.score.toFixed(1) : "IMDb —";
    badge.title = result.score ? result.title + " (" + result.year + ") · IMDb rating out of 10" : result.reason;
    badge.setAttribute("aria-label", badge.title);
    if (getComputedStyle(art).position === "static") art.classList.add("nfr-anchor");
    art.append(badge);
  }).catch(() => log("Cannot reach extension worker. Reload the extension and refresh Netflix."));
}

let pending = false;
function scan() {
  pending = false;
  for (const card of watched) {
    if (!card.isConnected || !card.matches(selector)) {
      observer.unobserve(card);
      watched.delete(card);
      visible.delete(card);
      requests.delete(card);
      card.querySelector(".nfr-score")?.remove();
    }
  }
  const cards = document.querySelectorAll(selector);
  if (cards.length !== lastCount) {
    lastCount = cards.length;
    log("Candidate thumbnail links:", lastCount);
  }
  for (const card of cards) {
    if (!watched.has(card)) { watched.add(card); observer.observe(card); }
    else if (visible.has(card)) render(card);
  }
}
new MutationObserver(() => {
  if (!pending) { pending = true; requestAnimationFrame(scan); }
}).observe(document.body, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:["data-uia","href","alt","aria-label","data-year","data-type"]});
chrome.storage.onChanged.addListener(changes => {
  if (!changes.apiKey && !changes.pauseUntil && !changes.settingsVersion) return;
  for (const card of watched) requests.delete(card);
  scan();
});
scan();
