# R22: Explorer deep-link pane (2026-12-18)

Batch R22 of `documents/site-wide-audit-2026-10.md` (Roadmap): one P2 row, N-123, on branch
`feature-audit-r22-deeplink-pane`, cut from the local `production` at `65d417cec7`. This document
is the plan and the ledger. N-123 is closed in the audit only once its proof has run.

**Status as of 2026-12-18: steps 1-4 done on `feature-audit-r22-deeplink-pane` (fix
`451a03a347`); step 5, the PR, not started.**

## Cause

`showOverlayTab` (`assets/js/data-explorer/measures.js`) opens the pane for `DE.state.overlay`
with `$(target).tab('show')`, Bootstrap's jQuery plugin. `bootstrap.bundle` loads from
`themes/dohmh/layouts/partials/js_bottom.html`, after the explorer bundle in `<main>`, so when the
indicator data resolves while the parser is still waiting on Bootstrap, `$.fn.tab` is undefined and
the call throws. The throw also aborts the caller before `renderCurrentView`, which is why the
audit's probe read `drawn: 0` as well as no active pane.

## Decisions

- **Activate the tab and pane by hand in `showOverlayTab`**, not through Bootstrap. The function
  already clears the active state by hand (`resetOverlayTabState`), so setting it is the other half
  of the same code. Nothing depends on the events `tab('show')` triggers: the only `bs.tab`
  listeners in `assets/js/data-explorer/` are native `addEventListener` calls (`bar.js`,
  `de-tab-content.js`), which Bootstrap 4's jQuery-triggered events never reach (audit N-115)
  `[2026-12-18: grep for "bs.tab" and ".tab(" over the directory]`. Later clicks still go through
  Bootstrap's data-api handler, which finds the active link by its `.active` class.
- One visible difference: a pane opened by `showOverlayTab` (deep link, Back/Forward) appears
  without Bootstrap's 150ms `.fade` transition, since `active` and `show` are added together.
  Clicks still fade.
- Rejected: moving Bootstrap's tag above `<main>`. That changes the load order of every page on
  the site to fix one function's dependency, and puts a blocking script ahead of the content.

## Predictions (written before step 1 ran)

Probe: `scripts/.sc-rebaseline/r22-deeplink-pane/probe.mjs <base-url>`, Bootstrap's response
delayed per arm, `data-explorer/asthma/?id=2380`.

- Before the fix: the delayed `bar`, `table`, `trend` arms end with no active pane and
  `drawn: 0`, as in the audit; the control opens `bar`; the delayed no-overlay arm stays closed.
  A console error naming `tab` appears in each delayed overlay arm.
- After the fix: every delayed overlay arm has exactly one active pane, the matching tab, and
  `drawn > 0`; no console error naming `tab`; the control and no-overlay arms unchanged. Clicking
  a second tab afterwards leaves exactly one active pane, the clicked one.
- No power: if the delayed arms do **not** fail before the fix, the probe is not reproducing the
  race and the after-fix pass means nothing.

## Steps

| # | Step | Commit | Status | Proof that ran |
|---|---|---|---|---|
| 1 | Reproduce on this tree, with click-recovery arms | *no commit*: a probe run | **DONE 2026-12-18** | `probe.mjs` on a `dev_stage` server of `65d417cec7`, `measures.ec066977f9813893.js`. Bootstrap delayed 10s: `bar`, `map`, `table`, `trend` each ended 2px high, no active pane, `drawn: 0`, URL never filled past `?id=2380&overlay=…`, console `TypeError: $(...).tab is not a function at showOverlayTab`; also `trend` at 3s. Controls and the delayed no-overlay arm normal. Clicking the tab afterwards opens the pane, but `bar` then shows 645px and `drawn: 0` against the control's 702px and 1. **Correction to the prescribed probe:** at the audit's 3s delay only `trend` failed on this server (1 of 4 arms), too weak a reproduction to prove a fix, so the delay is 10s. `before.out` |
| 2 | Hand-activate tab and pane in `showOverlayTab` | `451a03a347` | **DONE 2026-12-18** | step 3 |
| 3 | Probe after the fix; lint; curated smoke; `de-characterization --check`; Back/Forward | *no commit*: checks of step 2 | **DONE 2026-12-18** | `measures.afdde05e1636477b.js` served. `probe.mjs`: every delayed overlay arm matches its control (702/772/771px, matching tab `aria-selected=true`, `drawn` 1 or 74, full URL), no `tab` error; a second click leaves one active pane (`after.out`). `npm run lint` exit 0. Smoke curated, run fixed / unfixed / fixed: 4 of 43 failed (`Failed to fetch` x3, `cold` `$ is not defined`), then 43/43 with `measures.js` at `HEAD`, then 43/43 fixed; none of the four pages references `data-explorer/measures.` (`smoke.out`, `smoke-control.out`, `smoke-2.out`). `de-characterization.mjs --check` PASSED against the staging baseline (`de-char.out`). `popstate.mjs`: bar → trend → table, Back, Back, Forward each end on the one expected pane, drawn (`popstate.out`) |
| 4 | Close N-123 and R22 in the audit (five places, per its Summary) | the audit commit after `451a03a347`: `git log --oneline 451a03a347.. -- documents/site-wide-audit-2026-10.md` | **DONE 2026-12-18** | Recount of every `A-`/`N-` row's Status and Priority reproduced `HEAD`'s table first (OPEN 0/27/139/5 = 171, FIXED 324, 540 rows), then read OPEN 0/26/139/5 = 170, FIXED 325, 540 rows on the edit; the Roadmap batch check: 26 ids, unique, equal to the OPEN P1/P2 set, R22 0/0 at the foot, order holds. `git diff --numstat`: 7/7 lines |
| 5 | PR into `production` | | Not started | |

Output files are under the git-ignored `scripts/.sc-rebaseline/r22-deeplink-pane/`.

## Next command

```bash
git push -u origin feature-audit-r22-deeplink-pane
gh pr create --base production --head feature-audit-r22-deeplink-pane
```

Then watch the PR's runs: `gh run list --commit $(git rev-parse HEAD)` and `gh run watch <id>
--exit-status` for each.
