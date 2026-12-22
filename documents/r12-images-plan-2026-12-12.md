# R12 Part B: images (2026-12-12)

Batch R12's image rows in `documents/site-wide-audit-2026-10.md` (Roadmap): N-085, N-092's image
half and N-129, all P2, on branch `feature-audit-r12-images`, cut from the local `production` at
`782127ce4d` (#1602's merge). This document is the plan and the ledger. A row is closed in the
audit only once its proof has run.

**Status 2026-12-12: all 7 steps done on `feature-audit-r12-images`; the work is `3f6defeb19` and `b21f2511a9`.**

## What is already done

- **N-085 is mostly fixed and the row does not say so.** #1578 (`5e7589393e`, merged; plan and
  ledger `documents/body-image-resize-plan-2026-11-15.md`) routed `figure` and markdown images
  through `partials/body-image.html` (resize to 1600 px, `width`, `height`, `loading="lazy"`) and
  shrank or converted to WebP the heavy files behind raw `<img>`. Its final measurement (#1578's PR body): `<img>` bytes 137.9 → 60.4 MB over 886 pages, pages over
  2 MB of images 16 → 4. That ledger's step 6 reads 86.8 MB and 10 pages, an interim before its
  WebP steps 9-10. Converting the 226 raw `<img>` to
  `figure` was rejected there (inline styles `figure` cannot express), so those still carry no
  `loading` or dimensions.

## What the rows found, re-read on `782127ce4d` (2026-12-12)

- **N-092, image half:** `index.html` resizes the hero to `x1600` (1600 px tall) for a 330 px box,
  and the four tool cards to `x1200`.
- **N-129:** listing cards are `<div>`s with an inline `background-image`, resized to `740x` in the
  source format, so no `loading` attribute can reach them. Five templates draw them:
  `data-stories/section.html`, `data-features/section.html`, `key-topics/single.html`,
  `components.html` and `neighborhood-reports/nr-neighborhood-index.html`.

## Decisions (Chris, 2026-12-12)

- **WebP q75** for the images Hugo generates for listing cards and the home page: the trade-off
  accepted for body images on 2026-11-16 (97% support per caniuse, no IE, Safari 14+, no fallback).
  JPEG q75 and keeping source formats were offered.
- **Listing cards become `<img loading="lazy">`** through one partial, `partials/card-image.html`,
  with `object-fit: cover; object-position: left top` reproducing the old background crop (a
  background with no `background-position` is anchored top left). Keeping the divs was offered.
- **Home sizes 1400 / 800 / 400 px** (hero, tool cards, featured thumbnails), each just above the
  largest measured need at 2x. A larger margin for 3x screens was offered.
- **N-085 closes as fixed by #1578**, and the raw `<img>` remainder becomes a new P3 row.

Left as they are: the `overlay_map.png` fallback cards (a static file Hugo cannot convert) and
`data-stories/advanced.html`'s 1920 px story header, which is a page header, not a card.

## Steps

| # | Step | Commit | Status | Proof that ran |
|---|---|---|---|---|
| 1 | Measure rendered box against image pixels and bytes | *no commit*: a measurement | **DONE 2026-12-12** | `[verified 2026-12-12: scripts/.sc-rebaseline/r12-images/probe.mjs on a dev_stage server, 5 pages at 1280x800 dpr1 and 412x915 dpr2; scripts/.sc-rebaseline/r12-images/before.json, before-groups.out]`. Home tool cards 2057 px wide where at most 760 is needed (1.39 MB), hero 3165 for 1306 (0.81 MB), thumbnails 740 for ~250. Listing cards are about right at 740 (mobile 2x needs ~760-810) but 16 of data-features/' 22 are PNG (5.11 MB of 6.40), and every card loads at page load. ImageMagick WebP q75 of the same files kept 12-25% of the bytes (scripts/.sc-rebaseline/r12-images/webp-estimate.out) |
| 2 | Decisions | *no commit* | **DONE 2026-12-12** | above |
| 3 | N-129: `card-image.html`; the 16 card divs in five templates call it | `3f6defeb19` | **DONE 2026-12-12** | 9 in `data-stories/section.html`, 3 `data-features/section.html`, 2 `components.html`, 1 `key-topics/single.html`, 1 `neighborhood-reports/nr-neighborhood-index.html`; one `data-features` card used `.Permalink` (absolute) and now gets `.RelPermalink`, the same path |
| 4 | N-092 images: `index.html` hero `1400x webp q75`, tool cards `800x webp q75`, thumbnails `400x webp q75` | `b21f2511a9` | **DONE 2026-12-12** | one line each, 6 lines changed, no old resize string left |
| 5 | Before/after on the same probe | *no commit*: checks | **DONE 2026-12-12** | `[verified 2026-12-12: image bytes at initial load (no scroll), before -> after: data-stories/ 7.89 -> 1.43 MB desktop, 0.57 mobile; data-features/ 6.40 -> 1.07 / 0.72; home 3.19 -> 0.91; key-topics/airquality/ 1.11 -> 0.84; NR east_harlem 1.12 -> 0.65. Scrolled to the bottom: data-stories/ 2.85, data-features/ 1.36. Card boxes identical in count and size on all 5 pages at both viewports, 72 cards each (scripts/.sc-rebaseline/r12-images/boxes.out). Screenshots of the hero and the first 4 data-features cards, before (stashed tree) and after, side by side: same crop, same size (scripts/.sc-rebaseline/r12-images/side-by-side.png)]` |
| 6 | Full smoke sweep and characterization compare | *no commit*: checks | **DONE 2026-12-12** | `[verified 2026-12-12, the tree the step 3-4 commits hold: npm run smoke:prod_prod 1109 pages clean; npm run characterize:site 54 of 846 pages differ in structure.img only: on all 54 the change in img.total equals the change in img.emptyAlt (one alt="" card image each), and img.zeroSize rises on the 3 tabbed data-stories/ pages (en 78, es 10, zh 10); no other structure field moved (scripts/.sc-rebaseline/r12-images/charsite-diff.out)]`. The zero-size images are cards in hidden tab panes, and they load when shown: at load the visible pane had 12 of 42 loaded and every hidden pane 0; after each of the 8 tabs was shown and scrolled, every pane had all its cards loaded (scripts/.sc-rebaseline/r12-images/tab-probe.mjs, tab-probe.out) |
| 7 | Close N-129 and N-092, close N-085 on #1578, add the raw-`<img>` P3 row | *the audit edit, not a work commit* | **DONE 2026-12-12** | N-140 is the new row. `[verified 2026-12-12: recount.py reproduced HEAD's table (171 OPEN, 324 FIXED, 540 rows) before the edit and reads 169 / 327 / 541 after, matching the edited table; batchcheck.py: R12 0 P1 / 2 P2 matches its ids, batches still ordered, 24 OPEN P1/P2 rows each in one batch. The N-140 count, 226 raw `<img>` in 54 of 385 tracked content .md files, none with loading or both dimensions, from rawimg.py; its control, a multi-line tag with all three attributes, matched all three. Scripts and output: the gitignored scripts/.sc-rebaseline/r12-images/ (close-r12b.py, rawimg.py, rawimg.out)]` |

## Next command

```bash
git push -u origin feature-audit-r12-images
gh pr create --base production --head feature-audit-r12-images
```

Expect the site-characterization report to list the 54 pages of step 6, image fields only.
