# How "Last updated" dates are decided

Data stories, and data features whose layout shows "Published on", also show a "Last updated" date once their content changes after publication. Nobody types it: before each build, `scripts/content-lastmod.mjs` reads the git history of each page's folder and dates its latest change a reader would notice. The rules are in `scripts/content-lastmod-classify.mjs`.

## The date

- **It is the day the change reached `production`**, which for a pull request is the day it merged, not the day the commit was written.
- **Edits made before a page was first published don't count**, so a new page shows no "Last updated" date until it is next changed.
- **A `lastmod:` in the page's front matter wins** when it is a later day than `date`.

## What counts

Each changed file in the page's folder is compared with its previous version.

| Change | Updates the date? |
|---|---|
| Text: 3 or more words added, removed or changed | Yes |
| Text: a 1–2 word fix, spacing, punctuation, capitalization | No |
| Any number in the text | Yes |
| A chart or embedded table (Datawrapper, Vega, iframe) added, removed or swapped | Yes |
| An image added, removed or swapped, banner included | Yes |
| An image renamed or re-encoded, or replaced under the same filename | No |
| A link pointed somewhere else, including a broken link fixed | Yes |
| A link rewritten to reach the same page (`../x/` to `{{< relURL >}}x/`, `http` to `https`) | No |
| A "data updated" notice added, removed or re-pointed | Yes |
| A data file's values (CSV, TSV, GeoJSON, TopoJSON) | Yes |
| A data file's formatting only | No |
| A PDF, spreadsheet or audio file | Yes |
| Alt text, screen-reader-only (`sr-only`) text, markup, attributes | No |
| JS or CSS | No |
| Front matter, except `aboutTheData` and the NYCCAS pollutant summaries | No |
| A file moved to another folder | No |

Checked 2026-12-08 against 226 past commits labelled by hand: it agreed on 210. Most of the commits it gets wrong are real updates made only in JS.

## When it gets one wrong

- **For a new change**, put `[no-lastmod]` in the commit message to skip it, or `[lastmod]` to count it. In a PR title, the marker applies to everything the PR merges. Use `[no-lastmod]` on a sweep that fixes links across many pages if those pages shouldn't read as updated, and `[lastmod]` on a real update made only in JS or in an image replaced under the same filename.
- **For a commit already merged**, add `skip <hash>` or `count <hash>` to `.lastmod-overrides`.
- **To set the date yourself**, add `lastmod:` to the page's front matter.

## Checking a date

- `npm run lastmod:report` writes the dates to `data/generated/content_lastmod.json` and every change's verdict to `data/generated/content_lastmod_report.json`. Both are gitignored. A page's entry in the first file names the commit that set its date, and that commit's entries in the second give the reason.
- `npm run lastmod` and then `hugo serve` shows the dates locally.
- After changing a rule, run `node scripts/content-lastmod-evaluate.mjs` to re-score it against the hand labels in `scripts/content-lastmod-labels.txt`, then `npm run lastmod` to restore the real dates.

Builds and setup are covered in readme-development.md, under "Last updated" dates.
