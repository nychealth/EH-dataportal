# R10: integrity on third-party scripts, and the explorer's innerHTML sinks (2026-12-18)

Two rows of batch R10 of `documents/site-wide-audit-2026-10.md`: N-128 (external scripts without
`integrity`) and A-076 (the explorer's `innerHTML` sinks, unclassified). Branch
`feature-audit-r10-sri-sinks`, cut from the local `production` at `02737f253f`. This document is
the plan and the ledger. Each row is closed in the audit only once its proof has run.

**Status as of 2026-12-18: steps 1-4 done on `feature-audit-r10-sri-sinks`; step 5 not started
(it needs the commit hash).**

## N-128: what is left on this tree

The d3 half was fixed on 2026-11-15 and reached `production` (no `d3js.org` tag remains). A
source-line sweep on this tree (`grep` for `<script`/`<link` with an `http(s)://` or `//` URL across
`themes/dohmh/layouts`, `content` and `static`, Google Tag Manager, Translate, Datawrapper and Google
Fonts excluded as version-less by design) finds these without `integrity`:

| Tag | Where | Host sends CORS? |
|---|---|---|
| proj4 2.4.4 (cdnjs) | `rats-in-your-neighborhood.html`, `email-electeds.html` | yes, `*` |
| OpenLayers at a pinned commit (jsdelivr) | both | yes |
| PapaParse 4.4.0 (cdnjs) | both | yes |
| Leaflet.PointInPolygon@v1.0.0 (jsdelivr) | rats page | yes |
| Font Awesome CSS (nycehs.github.io) | `static/maps/HOLC-shootings/map.html` | yes |
| nyc-lib v1.4.78 `babel-polyfill.js`, `nyc-ol-lib.js` (maps.nyc.gov) | both | **no** |
| nyc-lib v1.4.78 `nyc-basic-lib.css` (maps.nyc.gov) | `partials/head.html`, on the 3 pages that set `mapLib` (`congestion-pricing-report`, `take-action`, `email-electeds`) | **no** |

`[2026-12-18: curl -I with an Origin header, one request per URL]`. The static embeds' Bootstrap,
Leaflet, jQuery and Popper tags already carry `integrity`.

## Decisions

Chris, 2026-12-18:

- **Add `integrity` and `crossorigin="anonymous"`** to the tags whose host sends CORS, keeping the
  CDN. Hashes are sha384 of the bytes each URL serves.
- **Leave nyc-lib on maps.nyc.gov, and record why.** The host sends no `Access-Control-Allow-Origin`,
  so the browser would refuse an `integrity`-checked copy, breaking both map pages and the stylesheet
  on the 3 `mapLib` pages. (The question put to Chris said the stylesheet loads on every page; it is
  gated on `.Params.mapLib`, found by the built-site parse in step 2.) Rejected: self-hosting a copy (an unmaintained vendored copy of the city's library, its
  license unchecked); and measuring first whether `nyc-basic-lib.css` styles anything.

## A-076: classification

Every construct in `assets/js/data-explorer/` that parses a string as HTML, on `02737f253f`:
`grep -nE` for `.innerHTML =`/`+=`, `.outerHTML =`, `insertAdjacentHTML(`, jQuery `.html(`, string
`.append/.prepend/.after/.before/.replaceWith(`, `$('<…`, `DOMParser`, `createContextualFragment`
and `document.write`: 44 lines, 45 matches, all `innerHTML` (`sinks-raw.txt`). Then the library
paths a direct grep cannot see: Leaflet `bindPopup` (3), `setContent` (2), DataTables `render:` (2),
jQuery `.append(` (2), Vega `"tooltip"` encodings (16), and the 9 `DOMPurify.sanitize` calls
(`sinks-wrappers.txt`).

| Class | Sinks | Why safe, or not |
|---|---|---|
| Clear (`= ''`) | 19: `311.js:42,63`, `app.js:631`, `correlate.js:296,299,304,354`, `global.js:415,460`, `measures.js:848,853,1241,1933`, `menu.js:202`, `table.js:431`, `topic-indicator-selector.js:395,613,614`, `trend.js:158` | nothing parsed |
| Static literal | 10: `311.js:58`, `app.js:618`, `correlate.js:361,365`, `disparities.js:71,75`, `global.js:350`, `map.js:482`, `trend.js:154,180` | no interpolation (`app.js:618`'s `indicatorID` reaches only a click handler) |
| Already sanitized | `global.js:427,431,435`, `topic-indicator-selector.js:458,623`; the Leaflet popups (`createMapPopupContent`, `createCitywidePopupContent` return through `DOMPurify.sanitize` at `map.js:804`, `:947`; `createUnmappedPopupContent` is a constant) | N-120's fix and earlier |
| Escaped by its library | `table.js:666` (Arquero 8.0.3 `toHTML` escapes values, `node_modules/arquero/src/format/to-html.js:71-74`), so `table.js:779,795`'s `render:` adds its own markup to escaped text; Vega tooltips (vega-embed's bundled handler defaults `sanitize: escapeHTML`, `node_modules/vega-embed/build/vega-embed.js:4034`, and no renderer overrides it) | |
| Not a string sink | `measures.js:543,549` `.append()` of DOM nodes | |
| Repo-controlled | `311.js:87`: `topic` and `kaLink` from `static/311/311-crosswalk.csv` (`baseURL` is `relURL ""`, `partials/head.html:188`) | same trust as a template |
| Internal text | `print.js:39` (fixed strings; `print-map.js:1192` passes an `Error.message`), `print-map.js` tile warning (a fixed string) | |
| **EHDP-data, unsanitized (fixed in step 4)** | `global.js:465` `renderUnreliabilityNotes` (each row's `Note`, for bar, correlate, disparities, table and trend; `getDisplayNotes` passes all but two phrasings through), `trend.js:17` `appendTrendNote` (`compNoCompare`), `map.js:755-756` legend (`displayType`), `bar.js:108` (`MeasureName`), `correlate.js:293` (`MeasurementType`/`MeasureName`); `print.js:44` re-parses the notes holders, so follows them | |

Real notes carry markup on purpose (2380's `† <strong style="color: red;">…`), so the fix sanitizes
with DOMPurify, as N-120 did, rather than escaping.

## Steps

| # | Step | Commit | Status | Proof that ran |
|---|---|---|---|---|
| 1 | Compute sha384 for each CORS-enabled URL; add `integrity` and `crossorigin` | | **DONE 2026-12-18** | Each URL fetched twice, identical bytes; proj4's and PapaParse's sha512 equal cdnjs's published SRI (`api.cdnjs.com`). 8 tags: rats page 4, email-electeds 3, HOLC map 1; the two nyc-lib blocks got a comment saying why they have none. No CR introduced |
| 2 | Verify N-128: over a built site, every external script and stylesheet has `integrity` or is on the recorded exempt list; the rats page, email-electeds and the HOLC map load and render with no integrity error; a wrong hash is refused (control) | *no commit*: checks of step 1 | **DONE 2026-12-18** | Isolated `prod_prod` build, 1287 HTML files parsed with `html.parser` (multi-line tags counted): 185 external URLs, 0 non-exempt with a copy lacking `integrity`; exempt: Datawrapper `embed.js`, Google Translate, Google Tag Manager, the 3 nyc-lib files (`external-tags.out`). On a `dev_stage` server: rats page defines `proj4`, `ol`, `Papa`, `L.Polygon.prototype.contains`; email-electeds `proj4`, `ol`, `Papa`; HOLC map's Font Awesome sheet readable (1432 rules); no integrity error. Control, proj4's body + one byte: both pages log `Failed to find a valid digest in the 'integrity' attribute` and `proj4` stays undefined (`sri-runtime.out`) |
| 3 | A-076: enumerate every `innerHTML`/`outerHTML`/`insertAdjacentHTML`/jQuery `.html()` sink in `assets/js/data-explorer/`, and classify each by what reaches it | *no commit*: a classification | **DONE 2026-12-18** | The A-076 table above |
| 4 | Fix or file any A-076 sink that untrusted text reaches | | **DONE 2026-12-18** | `DOMPurify.sanitize` at the five sinks. `sink-probe.mjs` on a `dev_stage` server, fixed / `HEAD`'s five files: each sink called with an `<img onerror>`+`<svg onload>` payload, executions 0 / 1-2 per sink, handler attributes left 0 / 2, payload text kept on both; payload injected into every `Note` of 2380's and its correlates' data (3690 values for 2380), table and trend views 0 / 1 and 0 / 3 executions; 2380's real trend note keeps its `<strong style="color: red;">` on both (`sink-fixed.out`, `sink-control.out`). `npm run lint` exit 0; `de-characterization --check` PASSED (staging); smoke curated 43/43 (`smoke.out`) |
| 5 | Close the rows in the audit; PR into `production` | | Not started | |

Output files go under the git-ignored `scripts/.sc-rebaseline/r10-sri-sinks/`.

## Next command

Commit step 1 and step 4 (`themes/dohmh/layouts/data-features/rats-in-your-neighborhood.html`,
`themes/dohmh/layouts/take-action/email-electeds.html`, `static/maps/HOLC-shootings/map.html`, and
`global.js`, `trend.js`, `map.js`, `bar.js`, `correlate.js` under `assets/js/data-explorer/`) and
this document; then close N-128 and A-076 in the audit (two rows: Status FIXED, Fixed by, Tree,
Priority; count table OPEN P2 -2, FIXED +2; Summary paragraph; Roadmap total; R10's batch row keeps
A-014, A-015, A-018, A-020 open), recounting on the parent tree first.
