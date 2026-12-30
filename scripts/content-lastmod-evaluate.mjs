// Scores the "Last updated" classifier against hand labels, so a change to its rules can be
// judged by more than the one commit it was written for. Runs scripts/content-lastmod.mjs with
// --no-overrides --report, then compares each labelled commit's verdict with its label: a commit
// counts if any of its file changes counts.
//
// Run: node scripts/content-lastmod-evaluate.mjs            agreement, and every disagreement
//
// Measured 2026-12-08 with the rules as committed: 210 of 226 agree (142/151 maintenance
// skipped, 68/75 content counted). Labels: scripts/content-lastmod-labels.txt.
//
// The run rewrites data/generated/content_lastmod.json without overrides; run `npm run lastmod`
// afterwards to restore the real dates.

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");


// ------------------------------------------------------------------
// labels and verdicts
// ------------------------------------------------------------------

const labels = new Map();

for (const line of readFileSync(join(REPO_ROOT, "scripts", "content-lastmod-labels.txt"), "utf8").split(/\r?\n/)) {
    const match = line.replace(/#.*/, "").trim().match(/^(content|maintenance)\s+([0-9a-f]{40})$/);

    if (match) {
        labels.set(match[2], match[1]);
    }
}

const workDir = mkdtempSync(join(tmpdir(), "content-lastmod-eval-"));
const reportFile = join(workDir, "report.json");

execFileSync(process.execPath, [join(REPO_ROOT, "scripts", "content-lastmod.mjs"), "--no-overrides", "--report", reportFile], { stdio: "inherit" });

const report = JSON.parse(readFileSync(reportFile, "utf8"));

rmSync(workDir, { recursive: true, force: true });


// ------------------------------------------------------------------
// score: per labelled commit, counted if any of its changes counted
// ------------------------------------------------------------------

const byCommit = new Map();

for (const change of report) {
    if (labels.has(change.hash)) {
        (byCommit.get(change.hash) ?? byCommit.set(change.hash, []).get(change.hash)).push(change);
    }
}

const tally = { content: { counted: 0, total: 0 }, maintenance: { counted: 0, total: 0 } };
const disagreements = [];

for (const [hash, changes] of byCommit) {
    const label = labels.get(hash);
    const counted = changes.some((change) => change.counted);

    tally[label].total++;
    tally[label].counted += counted ? 1 : 0;

    if (counted !== (label === "content")) {
        const why = changes
            .filter((change) => change.counted === counted)
            .slice(0, 2)
            .map((change) => `${change.path} (${change.reason})`)
            .join("; ");

        disagreements.push(`${counted ? "false update" : "missed update"}  ${hash.slice(0, 10)}  ${why}`);
    }
}

const total = tally.content.total + tally.maintenance.total;
const agreed = tally.content.counted + (tally.maintenance.total - tally.maintenance.counted);

console.log(`\nagree ${agreed}/${total} (${(100 * agreed / total).toFixed(1)}%): `
    + `maintenance skipped ${tally.maintenance.total - tally.maintenance.counted}/${tally.maintenance.total}, `
    + `content counted ${tally.content.counted}/${tally.content.total}`);

if (labels.size > total) {
    console.log(`${labels.size - total} labelled commits touch no current page and were not scored`);
}

disagreements.sort().forEach((line) => console.log(`  ${line}`));
