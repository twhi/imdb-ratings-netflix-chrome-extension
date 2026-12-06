<<<<<<< HEAD
# Netflix IMDb Ratings

A Chrome extension that puts a colour-coded IMDb score in the lower-left corner of visible Netflix thumbnails. It works on Windows and macOS without an API key or build step. The first successful title lookup downloads about 9 MB of ratings data.

## Install

1. Extract `netflix-imdb.zip` and put the `netflix-imdb` folder somewhere permanent.
2. Open `chrome://extensions` in desktop Chrome and enable **Developer mode**.
3. Click **Load unpacked** and select the folder containing `manifest.json`.
4. Open or refresh the Netflix browse page. Scroll a row into view to see its badges.

To update, replace the files **in the same folder**, click **Reload** on the extension, and refresh Netflix. Chrome associates this unpacked extension with its folder path. Loading it from a different location creates a separate installation and cache. To use it on another computer, load the folder there too.

## Reading the badges

| Score | Colour |
| --- | --- |
| Above 9.0 | Bold white on deep violet with a gold border |
| 8.0–9.0 | Green |
| 7.0–7.9 | Light green |
| 5.0–6.9 | Amber |
| Below 5.0 | Red |
| IMDb — | Grey. The lookup could not identify a release or obtain a score. |

## How a title gets its rating

The extension reads the title from the Netflix card, preferring the accessible label on standard cards. It searches IMDb suggestions for the full title and uses the release year and format when available.

If several releases share a title, the extension can use the Netflix ID in the thumbnail link to fetch that release’s public Netflix page. It compares format, film release year, and cast. For example, the card for *Nosferatu* links to Netflix ID `81928701`, whose release year distinguishes the 2024 film from the 1922 film. Public metadata availability varies by region. TVmaze helps resolve TV aliases and regional editions.

When the card supplies only a name and ambiguity remains, a limited tie-breaker can select the sole feature film if IMDb lists it first, it has at least 10,000 votes, and it has at least ten times the votes of the next most-voted candidate. This is a heuristic and can occasionally select the wrong release.

