# R23 / N-127: three data pages' long tasks at load (2026-12-22)

Row N-127, the last open row of batch R23 in `documents/site-wide-audit-2026-10.md`: `data-explorer/data-index/`, `data-features/neighborhood-air-quality/` and `data-features/realtime-air-quality/` run long main-thread tasks at load, and the data index shifts its layout by 0.168. Branch `feature-audit-r23-data-page-load`, cut from local `production` at `779a7ceb56`. This document is the plan and the ledger.

**Status as of 2026-12-22: all six steps done; the fix is `79536619c3`.** The PR: `gh pr list --state all --head feature-audit-r23-data-page-load`. Read its site-characterization report before merging (step 5).

Scripts and outputs are in the git-ignored `scripts/.sc-rebaseline/r23-data-pages/`. Measurements ran on two isolated prod_prod servers held open by `serve.mjs`: `production` from the `%TEMP%/sc-base` worktree on :8091, this branch on :8090. Timings are lab numbers: 412px viewport, CPU throttled 4x, read 6s after `load`, base and head loads interleaved, 2 or 3 loads per arm, on a laptop running on battery.

## Steps

| # | Step | Commit | Status | Proof that ran |
|---|---|---|---|---|
| 1 | Re-measure on current `production`; name each long task | *no commit*, measurement | **DONE 2026-12-22** | `load-probe.mjs` (`load-base.out`), `task-probe.mjs` (`tasks-base.out`), see Causes |
| 2 | Data index | `79536619c3` | **DONE 2026-12-22** | Longest task 1620-1709 -> 418-426ms, total blocking time 1723-1828 -> 513-529ms, layout shift 0.168 -> 0 (`index-ab2.out`). `behave.mjs index` at 412 and 1280px: rows, links and classes identical at load, after each of 6 columns sorted both ways, a search, a search with no match, a clear, and geography buttons on and off; CSV body identical, its header row now once instead of twice (`b-index-*.out`). Control: one hidden cell read 19 of 22 differing (`ctl-index.out`) |
| 3 | Real-time air quality | `79536619c3` | **DONE 2026-12-22** | Longest 693-808 -> 206-207ms, total blocking time 1711-2093 -> 457-527 (`aqert-ab1.out`). `behave.mjs rt`: the chart's data, the drawn SVG, the monitor table, a row click before and after scrolling, the day filter, and the reset button (1280px) or the phone's map pop-up (412px), all identical (`b-rt-1280.out`, `r2-rt.out`) |
| 4 | Neighborhood air quality | `79536619c3` | **DONE 2026-12-22** | Longest 746-917 -> 197-269ms, total blocking time 1932-2976 -> 401-643 (`aqe-final.out`). `behave.mjs aqe`: the three drawn SVGs identical after scrolling, after a neighborhood set before scrolling, a pollution-source click and a search pick (`f-aqe*.out`). `table-check.mjs`: 262 of 262 table rows match the CSV, axe finds nothing in the table and its injected control fires |
| 5 | Guardrails | *no commit*, checks | **DONE 2026-12-22** | Lint exit 0, docs-check exit 0, curated smoke 43/43 (`smoke.out`, before step 4's table). `site-characterization-compare.mjs --base production`, 846 pages, exit 1 with 95 pages differing (`char.out`): the three pages above, with the changes intended, and 92 pages whose EHDP-data content was missing from one side or the other; raw.githubusercontent.com took 21s to answer a 38KB file just after. `recheck.mjs` re-loaded those 92 on both trees until the network went idle: heading, button, link and empty-link counts equal on 92 of 92 (`recheck.out`); 12 differ in raw `<img>` count only, both ways, from Leaflet tiles the harness excludes. CI's comparison on the PR is the clean full run |
| 6 | Close N-127 in the audit | audit edit only; `git log -1 -- documents/site-wide-audit-2026-10.md` names it | **DONE 2026-12-22** | `recount.py` reproduced the previous table (OPEN 162, FIXED 334, 541 rows), then read OPEN 161, FIXED 335, 541 rows; `batchcheck.py` OK on every batch, ordered |

## Causes

- **Data index.** DataTables' own scroller (`scrollX`, `scrollY`) and `autoWidth` measured and laid out a 39,494px-tall table several times over: about 1,300ms of a 1,650ms task (`variants1.out`, `variants2.out`). The shift is the content below the table moving when its rows arrive.
- **Neighborhood air quality.** Three Vega charts drawn at load, two of them more than a screen below a phone's first, and one Datawrapper table that only screen readers get. #1610 left that table eager on purpose, since a clipped 1px box never nears the viewport.
- **Real-time air quality.** The Vega chart, 2,600px down the page on a phone; an Arquero dedupe of the whole feed repeated for each monitor; a Datawrapper map inside a closed pop-up; the AirNow iframe, 5,000px down.

## Decisions

- **CSS scroll box with a sticky header, not DataTables' scroller.** `dom` wraps the table in `.data-index-scroll`. Total height is the same 776px. The `responsive` and `fixedColumns` options went too: neither extension is installed, so they did nothing.
- **`assets/js/draw-when-near.js` for charts a page draws itself**, with the one-screen margin `lazy-embeds.js` uses. Every draw goes through it, so a choice made before scrolling replaces the draw still waiting. On a 1280x900 window the air-quality page's charts are all within that margin and still draw at load.
- **The hidden Datawrapper table became a plain table built from `aqe-nta.csv`** (Chris, 2026-12-22). Same rows: all 262 matched the CSV at the whole-number rounding Datawrapper showed (`cmp2.py`); this one shows two decimals, as the page's cards do. It drops 13 invisible tab stops and shows every row instead of the first 20; it loses column sorting. It adds 49KB of uncompressed HTML (61KB to 110KB). The Datawrapper chart `5axZx` is no longer used by this page.
- **Accepted costs.** A print taken before scrolling lacks the charts not yet reached, as Chris accepted for #1610. The phone's map pop-up draws 1-3s after it opens, against about 0.6s when it loaded with the page (`flake.mjs`, 6 opens per arm).
- **Not verified:** one parallel run showed an empty map and an unopened pop-up on this branch only, seconds after a template edit. Neither recurred in two repeats of the same commands or in 6 targeted loads. A Hugo live reload during the test would explain it; that was not tested.
