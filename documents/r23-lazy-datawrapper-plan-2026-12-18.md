# R23 / N-125: load Datawrapper charts as they near the viewport (2026-12-18)

Row N-125 of batch R23 in `documents/site-wide-audit-2026-10.md`: pages with many Datawrapper
charts block the main thread at load (lab, 4x CPU: heat-report 16346ms total blocking time,
housing-creates-health 4586ms, rat-report 3189ms). Branch `feature-audit-r23-lazy-datawrapper`,
cut from the local `production` at `02737f253f`. This document is the plan and the ledger.

**Status as of 2026-12-19: steps 1-6 done on `feature-audit-r23-lazy-datawrapper` (`4e8886cde1`..`e43d055884`, then the audit closure); the PR is next.**

## What is on this tree

- **Script embeds.** 172 `datawrapper.dwcdn.net/<id>/embed.js` script tags in 44 content files,
  plus 2 placeholders already deferred in `vectorborne-diseases-and-health` (174 URLs). Two forms:
  Datawrapper's current snippet (`data-target="#datawrapper-vis-<id>"`, container
  `id="datawrapper-vis-<id>"`) and an older `embed.js?v=N` with no `data-target` and a container
  with no id. 4 more script tags sit in `data-features/` templates (not swept). The question put to
  Chris said 49 files; that grep also counted `themes/`.
