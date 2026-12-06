const normalize = value => String(value || "").normalize("NFKC").toLowerCase()
  .replace(/[.'’]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const countries = {us:"US", usa:"US", "united states":"US", uk:"GB", "united kingdom":"GB", australia:"AU", canada:"CA"};

async function jsonFrom(url) {
  const response = await fetch(url, {credentials:"omit", signal:AbortSignal.timeout(8000)});
  if (!response.ok) throw new Error("Catalogue HTTP " + response.status);
  return response.json();
}

async function netflixEdition(id, candidates) {
  if (!/^\d{1,12}$/.test(id)) return null;
  const response = await fetch("https://www.netflix.com/title/" + id, {
    credentials:"omit", signal:AbortSignal.timeout(10000)
  });
  if (!response.ok) return null;
  const html = await response.text();
  const script = /netflix\.reactContext\s*=\s*(\{[\s\S]*?\});\s*<\/script>/.exec(html);
  if (!script) return null;
  const models = JSON.parse(script[1].replace(/\\x([0-9a-f]{2})/gi, "\\u00$1")).models;
  const detail = models?.nmTitleGQL?.data;
  if (String(detail?.metaData?.videoId) !== id) return null;
  const movie = detail.metaData.type === "Movie";
  const series = detail.metaData.type === "Show";
  const cast = new Set((detail.persons?.actors || []).map(actor => normalize(actor.name)));
  const views = Object.values(models.graphqlClcs?.data || {});
  const videos = views.flatMap(view => view?.clcsHookV2?.result?.screen?.componentTree?.nodes || [])
    .flatMap(node => node.webLoggedOutDetailPage_data?.videos || []);
  const video = videos.find(row => String(row.videoId) === id);
  // A show's latest season year can differ from its IMDb premiere year.
  const year = movie && video?.latestYear;
  const filtered = candidates.filter(row =>
    (!movie || ["movie","tvMovie","tvSpecial","short"].includes(row.qid))
    && (!series || ["tvSeries","tvMiniSeries"].includes(row.qid))
    && (!year || row.y === year));
  if (filtered.length === 1 && (movie || series)) return filtered[0];
  const sameCast = filtered.filter(row => (row.s || "").split(",").some(name => cast.has(normalize(name))));
  return sameCast.length === 1 ? sameCast[0] : null;
}

async function identify(title, year, type, netflixId) {
  const suffix = /\s*\(([^()]+)\)\s*$/.exec(title);
  const region = suffix && countries[normalize(suffix[1])];
  const suffixYear = suffix && /^\d{4}$/.test(suffix[1]) && suffix[1];
  const base = region || suffixYear ? title.slice(0, suffix.index).trim() : title;
  const key = normalize(base);
  const release = year || suffixYear;
  if (!key) return null;
  const url = "https://v3.sg.media-imdb.com/suggestion/" + encodeURIComponent([...key][0]) + "/" + encodeURIComponent(key) + ".json";
  const results = await jsonFrom(url);
  const candidates = (results.d || []).filter(row => /^tt\d+$/.test(row.id)
    && (!release || row.y === Number(release))
    && (!type || (type === "series" ? ["tvSeries","tvMiniSeries"] : ["movie","tvMovie","tvSpecial","short"]).includes(row.qid)));
  const exact = candidates.filter(row => normalize(row.l) === key);
  let match = !region && exact.length === 1 ? exact[0] : null;
  if (!region && exact.length > 1 && netflixId) {
    try { match = await netflixEdition(netflixId, exact); }
    catch { /* A public detail page may be unavailable in this region. */ }
  }
  if (!match && !region && exact.length > 1 && !type && !release) {
    const features = exact.filter(row => row.qid === "movie");
    if (features.length === 1 && exact[0] === features[0]) {
      const votes = await Promise.all(exact.map(async row => (await ratingFor(row.id))?.votes || 0));
      if (votes[0] >= 10000 && votes[0] >= 10 * Math.max(...votes.slice(1))) match = features[0];
    }
  }
  if (!match && !region && exact.length > 1) {
    return {ambiguous: exact.map(row => row.l + " (" + (row.y || "year unknown") + ", " + row.qid + ")").join(", ")};
  }
  if (!match && type !== "movie" && candidates.some(row => ["tvSeries","tvMiniSeries"].includes(row.qid))) {
    const shows = await jsonFrom("https://api.tvmaze.com/search/shows?q=" + encodeURIComponent(base));
    const verified = [];
    for (const {show} of shows) {
      const row = candidates.find(item => item.id === show.externals?.imdb);
      if (!row || (region && (show.network || show.webChannel)?.country?.code !== region)) continue;
      if (normalize(show.name) !== key) {
        const aliases = await jsonFrom("https://api.tvmaze.com/shows/" + Number(show.id) + "/akas");
        if (!aliases.some(alias => normalize(alias.name) === key)) continue;
      }
      verified.push(row);
    }
    if (verified.length === 1) match = verified[0];
  }
  return match ? {imdbID:match.id, title:match.l, year:match.y} : null;
}

