const DAY = 86400000;
const ratingsUrl = "https://datasets.imdbws.com/title.ratings.tsv.gz";
let ratingsFile;
let loadedAt = 0;

async function unpack(response) {
  // Some HTTP stacks decompress Content-Encoding before exposing the response.
  const file = await response.blob();
  const magic = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  const text = magic[0] === 31 && magic[1] === 139
    ? await new Response(file.stream().pipeThrough(new DecompressionStream("gzip"))).text()
    : await file.text();
  if (!text.startsWith("tconst\taverageRating\tnumVotes") || !text.includes("\ntt")) throw Error("Invalid ratings file");
  return text;
}

async function loadRatings() {
  const cache = await caches.open("imdb-ratings-v1");
  const previous = await cache.match(ratingsUrl);
  if (previous && Date.now() - Number(previous.headers.get("x-saved")) < DAY) return unpack(previous);
  try {
    const response = await fetch(ratingsUrl, {credentials:"omit", signal:AbortSignal.timeout(60000)});
    if (!response.ok) throw Error("IMDb ratings download returned " + response.status);
    const blob = await response.blob();
    const text = await unpack(new Response(blob));
    await cache.put(ratingsUrl, new Response(blob, {headers:{"x-saved":String(Date.now())}}));
    return text;
  } catch (error) {
    if (previous) return unpack(previous);
    throw error;
  }
}

async function ratingFor(id) {
  if (!/^tt\d+$/.test(id)) return null;
  if (!ratingsFile || Date.now() - loadedAt > DAY) {
    loadedAt = Date.now();
    ratingsFile = loadRatings().catch(error => { ratingsFile = null; throw error; });
  }
  const text = await ratingsFile;
  const prefix = "\n" + id + "\t";
  const at = text.indexOf(prefix);
  if (at < 0) return null;
  const start = at + prefix.length;
  const tab = text.indexOf("\t", start);
  const end = text.indexOf("\n", tab);
  const score = Number(text.slice(start, tab));
  const votes = Number(text.slice(tab + 1, end < 0 ? text.length : end));
  return score >= 1 && score <= 10 ? {score, votes} : null;
}


async function scoreFor(id) {
  return (await ratingFor(id))?.score ?? null;
}
