# R23: the explorer table view's long task (audit N-126)

Status as of 2026-12-19: steps 1-6 done on `feature-audit-r23-explorer-table`, cut from local `production` @ `02737f253f`; the fix is `4ffc19c916`. Next: push and open a PR into `production`.

Audit row: N-126 in `documents/site-wide-audit-2026-10.md`. Opening the explorer's table view runs one long main-thread task, 1.7s on `asthma/?id=2380&overlay=table` and about 3s on `air-quality/?id=2023` at 4x CPU throttle. `renderTable` in `assets/js/data-explorer/table.js` writes every held row (every time period and geography) into the page, then DataTables reads and sorts them, and shows about 65. The other two R23 rows are separate: N-125 is PR #1610, and N-127 is not started.

Scripts and outputs live in the git-ignored `scripts/.sc-rebaseline/r23-explorer-table/`. The 2026-11-14 probe this starts from is `scripts/.sc-rebaseline/audit-fable-2026-11-14/table-probe.mjs`. All measurements ran on two isolated prod_prod servers held open by `serve.mjs`: production from the `%TEMP%/sc-base` worktree at `02737f253f` on :8091, this branch on :8090.

## Steps

| # | Step | Commit | Status | Proof that ran |
|---|---|---|---|---|
| 1 | Split the long task into its phases on 2380 and 2023 | *no commit*, measurement | **DONE 2026-12-19** | `phase-probe.mjs` (`phase-base.out`), 3 runs each, 412px, 4x CPU: DataTables init is ~90% (1414-1504ms of 1569-1676 on 2380, 2353-2472 of 2638-2756 on 2023); the Arquero pivot 46-66ms, the HTML write 106-241, the group-row draw callback 8-15. `profile-probe.mjs` (`profile-base-2023b.out`): 1080ms under DataTables' `_fnBrowserDetect` (minified `tt`), which reads layout; naturalSort ~460ms. `forced-probe.mjs` (`forced.out`): a forced layout read just before init took 1044-1050ms on 2023 and 596-769 on 2380, and init shrank by the same: the first DataTables init on a page lays out every held row |
| 2 | Choose the fix | *no commit* | **DONE 2026-12-19** | see Decisions |
| 3 | Build it in `table.js` | `4ffc19c916` | **DONE 2026-12-19** | header-only `toHTML({ limit: 0 })`; rows to DataTables as `data` with `deferRender`; `dt-body-right` on the measure columns; `natural` on column 0 and 8 onward; `num` on 3-5 with `-` sorting last |
| 4 | Verify output, interactions and time | `4ffc19c916` (proofs ran on its working tree; only a comment re-wrap followed, lint re-run exit 0, `lint3.out`) | **DONE 2026-12-19** | `compare-probe.mjs` over all 263 explorer indicators, base vs head: held/shown counts, every row's data in applied order, shown rows, rendered tbody text, first-row alignment, CSV export data. Controls first, 5 indicators: base vs base 5/5 same; `PERTURB=1` (one cell-text change, alignment class dropped) 5/5 differing (`compare-ctl-*.out`). Data path alone: 263/263 same (`compare-all.out`). Final code: 263/263 same grouped (`compare-all3-grouped.out`) and 263/263 ungrouped (`compare-all3-ungrouped.out`). `interact-probe.mjs` on 2023, 2380, 2214, 2455 (`interact.out`, `interact2.out`): time tick, column sort, geography tick with the sort kept, Area search, clear, group collapse, expand, downloaded CSV bytes: same at every step, and each step moved the row count. Timing (`timing-final.out`), interleaved base/head x3, 412px, 4x CPU, longest task: 2023 3018-3323 -> 628-829ms; 2380 1774-1815 -> 472-515; 2455 541-546 -> 396-402; 2075 260-266 -> 204-208. After a Table tab click, 1280px, 4x CPU: 2023 1969 -> 889, 2380 1358 -> 685 |
| 5 | Guardrails | `4ffc19c916` | **DONE 2026-12-19** | `npm run lint` exit 0 (`lint.out`). Curated smoke against :8090, 43/43 (`smoke.out`). `node scripts/de-characterization.mjs --check` with `DE_BASE_URL` at :8090 fails on 26 diff lines (legend range, `filterSummary`); the same check at :8091, production, fails with the identical 26 lines (`de-char.out`, `de-char-base.out`): the committed production baseline has drifted from EHDP-data, not this change |
| 6 | Close N-126 in the audit; update the R23 Roadmap row | audit edit only; `git log -1 -- documents/site-wide-audit-2026-10.md` names it | **DONE 2026-12-19** | `python scripts/.sc-rebaseline/r23-explorer-table/close_n126.py documents/site-wide-audit-2026-10.md 4ffc19c916` (`close.out`); `recount.py` OPEN [0, 25, 139, 5] 169, FIXED 326, 540 rows (`recount.out`); `batchcheck.py` R23 0 2 0 2 OK, ordered: True, 25 ids (`batch.out`) |

## Decisions

- **Rows as data with `deferRender`, not a hidden container during init.** Hiding `#summary-table` while DataTables initialises would also skip the forced layout (about 1s of 2.7s on 2023), but it keeps the DOM read-back, the removal of hidden rows and the sort, and it needs a `columns.adjust()` after showing. The data path removes all of those, and the 263-indicator sweep shows the same table either way.
- **Cell text is escaped in `renderTable`, not taken from Arquero.** Arquero's `toHTML` escapes `& < >` and formats numbers with inferred digits through functions it does not export. Every column here holds strings, integers or null, for which `null -> "-"`, the three escapes and a trim reproduce what DataTables read off the DOM; the sweep checks that on every indicator.
- **`natural` stays on the time period.** Column 0 heads every sort, and a label like "Summer 2022" would sort as a string if DataTables detected its type. Keeping it cost about 40ms on 2023 in one run per variant (`natural-on-head.out`: 612ms with it dropped; `natural-col0.out`: 650ms with it kept), and makes the time order unchanged by construction.
- **The numeric helpers sort `-` last.** Limiting `natural` to the visible columns, as the 2026-11-14 note proposed, changed the order of 5 of 263 indicators (`compare-all2-*.out`): DataTables' `num` sort reads `-` as -Infinity, so the National row (no GeoRank) moved above Citywide on 2214 and 2215. A sort-only render maps `-` to Infinity.

## Next command

```
git push -u origin feature-audit-r23-explorer-table
gh pr create --base production --head feature-audit-r23-explorer-table
```

Stop the two servers when measuring is over: the `node serve.mjs` process and its `hugo` children on :8090 and :8091.

Merge note: PR #1610 (N-125) edits the same R23 row, count table, Summary paragraph and Roadmap total, so whichever merges second conflicts in the audit and needs the recount.