- **Iframes.** 218 Datawrapper `<iframe>` tags in content, 18 of them split across lines (counted
  as whole tags, not lines): 26 already deferred by `data-lazy-src`, 67 inside an `sr-only` block (a
  chart's table version for screen readers), 125 eager. The question put to Chris said 180, from a
  line grep. The `datawrapper` shortcode is used 45 times in 17 files. **The audit row's "Housing's
  remainder is its 8 `datawrapper` shortcode iframes" is wrong about the source:** they are raw
  iframes in the page's markdown.
- `assets/js/data-stories/lazy-tab-embeds.js` already deferred embeds in hidden Bootstrap tabs:
  a container carrying `data-lazy-embed-src` got its `<script>` appended on `shown.bs.tab`. Four
  stories used it; only `data-stories/single.html` and `flexible.html` loaded it.
- How `embed.js` finds its container (both forms, fetched 2026-12-18 into
  `scripts/.sc-rebaseline/r23-lazy-datawrapper/fetched/`): `t.script = document.currentScript`; the
  current form looks up `data-target` and falls back to inserting a div before the script; the old
  form ignores `data-target` and always inserts before the script. Both render in-page as a web
  component when `customElements` and `ResizeObserver` exist, so the cost is on the page's main
  thread in a visitor's browser too, not only headless.

## Decisions

Chris, 2026-12-18:

- **Sweep every content file's script embeds**, not only the three measured pages. Rejected: the
  three pages only, and the shortcode change alone.
- **Content edit, the site's existing pattern** (`data-lazy-embed-src` on the container), not a
  build-time rewrite: `.Content` is rendered at 86 places in 47 templates, so no one place sees all
  of it. A snippet an editor pastes later stays eager; it still works.
- **Add `loading="lazy"` to every eager raw Datawrapper iframe in content.** Rejected: housing's 8
  only, and leaving the iframes.

Mine, to be confirmed in the PR:

- The loader moves to `assets/js/lazy-embeds.js` (it is no longer tab- or story-specific) and loads
  once from `partials/js_bottom.html` on every page; the two story includes go.
- `data-target` is set only when the container has an id (`#` alone is an invalid selector).
- **The 67 `sr-only` iframes stay eager.** A clipped 1px box never nears the viewport, so a lazy one
  never loads, which would take the table away from screen-reader users on 67 charts. First found
  by the browser: with them lazy, 5 of housing-creates-health's 8 iframes never loaded, not even
  scrolled into view. They are much of what is left on housing (head 2.7s, against 0.7s with them
  lazy) and violence; deferring them some other way is a follow-up.

Chris, 2026-12-19:

- **Accepted: a print taken before scrolling has no charts the reader has not reached.** heat-report
  at 6s after load: 0 script charts rendered on this branch, 8 on `production` (`print.out`). No
  page touched has its own print button (grep of the 72 changed files). Rejected: a `beforeprint`
  loader, which would not help the first print, since Datawrapper draws after the print snapshot
  (reasoned from how it renders, not tested). The PR notes it.

## Steps

| # | Step | Commit | Status | Proof that ran |
|---|---|---|---|---|
| 1 | Read both `embed.js` forms; decide the loader's contract | *no commit*: a reading | **DONE 2026-12-18** | The paragraph above |
| 2 | Baseline blocking time with `production`'s files | *no commit*: measured together with step 5 | **DONE 2026-12-19** | Interleaved in step 5's A/B instead of a separate before-run, so cache warmth and network drift cannot favour one tree |
| 3 | Loader: rename, IntersectionObserver beside the tab handler, `data-target` guard, include from `js_bottom.html`; shortcode iframe `loading="lazy"` | `4e8886cde1` | **DONE 2026-12-19** | Saved as `code.patch`. Served page carries `lazy-embeds.<hash>.js`; base does not |
| 4a | Sweep script embeds (`sweep.py`) | `230eb1f858` | **DONE 2026-12-19** | 174 URLs, 172 swapped, 0 script tags left; 44 files, +172 -172. Each file reversed to `HEAD`'s bytes, 44 of 44; control, one extra byte in rat-report, read 43 of 44. Saved as `content.patch` |
| 4b | Sweep raw iframes (`iframe_sweep.py`), skipping `sr-only` | `e43d055884` | **DONE 2026-12-19** | 218 tags: 67 sr-only, 26 data-lazy-src, 125 swept, 38 files. Reversal against a snapshot taken before it (`pre-iframe/`): 385 of 385 identical; control, one extra byte in housing-creates-health, read 1 differing. The sr-only set comes from a div-stack scan (`sronly_scan.py`) that matched the browser's `.closest(".sr-only")` on all 52 changed pages, 67 = 67, 0 mismatches; a first text pattern caught 65 and missed 4 (housing 3, redlining 1), found by the browser. Content total now 72 files, +297 -297 by `git diff --numstat` (172 + 125; an earlier +299 here was misread), byte-identical to `content-both.patch` |
| 5 | Verify | *no commit*: checks | **DONE 2026-12-19** (print: accepted, Decisions) | **Blocking time** (`r23-probe.mjs`, 412x823, 4x CPU, 6s after load, base `sc-base` worktree at `02737f253f` on :8091 against this tree on :8080, both `dev_stage`, interleaved twice; `probe-final.out`): heat-report 17666/17414 → 158/126ms; rat-report 2731/4146 → 129/146; housing-creates-health 4213/4362 → 2673/2696; violence 7377/7714 → 6646/6525. **After a full scroll**, head renders the same number of script charts as base on every page measured (8, 9, 2, 5). **Every changed page** (`site-probe.mjs`, 52 pages, all 200): nothing unloaded except behind a `display:none` toggle (6 iframes, 58 placeholders) or a closed tab (2) (`site-head-2.out`). **Reveal** by the page's own control (`reveal-probe.mjs`, `iframe-reveal.mjs`): rat-report table, housing-creates-health borough (an old `?v=3` embed), heat-report second map and vectorborne's tab render on head in 279-347ms; housing's income-level iframes load in 145-163ms; no console errors. **Smoke** curated 43/43 against :8080 (`smoke.out`). **docs-check** passed. Not run: site characterization (CI runs it on the PR) |
| 6 | Close N-125 in the audit; PR into `production` | the commit after `e43d055884` | **DONE 2026-12-19** for the audit; PR not opened at the time of writing (`gh pr list --head feature-audit-r23-lazy-datawrapper`) | Recount of the parent tree (`02737f253f`) reproduced its table first: OPEN 0/26/139/5 = 170, FIXED 325, 540 rows. After: OPEN 0/25/139/5 = 169, FIXED 326, 540. Batch check: R23 0/2 OK, 25 open P1/P2 ids, none missing or extra, order kept (`close_n125.py`). Staged sweeps re-checked before committing: the embed commit byte-identical to `content.patch`; the iframe commit's 125 removed and 125 added lines identical once `loading="lazy"` is removed, with a one-byte control |

Output files go under the git-ignored `scripts/.sc-rebaseline/r23-lazy-datawrapper/`.

## Next command

Push and open a PR into `production`, with Chris's approval:

```
git push -u origin feature-audit-r23-lazy-datawrapper
gh pr create --base production --head feature-audit-r23-lazy-datawrapper
```

The PR notes the accepted print behaviour (Decisions). Then watch both CI runs and stop the :8080 dev server this work started.
