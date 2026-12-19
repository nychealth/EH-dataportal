# R20: Explorer chart reuse (2026-12-18)

Batch R20 of `documents/site-wide-audit-2026-10.md` (Roadmap): one P2 row, N-114, on branch
`feature-audit-r20-chart-reuse`, cut from the local `production` at `c6a37c6269`. This document is
the plan and the ledger. N-114 is closed in the audit only once its proof has run.

**Status as of 2026-12-18: steps 1-4 done on `feature-audit-r20-chart-reuse` (fix
`832b2d444b`); step 5, the PR, not started.**

## The row

Every explorer tab click calls `renderCurrentView()` (`assets/js/data-explorer/app.js`), which
calls `vegaEmbed` again even when nothing the chart shows has changed, so a reopened chart's area is
empty for 100-600ms while Vega redraws. The row warns that a fix keyed on "the selection has not
changed" must first find every path that changes the selection without `renderCurrentView()`, or
it shows a stale chart.

## Approach under test

Key the skip on the spec, not the selection: just before `vegaEmbed`, each of the four renderers
(bar `#barHolder`, trend `#trend`, correlate and disparities `#links`) compares the serialized
spec with the one it last embedded in that holder. When they are equal and the element that embed
produced is still the holder's content, it resizes the existing view instead of embedding. Any
change to what the chart draws changes the spec, so no list of selection-changing paths is needed.

## Predictions (written before step 1 ran)

Step 1 wraps `window.vegaEmbed` in the page and records each spec's JSON on open, close, reopen of
bar, trend and correlate (`asthma/?id=2380`).

- Expected: the reopen's spec equals the open's for each view, so the skip would fire.
- No power / approach dead: if the specs differ on a reopen with nothing changed, the skip never
  fires; the differing keys (likely a measured `width`) say what would have to be normalized.

## Findings from step 1

On a `dev_stage` server of `c6a37c6269`, 1280x900 unless stated, `asthma/?id=2380`:

- **Bar's reopened spec is identical** to the drawn one (28,917 bytes both), so a spec-keyed skip
  would fire for bar today `[spec-identity.out]`.
- **Trend's and correlate's are not.** Opened beside the bar pane the spec has `width: 385` and a
  wrapped title; opened from the closed state, `width: "container"` and an unwrapped title. The
  final SVG is 385px either way, because the later resize recovers it `[width-state.out]`.
- ~~Indicator 2376's trend opened from the closed state draws an SVG 0px wide.~~ **Retracted:
  a probe artifact.** 2376 is citywide-only and loads with its trend pane already open
  (`overlay=trend`), so the probe's "from closed" click closed the pane and it measured the
  hidden chart `[diag-2376-load.out]`. Separately, 2380's trend title at 1024px from closed ended
  exactly at the SVG edge (907 = 907) against 856 beside bar, which that probe could not call
  clipped or not `[title-clip.out]`.
- **Tried and reverted:** `getChartContainerWidth` revealing every hidden ancestor, not only the
  pane. 2376 still drew 0px, trend still measured 0, and correlate measured 280 instead of 385
  `[title-clip-after.out, width-state-after.out]`. So the hidden `#v-pills-tabContent` is not the
  whole cause.
- **Cause of the width difference, observed:** at the moment `vegaEmbed` is called for a chart
  opened from the closed state, `.de-tabs` is 72px with no `.has-open-panel` and
  `#v-pills-tabContent` is `display: none`; beside bar, 486px with the class
  `[diag-embed-state.out]`. At 960px and wider `.de-tabs:not(.has-open-panel)` is
  `width: 72px !important` (`assets/scss/_de-custom.scss`), and the class is added by a
  `MutationObserver` callback in `de-tab-content.js` that runs after the click handler.
  Measuring from the closed state with the hidden ancestors revealed **and** the class added
  matched the open width in 9 of 9 cells (bar, trend, correlate x 1280, 1024, 375px: 385, 287,
  341); revealing the pane alone read 0 in all 9 `[diag-measure.out]`.

## Decisions

Chris, 2026-12-18: diagnose first, then fix all three views (not bar alone, not findings only).

- **Fix the measurement at its source**, in `getChartContainerWidth`: reveal every hidden
  ancestor and give `.de-tabs` its open class for the measurement, restored in the same task.
  Side effect: revealing `#v-pills-tabContent` changes its `style`, which `de-tab-content.js`'s
  observer watches, so it recomputes `.has-open-panel` once more afterwards from the final state.
- **Key the reuse on the spec** (`embedChart` in `global.js`), used by bar, trend, correlate and
  disparities; `print.js`'s preview keeps calling `vegaEmbed`. All four renderers put their data
  rows inline (`"values"`), so the spec carries everything the chart draws.