Once a match has an IMDb ID, the extension reads its score from IMDb’s daily ratings file. An optional OMDb key in the popup enables an additional title lookup for unresolved searches. Normal use requires no key. IMDb provides its dataset for personal, non-commercial use. [IMDb dataset details and terms](https://developer.imdb.com/non-commercial-datasets/)

## Cache and offline use

Each Chrome profile keeps a local copy of the ratings file and the titles it has looked up. Repeat visits reuse cached matches. The extension checks the ratings file for refresh after 24 hours when it is next needed and can reuse the previous download if the refresh fails. Previously matched titles can show scores offline. New titles generally need a connection to identify them.

The current matcher caches unresolved results for one hour. If OMDb reports a quota limit, its optional fallback pauses for 24 hours while IMDb lookups continue.

## Troubleshooting

- **No badges anywhere.** Confirm the extension is enabled and has access to Netflix. Refresh the Netflix tab after loading or reloading the extension. Allow time for the first ratings download.
- **One card shows IMDb — or the wrong score.** Open DevTools on the Netflix tab, select **Console**, enable **Info**, and filter for `[Netflix IMDb]`. Refresh and scroll the card into view. The title, Netflix link, and result line are the most useful details for a bug report.
- **Check a known IMDb ID.** Open the extension popup, enter an ID such as `tt41975820`, and click **Check IMDb rating**. This checks the ratings file directly. If it finds a score while the thumbnail shows a dash, investigate title matching using the console lines above.

## Project files

| File | Role |
| --- | --- |
| `manifest.json` | Chrome entry points, permissions, and version |
| `cards.js`, `cards.css` | Thumbnail detection, badge placement, colours, and console diagnostics |
| `catalogue.js` | Title search and release identification |
| `ratings.js` | Ratings download, local file cache, scores, and vote counts |
| `worker.js` | Lookup coordination, per-title caching, and optional OMDb requests |
| `settings.html`, `settings.js` | Extension popup, optional key settings, and IMDb ID check |
=======
# Netflix IMDb Ratings

A Chrome extension that puts a colour-coded IMDb score in the lower-left corner of visible Netflix thumbnails. It works on Windows and macOS without an API key or build step. The first successful title lookup downloads about 9 MB of ratings data.

## Install

1. Extract `netflix-imdb.zip` and put the `netflix-imdb` folder somewhere permanent.
2. Open `chrome://extensions` in desktop Chrome and enable **Developer mode**.
3. Click **Load unpacked** and select the folder containing `manifest.json`.
4. Open or refresh the Netflix browse page. Scroll a row into view to see its badges.

To update, replace the files **in the same folder**, click **Reload** on the extension, and refresh Netflix. Chrome associates this unpacked extension with its folder path. Loading it from a different location creates a separate installation and cache. To use it on another computer, load the folder there too.

## Reading the badges

| Score | Colour |
| --- | --- |
| 8.0–10 | Green |
| 7.0–7.9 | Light green |
| 5.0–6.9 | Amber |
| Below 5.0 | Red |
| IMDb — | Grey. The lookup could not identify a release or obtain a score. |

## How a title gets its rating

The extension reads the title from the Netflix card, preferring the accessible label on standard cards. It searches IMDb suggestions for the full title and uses the release year and format when available.

If several releases share a title, the extension can use the Netflix ID in the thumbnail link to fetch that release’s public Netflix page. It compares format, film release year, and cast. For example, the card for *Nosferatu* links to Netflix ID `81928701`, whose release year distinguishes the 2024 film from the 1922 film. Public metadata availability varies by region. TVmaze helps resolve TV aliases and regional editions.

When the card supplies only a name and ambiguity remains, a limited tie-breaker can select the sole feature film if IMDb lists it first, it has at least 10,000 votes, and it has at least ten times the votes of the next most-voted candidate. This is a heuristic and can occasionally select the wrong release.

Once a match has an IMDb ID, the extension reads its score from IMDb’s daily ratings file. An optional OMDb key in the popup enables an additional title lookup for unresolved searches. Normal use requires no key. IMDb provides its dataset for personal, non-commercial use. [IMDb dataset details and terms](https://developer.imdb.com/non-commercial-datasets/)

## Cache and offline use

Each Chrome profile keeps a local copy of the ratings file and the titles it has looked up. Repeat visits reuse cached matches. The extension checks the ratings file for refresh after 24 hours when it is next needed and can reuse the previous download if the refresh fails. Previously matched titles can show scores offline. New titles generally need a connection to identify them.

The current matcher caches unresolved results for one hour. If OMDb reports a quota limit, its optional fallback pauses for 24 hours while IMDb lookups continue.

## Troubleshooting

- **No badges anywhere.** Confirm the extension is enabled and has access to Netflix. Refresh the Netflix tab after loading or reloading the extension. Allow time for the first ratings download.
- **One card shows IMDb — or the wrong score.** Open DevTools on the Netflix tab, select **Console**, enable **Info**, and filter for `[Netflix IMDb]`. Refresh and scroll the card into view. The title, Netflix link, and result line are the most useful details for a bug report.
- **Check a known IMDb ID.** Open the extension popup, enter an ID such as `tt41975820`, and click **Check IMDb rating**. This checks the ratings file directly. If it finds a score while the thumbnail shows a dash, investigate title matching using the console lines above.

## Project files

| File | Role |
| --- | --- |
| `manifest.json` | Chrome entry points, permissions, and version |
| `cards.js`, `cards.css` | Thumbnail detection, badge placement, colours, and console diagnostics |
| `catalogue.js` | Title search and release identification |
| `ratings.js` | Ratings download, local file cache, scores, and vote counts |
| `worker.js` | Lookup coordination, per-title caching, and optional OMDb requests |
| `settings.html`, `settings.js` | Extension popup, optional key settings, and IMDb ID check |
>>>>>>> refs/remotes/origin/main
