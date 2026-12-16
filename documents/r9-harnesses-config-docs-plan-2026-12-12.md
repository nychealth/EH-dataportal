# R9: Harnesses, build config and docs (2026-12-12)

All five rows of batch R9 in `documents/site-wide-audit-2026-10.md` (Roadmap), all P2, on branch
`feature-audit-r9-harnesses-config-docs`, cut from the local `production` at `e29e155b7a`. This
document is the plan and the ledger. A row is closed in the audit only once its proof has run.

**Status 2026-12-12: all steps done, R9 closed. Work commits `700e37862a`..`76470b7f6e` on `feature-audit-r9-harnesses-config-docs`, cut from `e29e155b7a`. Next: push and open a PR into `production`.**

## What the rows found, re-checked on `e29e155b7a` (2026-12-12)

- **N-001:** smoke's curated `PAGES` lists `data-features/asthma-syndrome/`
  (`scripts/smoke-pages.mjs`, `PAGES`), whose `index.md` is `draft: true`, so it is a 404 in every
  environment. `visit()` discards the `page.goto` response, so the entry checks the 404 page and
  passes. That page is the only content using `layout: asthma-syndrome`, so the layout is served
  nowhere and there is no other page to point the entry at.
- **A-062:** the `KNOWN_NOISE` entry `/favicon|Failed to load resource|net::ERR/i` swallows the
  console line that names a blocked script, leaving only a downstream `X is not defined`.
- **N-021:** `npm run docs-check` exits 1 in a tree with no `docs/` or `resources/_gen/`, because
  `CLAUDE.md` cites both and `collectPathClaims` results are tested with `existsSync`.
- **A-123:** `readme-development.md` ("simply enter the command `hugo`") documents a bare build.
  That is Hugo's `production` environment, which `head.html` gives `noindex` and the dev GA
  property; only `prod_prod` gets the live tags.
- **A-087:** `maxAge = -1` remains in `config/_default/config.toml` (used by no environment, since
  all eight override it) and `config/prod_stage/config.toml`, set when that environment was created
  (`4ad38eb499`, 2023-12-01). Its siblings went to `0` in `3228dee3e5`, `77499c3896` and
  `c85bb40e6a`. No workflow builds `prod_stage` (`grep -rl prod_stage .github/workflows/` is empty).

## Decisions (Chris, 2026-12-12)

- **A-123: fix the readme, not `head.html`.** Treating `production` like `prod_prod` was rejected:
  a bare local build would then carry the live GA id and be indexable if served. Closing it as
  documented was also offered and not chosen.
- **A-087: `maxAge = 0` in both `_default` and `prod_stage`.** The forever cache was not intended.
- **N-001: drop the entry, and fail a page whose own navigation answers 4xx/5xx**, so the next
  draft or renamed page cannot pass the same way.
- **A-062: fail a page when a same-origin script or stylesheet answers >= 400 or fails, naming the
  URL.** The broad entry stays for favicons and third-party noise. The new error text goes through
  `capture()`, so the conditional Pagefind entry still applies when the index is absent.

## Steps

