# R12 Part A: blocking scripts (2026-12-12)

Four of batch R12's rows in `documents/site-wide-audit-2026-10.md` (Roadmap), all P2, plus closing
N-124, on branch `feature-audit-r12-scripts`, cut from `feature-audit-r9-harnesses-config-docs` at
`60af3bd46d` so that smoke's site-asset check (R9, A-062) is in place. Its PR is retargeted to
`production` once #1601 merges. This document is the plan and the ledger. A row is closed in the
audit only once its proof has run.

**Status 2026-12-12: all steps done. Work commits `dd9c75ff84`..`2882199a56` on `feature-audit-r12-scripts`, cut from `60af3bd46d` (R9's branch). Next: push and open a PR; base it on R9's branch until #1601 merges, then retarget to `production`.**

R12's other rows are separate parts (Chris, 2026-12-12): images (N-085, N-092's image half, N-129),
the server's cache headers (N-090, needing a non-live IIS test), and N-091 (the explorer's libraries
ahead of its markup), which needs its own investigation of classic-script timing.

## What the rows found, re-checked on `60af3bd46d` (2026-12-12)

- **N-086:** `partials/js_bottom.html` loads `translate.google.com/translate_a/element.js` with
  neither `async` nor `defer`, ahead of `main.js`. Nothing reads the widget at load: `main.js`
  touches `.goog-te-combo` only in click and collapse handlers, and the loader calls back the
  `googleTranslateElementInit` declared in the inline script above it (`cb=`).
- **N-087:** `partials/search-modal.html` loads `pagefind/pagefind-ui.js` (119,987 B in `docs/`)
  synchronously on every page. `new PagefindUI(...)` runs at `DOMContentLoaded`.
- **N-089:** `partials/head.html` loads DOMPurify synchronously on every page. Its consumers have
  grown since the row (85 pages then): the explorer, the old explorer, `nr-report/report.js`,
  `data-explorer/data-index.html`, `partials/nyccas_pollutant_trends.html`,
  `take-action/email-electeds.html`, and the `hvi` and `aqe` page scripts.
- **N-092, library half:** `index.html` loads `accessible-autocomplete`; the only caller in the tree
  is `content/data-features/neighborhood-air-quality/`. The uhflist half is already gone.