- **Bar skips its listener setup on a reuse** (`result.reused`), which would double its
  `mouseover`/`mouseout`/`click` listeners. Correlate's and disparities' post-embed fitting and
  resizing is repeatable and runs either way.
- **Correlate no longer clears `#links` before embedding**: that clear deleted the chart a reuse
  keeps, and vega-embed 6.29.0 clears its target itself (`node_modules/vega-embed/build/vega-embed.js:4712`,
  `element.innerHTML = ''`). Nothing in `renderCorrelate` returns between the old clear and the
  embed.

## Steps

| # | Step | Commit | Status | Proof that ran |
|---|---|---|---|---|
| 1 | Do reopened specs equal the drawn ones? | *no commit*: probe runs | **DONE 2026-12-18** | Bar yes, trend and correlate no; see Findings |
| 2 | Measurement fix in `getChartContainerWidth`; `embedChart`; four renderers routed through it; correlate's clear removed | `832b2d444b` | **DONE 2026-12-18** | step 3 |
| 3 | Verify: reopen skips; any changed input re-embeds; lint, smoke, de-characterization | *no commit*: checks of step 2 | **DONE 2026-12-18** | Measurement fix alone: open and reopen specs byte-identical for bar (28,748), trend (46,428), correlate (37,344), all width 385 (`width-state-2a.out`). `verify-reuse.mjs` at 1280px: 0 embeds on reopen for all three, a time change while closed (334 -> 298) re-embeds bar once, a resize while closed re-embeds trend at 287px, 3 bar hovers on a reused chart call the map highlight 3 times, no page errors (`verify-fixed.out`); `HEAD`'s five files as control: 1 embed on every reopen (`verify-control.out`). At 375px with CPU 6x, reopen-only, fixed / control / fixed: frames painted in the second after a reopen 44-51 / 21-37 / 47-51, longest frame gap 170-298 / 313-523 / 175-243ms (`throttle-*.out`). **Not reproduced in either arm:** an empty chart area. The empty-frame test counts axes as drawn, and `distinctSvgs` read 1 in the control though it re-embedded, so neither settles it. `npm run lint` exit 0; `de-characterization --check` PASSED (staging). Smoke curated: 1 then 4 failures fixed, 8 with `HEAD`'s files; no failing page loads a changed file (0 references each, 5 on the asthma page); the 5 explorer pages passed in all three runs (`smoke*.out`). Disparities (Chris asked, 2026-12-18), `verify-disparities.mjs` on 2380 (2 correlates, 1 disparity), fixed / `HEAD` control: reopen from closed 0 / 1 new embeds; correlate -> disparities -> correlate +1, +1 / +2, +1 (`HEAD` renders correlate twice on that switch, not traced); exactly 1 svg in `#links` after every switch in both; time change while closed (334 -> 298) then reopen 0 / 1, the disparities spec being independent of the time dropdown (its periods come from its rows, `disparities.js` `TimePeriod_1`/`_2`); no page errors (`disparities-fixed.out`, `disparities-control.out`) |
| 4 | Close N-114 and R20 in the audit | the audit commit after `832b2d444b`: `git log --oneline 832b2d444b.. -- documents/site-wide-audit-2026-10.md` | **DONE 2026-12-18** | This branch's copy (without R22's closure, #1606 unmerged) recounted to its own table first (OPEN 0/27/139/5 = 171, FIXED 324, 540 rows), then OPEN 0/26/139/5 = 170, FIXED 325 on the edit; batch check 26 ids equal to the OPEN P1/P2 set, R20 0/0 at the foot. `git diff --numstat` 7/7. **Whichever of #1606 and this PR merges second conflicts on the count table, the Summary paragraph, the Roadmap total and the closed-batch rows: resolve by recounting the merged file (expected OPEN P2 25, FIXED 326)** Resolved 2026-12-18 in the merge of `production` @ `02737f253f` (#1606, R22) into this branch: production's copy taken whole, which recounted to its own table (170 / 325), and R20's closure re-applied on it: OPEN 0/25/139/5 = 169, FIXED 326, batch check 25 ids, 7/7 lines against production |
| 5 | PR into `production` | | Not started | |

Output files go under the git-ignored `scripts/.sc-rebaseline/r20-chart-reuse/`.

## Next command

```bash
git push -u origin feature-audit-r20-chart-reuse
gh pr create --base production --head feature-audit-r20-chart-reuse
```

Then watch the PR's runs: `gh run list --commit $(git rev-parse HEAD)` and `gh run watch <id>
--exit-status` for each.