| # | Step | Commit | Status | Proof that ran |
|---|---|---|---|---|
| 1 | N-021: `docs-check` skips path claims under `docs/` and `resources/_gen/` (`GENERATED_ROOTS`) | `feature-audit-r9-harnesses-config-docs @ 700e37862a` | **DONE 2026-12-12** | `[verified 2026-12-12: detached worktree of e29e155b7a at C:/temp/r9-wt, no docs/ or resources/_gen/: node scripts/docs-check.mjs exit 1 naming exactly those two paths; with the edited script exit 0; control, a backticked scripts/no-such-file-r9.mjs appended to that worktree's CLAUDE.md, exit 1 naming it; main tree exit 0]` |
| 2 | A-123: readme names `prod_prod` for the build and says why a bare `hugo` is wrong | `feature-audit-r9-harnesses-config-docs @ 95722928dd` | **DONE 2026-12-12** | `[verified 2026-12-12: npx hugo config (0.147.3) with no -e prints environment = 'production'; head.html gives every environment but prod_prod "noindex, nofollow" and G-PB98MPZ31B]`. Same edit corrects the readme's dev URL from `/EH-dataportal` to `/dev-prod/`, the `baseURL` path in `config/development/config.toml`; no audit row tracked it |
| 3 | A-087: `maxAge = 0` in `_default` and `prod_stage` | `feature-audit-r9-harnesses-config-docs @ 5881d02e32` | **DONE 2026-12-12** | `[verified 2026-12-12: grep -rn maxAge config/ shows 0 in all nine files; npx hugo config -e prod_stage printed maxage = -1 before and now prints the same [caches.getresource] block as -e development]` |
| 4 | N-001: drop the draft `PAGES` entry; `visit()` fails a page whose navigation answers >= 400 | `feature-audit-r9-harnesses-config-docs @ 76470b7f6e` | **DONE 2026-12-12** | see step 5's control run; `npm run smoke` 43 pages clean on a dev_stage server. CLAUDE.md's two "44" counts are now 43 |
| 5 | A-062: `visit()` fails a same-origin script/stylesheet that answers >= 400 or fails, naming the URL | `feature-audit-r9-harnesses-config-docs @ 76470b7f6e` | **DONE 2026-12-12** | `[verified 2026-12-12, dev_stage server: a copy of smoke-pages.mjs with PAGES = home, the draft page, about/, the home page's jQuery fulfilled 404 and its site stylesheets aborted: home failed naming jQuery once and all 3 stylesheets, the draft page failed "page responded 404", about/ passed]`. The first control run named jQuery but none of the stylesheets: the message carried `net::ERR_FAILED`, which the broad `net::ERR` entry swallowed, so the `net::` prefix is now dropped. The second run showed jQuery twice (Chrome fires `requestfailed` after the 404 response), so a request reported by status is skipped in `requestfailed` |
| 6a | Full sweep with steps 4-5 on an isolated prod_prod server | *no commit*: a sweep, no change | **DONE 2026-12-12** | `[verified 2026-12-12, npm run smoke:prod_prod on the tree the four work commits hold: 1109 pages clean (846 enumerated + explorer indicators), 0 failures, Pagefind served]`. The zero has power: the isolated server is `hugo server` (`scripts/isolated-server.mjs`), which served dev_stage's assets from localhost although its `baseURL` is gcappbesp307, so page and asset hosts match and the new checks can fire |
| 6b | Close A-062, A-087, A-123, N-001, N-021 in the audit (row, count table, Summary paragraph, Roadmap total, R9's batch row) | `git log -1 -- documents/site-wide-audit-2026-10.md` | **DONE 2026-12-12** | `[verified 2026-12-12: the recount script in the project-audit-recount-method memory reproduced the previous table (180 OPEN, 315 FIXED, 540 rows) and batch check (36 ids) first, then read 175 OPEN, 320 FIXED, 540 rows; batch check 31 ids, 31 unique, 31 OPEN P1/P2, every batch OK, order holds]` |

Planned proofs for 4 and 5 were "smoke on a nonexistent path" and "a template whose script `src`
is broken". What ran instead was a temporary copy of `smoke-pages.mjs` with its route handler
patched, which tests both arms in one run without editing a template. `npm run lint` does not
cover `scripts/`, so `node --check` stood in for it. Not yet re-stamped: CLAUDE.md's `docs-check
verified` line. Only the lines this branch edited were re-read, which does not support a
whole-file stamp.

## Next command

```bash
git switch feature-audit-r9-harnesses-config-docs
git log --oneline e29e155b7a..HEAD                                   # 4 work commits + the ledger/audit commit
git push -u origin feature-audit-r9-harnesses-config-docs
gh pr create --base production --head feature-audit-r9-harnesses-config-docs
gh run list --commit $(git rev-parse HEAD)                           # full hash; watch smoke and characterization
```