- **N-124:** the fix, `e78496d104` (#1579), is live: `fvi.geojson` answered `Content-Encoding: gzip`,
  1,831,746 B, against 5,958,551 B uncompressed in the row (read-only `curl`, 2026-12-12).

## Decisions (Chris, 2026-12-12)

- **N-087: `defer`, not loading on the modal's first open.** Search behaves as now and smoke keeps
  exercising `PagefindUI` on every page; loading on open would have saved ~134 KB per visit with no
  search, at ~30 lines and a wait on the first open.
- **N-089: a `lib-dompurify` partial, included by each template that needs it,** following the
  existing `lib-*` partials, with the page set taken from a build rather than from a source grep.

## Steps

| # | Step | Commit | Status | Proof that ran |
|---|---|---|---|---|
| 1 | N-089: record which built pages need DOMPurify, before any change | *no commit*: a measurement | **DONE 2026-12-12** | `[verified 2026-12-12: scripts/.sc-rebaseline/r12-scripts/purify-check.py over an isolated prod_prod build of 60af3bd46d: 892 real pages, 297 need DOMPurify (43 explorer (41 topics, the landing page and data-index), 41 old explorer, 210 NR reports, hvi, aqe, email-electeds), all 892 load it, 0 late, 595 extra; output scripts/.sc-rebaseline/r12-scripts/before.out]`. `partials/nyccas_pollutant_trends.html` calls it but nothing includes that partial (`nyccas-report.html` includes `nyccas_pollutant_trends_new`), so the NYCCAS page needs none |
| 2 | N-089: `lib-dompurify.html`, included per template; removed from `head.html` | `feature-audit-r12-scripts @ dd9c75ff84` | **DONE 2026-12-12** | `[verified 2026-12-12: the same checker over the changed build: 297 need, 297 load, 0 late, 0 extra, the needing set identical by section; scripts/.sc-rebaseline/r12-scripts/after.out]`. Runtime, dev_stage server: `typeof DOMPurify` is `undefined` on the home page and `function` on an explorer indicator, an NR report and email-electeds, 0 page errors (`scripts/.sc-rebaseline/r12-scripts/probe.mjs`, `probe.out`). Included right after `define "main"` in all eight templates, ahead of every consumer |
| 3 | N-086: `async` on the Translate loader | `feature-audit-r12-scripts @ 5d4c783169` | **DONE 2026-12-12** | `[verified 2026-12-12: built pages with an async loader 0 -> 892 of 892 (scripts/.sc-rebaseline/r12-scripts/tags.out); runtime, the widget built .goog-te-combo with 249 options, and 0 with translate.google.com aborted (the control)]` |
| 4 | N-087: `defer` on `pagefind-ui.js` | `feature-audit-r12-scripts @ d57ed901db` | **DONE 2026-12-12** | `[verified 2026-12-12: deferred 0 -> 892 of 892 (scripts/.sc-rebaseline/r12-scripts/tags.out); runtime, the modal's input rendered and "asthma" returned 5 results, 0 page errors]` |
| 5 | N-092: drop `accessible-autocomplete` from `index.html` | `feature-audit-r12-scripts @ 2882199a56` | **DONE 2026-12-12** | `[verified 2026-12-12: pages loading it 44 -> 41, the 3 home pages -> 0; the 41 are the old explorer's (scripts/.sc-rebaseline/r12-scripts/tags.out)]`. No file under `assets/`, `themes/`, `content/` or `static/` calls `accessibleAutocomplete(`; `content/data-features/neighborhood-air-quality/index.md` sets an `accessibleAutocomplete:` key that nothing reads, and that page loads no autocomplete script. Left alone: neither is this row |
| 6a | Full smoke sweep and characterization compare | *no commit*: checks, no change | **DONE 2026-12-12** | `[verified 2026-12-12, the tree the step 2-5 commits hold: npm run smoke:prod_prod 1109 pages clean, Pagefind served; npm run characterize:site against local production, 846 pages: 590 differ in structure.assets and assetsWithIntegrity only, exit 1 as expected with no --expect]`. Every difference classified (scripts/.sc-rebaseline/r12-scripts/charsite-diff.out): 587 pages lost `purify.min.js` alone, the 3 home pages lost it and `accessible-autocomplete`, no other structure field moved on any page, and the 256 unchanged pages are the checker's 297 needing pages less the 41 old-explorer pages, which the sitemap does not list |
| 6b | Close N-086, N-087, N-089 and N-124 in the audit, and narrow N-092 to its image half | `git log -1 -- documents/site-wide-audit-2026-10.md` | **DONE 2026-12-12** | `[verified 2026-12-12: the recount reproduced the previous table (175 OPEN, 320 FIXED, 540 rows) and batch check (31 ids) first, then read 171 OPEN, 324 FIXED, 540 rows; batch check 27 ids, 27 unique, 27 OPEN P1/P2, every batch OK, order holds with R12 (P2 5) now below R10 (P2 6)]`. N-124 cites `e78496d104` on `hotfix-json-compression`, the #1579 fix, with today's live headers |

Planned proofs:

2. A checker over an isolated prod_prod build: every page whose loaded scripts mention `DOMPurify`
   loads purify before the first of them, and no other page loads it. Run on the build from step 1
   first, where every page loads it, as the control.
3-5. Grep the built pages for the attribute or the absent tag; smoke on the home page and an
   explorer page.
6. `npm run smoke:prod_prod` and `npm run characterize:site`.

## Next command

```bash
git switch feature-audit-r12-scripts
git log --oneline 60af3bd46d..HEAD             # 4 work commits + the ledger/audit commit
git push -u origin feature-audit-r12-scripts
gh pr view 1601 --json state                  # MERGED -> --base production; OPEN -> --base feature-audit-r9-harnesses-config-docs
gh pr create --base <from the line above> --head feature-audit-r12-scripts
```
