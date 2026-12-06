importScripts("catalogue.js", "ratings.js");
const db = chrome.storage.local;
const active = new Map();

async function optionalOmdb(title, year, type, state) {
  if (!state.apiKey || state.pauseUntil > Date.now()) return null;
  const params = new URLSearchParams({t:title, apikey:state.apiKey});
  if (year) params.set("y", year);
  if (type) params.set("type", type);
  const response = await fetch("https://www.omdbapi.com/?" + params, {credentials:"omit", signal:AbortSignal.timeout(8000)});
  const row = await response.json();
  if (response.status === 429 || /request limit/i.test(row.Error)) {
    await db.set({pauseUntil:Date.now()+DAY, status:"OMDb quota reached. IMDb lookups remain available."});
    return null;
  }
  if (/api key/i.test(row.Error)) {
    await db.set({pauseUntil:Number.MAX_SAFE_INTEGER, status:"OMDb key rejected. IMDb lookups remain available."});
    return null;
  }
  if (!response.ok) throw Error("OMDb unavailable");
  if (row.Response !== "True" || !/^tt\d+$/.test(row.imdbID) || normalize(row.Title) !== normalize(title)
    || (year && String(row.Year).slice(0,4) !== year) || (type && row.Type !== type)) return null;
  return {imdbID:row.imdbID,title:row.Title,year:row.Year};
}

async function lookup(key, message) {
  const {title,year,type} = message;
  const legacy = "rating:" + JSON.stringify([title.trim().toLowerCase(),year || null,type || null]);
  const state = await db.get([...new Set([key,legacy,"apiKey","pauseUntil"])]);
  const previous = state[key] || state[legacy];
  if (previous?.score && (!previous.imdbID || previous.expires > Date.now())) return {...previous,reason:"Cached rating"};
  if (previous?.version === 4 && previous.expires > Date.now()) return previous;
  let match = previous?.imdbID ? previous : null;
  try {
    let searchError;
    if (!match) {
      try { match = await identify(title, year, type, message.netflixId); } catch (error) { searchError = error; }
    }
    if (!match) match = await optionalOmdb(title,year,type,state);
    if (!match && searchError) throw searchError;
    const score = match?.imdbID && await scoreFor(match.imdbID);
    const result = {version:4,title:match?.title || title,year:match?.year || "",imdbID:match?.imdbID || "",
      score:score || null,expires:Date.now() + (score ? DAY : 3600000),
      reason:score ? "IMDb rating" : match?.ambiguous ? "Multiple IMDb matches: " + match.ambiguous : match ? "IMDb has no published score in the ratings file" : "No unique title match"};
    await db.set({[key]:result});
    return result;
  } catch {
    if (previous?.score) return {...previous,reason:"Saved rating (offline)"};
    return {reason:"Rating service unavailable. Will retry.",retry:true};
  }
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.kind === "testRating" && sender.url === chrome.runtime.getURL("settings.html")) {
    scoreFor(message.id).then(score => reply({reason:score ? "IMDb rating: " + score.toFixed(1) : "No published score for this ID"}))
      .catch(() => reply({reason:"IMDb ratings file unavailable"}));
    return true;
  }
  if (message.kind !== "rating" || typeof message.title !== "string" || !message.title.trim() || message.title.length > 300) return;
  const key = /^\d{1,12}$/.test(message.netflixId) ? "rating:netflix:" + message.netflixId
    : "rating:" + JSON.stringify([message.title.trim().toLowerCase(), message.year || null, message.type || null]);
  if (!active.has(key)) active.set(key, lookup(key,message).finally(() => active.delete(key)));
  active.get(key).then(reply).catch(() => reply({reason:"Local cache unavailable",retry:true}));
  return true;
});
