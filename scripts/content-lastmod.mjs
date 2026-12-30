// Computes a "Last updated" date for every data story and data feature from git history,
// and writes it to data/generated/content_lastmod.json for the last-updated.html partial.
//
// Why not Hugo's own enableGitInfo: it takes the last commit that touched a file, and most
// of those are maintenance — a WebP conversion, a shortcode rename, keyword casing — which
// would stamp a story "updated" when nothing a reader sees changed. Hugo cannot skip a
// commit; this script can.
//
// The rules, per page (an index*.md in a leaf bundle, or a standalone .md):
//   - A change is any non-merge commit touching the page file, or any file in its bundle.
//   - It counts when a reader would see it: content-lastmod-classify.mjs compares the visible
//     text, charts, images, update notices and link targets of each markdown version, and the
//     values of each data file. Formatting, markup, code and metadata changes do not count.
//     documents/last-updated-dates.md has the full table.
//   - Overrides beat the classifier, for the commits it gets wrong. [no-lastmod] in a commit's
//     message, or in the merge that landed it (a PR title is in the merge message), skips it;
//     [lastmod] counts it. .lastmod-overrides does the same by hash, for commits already made.
//   - Its date is the day it LANDED on the built branch: the committer date of the
//     first-parent commit that brought it in, which for a PR is the merge into production.
//   - A page gets no date when its last change landed in the same merge that created it:
//     edits made before publication are not updates.
//
// The output is generated, gitignored, and optional: without it the partial renders nothing.
// A shallow clone has no history to read, so the script writes an empty object and warns;
// --strict turns that into exit 1, which is what CI wants.
//
// Run: npm run lastmod            (then hugo serve, to see the dates locally)
//      npm run lastmod:report     also every change's verdict, as JSON, in REPORT_FILE
//      node scripts/content-lastmod.mjs --strict
//      node scripts/content-lastmod.mjs --report [file]    the report, to another path if given
//      node scripts/content-lastmod.mjs --no-overrides     the classifier alone, for tuning it

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { changedWords, classifyChange, needsContents, visibleWords } from "./content-lastmod-classify.mjs";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_DIR = join(REPO_ROOT, "content");
const OUT_FILE = join(REPO_ROOT, "data", "generated", "content_lastmod.json");
// beside the dates, so the same .gitignore line covers it
const REPORT_FILE = join(REPO_ROOT, "data", "generated", "content_lastmod_report.json");
const OVERRIDES_FILE = join(REPO_ROOT, ".lastmod-overrides");

// Content sections whose pages get a date, relative to content/.
const SECTIONS = ["data-stories", "data-features"];

const SKIP_MARKER = "[no-lastmod]";
const COUNT_MARKER = "[lastmod]";

// Dates are written as the calendar day in New York, the site's timeZone.
const DAY_FORMAT = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});


// ------------------------------------------------------------------
// arguments
// ------------------------------------------------------------------

const args = process.argv.slice(2);
let strict = false;
let useOverrides = true;
let reportFile = null;

for (let i = 0; i < args.length; i++) {
    if (args[i] === "--strict") {
        strict = true;
    } else if (args[i] === "--no-overrides") {
        useOverrides = false;
    } else if (args[i] === "--report") {
        // the path is optional: a following argument is one unless it is another flag
        reportFile = args[i + 1] && !args[i + 1].startsWith("--") ? resolve(args[++i]) : REPORT_FILE;
    } else {
        console.error(`content-lastmod: unknown argument: ${args[i]}`);
        process.exit(2);
    }
}


// ------------------------------------------------------------------
// helpers
// ------------------------------------------------------------------

// Runs git in the repo root and returns stdout. quotepath=off keeps non-ASCII paths literal.
const git = (gitArgs) => execFileSync(
    "git",
    ["-c", "core.quotepath=off", "-C", REPO_ROOT, ...gitArgs],
    { encoding: "utf8", maxBuffer: 512 * 1024 * 1024 },
);

// Writes the output file, creating data/generated/ if needed.
const writeOutput = (entries) => {
    mkdirSync(dirname(OUT_FILE), { recursive: true });
    writeFileSync(OUT_FILE, JSON.stringify(entries, null, 4) + "\n");
};

// Writes an empty result and stops; exit 1 under --strict, so CI cannot ship without dates.
const giveUp = (reason) => {
    console.warn(`content-lastmod: ${reason}; writing no dates.`);
    writeOutput({});
    process.exit(strict ? 1 : 0);
};

// Reads many blobs in one git process. Takes "<commit>:<path>" names; returns a Map from each
// name to its text, with "" for a name that does not exist (a file added or deleted there).
const readBlobs = (names) => {
    const result = spawnSync("git", ["-C", REPO_ROOT, "cat-file", "--batch"], {
        input: names.map((name) => `${name}\n`).join(""),
        maxBuffer: 1024 * 1024 * 1024,
    });

    if (result.status !== 0) {
        throw new Error(`git cat-file failed: ${result.stderr}`);
    }

    const out = result.stdout;
    const blobs = new Map();
    let offset = 0;

    // Each answer is "<oid> <type> <size>\n<content>\n", or "<name> missing\n".
    for (const name of names) {
        const lineEnd = out.indexOf(10, offset);
        const header = out.toString("utf8", offset, lineEnd);
        offset = lineEnd + 1;

        if (header.endsWith(" missing")) {
            blobs.set(name, "");
            continue;
        }

        const size = Number(header.split(" ")[2]);
        blobs.set(name, out.toString("utf8", offset, offset + size));
        offset += size + 1;
    }

    return blobs;
};


// ------------------------------------------------------------------
// is there history to read?
// ------------------------------------------------------------------

let isShallow;

try {
    isShallow = git(["rev-parse", "--is-shallow-repository"]).trim() === "true";
} catch {
    giveUp("not a git checkout, or git is not installed");
}

if (isShallow) {
    giveUp("this is a shallow clone (check out with fetch-depth: 0)");
}


// ------------------------------------------------------------------
// overrides: "skip <hash>" or "count <hash>", full or abbreviated, # comments
// ------------------------------------------------------------------

const overrides = [];

if (useOverrides && existsSync(OVERRIDES_FILE)) {
    readFileSync(OVERRIDES_FILE, "utf8").split(/\r?\n/).forEach((raw, index) => {
        const line = raw.replace(/#.*/, "").trim();

        if (!line) {
            return;
        }

        const match = line.match(/^(skip|count)\s+([0-9a-f]{7,40})$/i);

        if (!match) {
            console.error(`content-lastmod: .lastmod-overrides line ${index + 1} is not "skip <hash>" or "count <hash>": ${raw}`);
            process.exit(2);
        }

        overrides.push({ action: match[1].toLowerCase(), rev: match[2].toLowerCase() });
    });
}

// Returns "skip", "count" or null for a hash listed in .lastmod-overrides.
const overrideFor = (hash) => overrides.find((entry) => hash.startsWith(entry.rev))?.action ?? null;


// ------------------------------------------------------------------
// every commit reachable from HEAD: parents, committer date, message
// ------------------------------------------------------------------

const commits = new Map();

for (const record of git(["log", "--format=%x1e%H%x1f%P%x1f%cI%x1f%B", "HEAD"]).split("\x1e").slice(1)) {
    const [hash, parents, date, body] = record.split("\x1f");

    commits.set(hash, {
        parents: parents.trim() ? parents.trim().split(" ") : [],
        date,
        body,
    });
}


// ------------------------------------------------------------------
// landing map: which first-parent commit brought each commit onto the branch
// ------------------------------------------------------------------

// The first-parent chain from HEAD is the branch's own history: merges and direct commits.
const mainline = [];

for (let hash = git(["rev-parse", "HEAD"]).trim(); hash; hash = commits.get(hash).parents[0]) {
    mainline.push(hash);
}

mainline.reverse();

// Walk the mainline oldest first. Each mainline commit lands itself, plus everything reachable
// through its other parents that an earlier mainline commit has not already landed.
const landedBy = new Map();
const mainlineIndex = new Map();

mainline.forEach((hash, index) => {
    mainlineIndex.set(hash, index);
    landedBy.set(hash, hash);

    const stack = commits.get(hash).parents.slice(1);

    while (stack.length > 0) {
        const current = stack.pop();

        if (landedBy.has(current)) {
            continue;
        }

        landedBy.set(current, hash);
        stack.push(...commits.get(current).parents);
    }
});


// ------------------------------------------------------------------
// pages in the tracked sections, and which files belong to each
// ------------------------------------------------------------------

// Paths are content-relative with forward slashes, the shape the partial looks up.
const pageFiles = new Set();
const bundlePages = new Map();

const walk = (relDir) => {
    const entries = readdirSync(join(CONTENT_DIR, relDir), { withFileTypes: true });
    const indexFiles = entries
        .filter((entry) => entry.isFile() && /^index(\.[a-z]+)?\.md$/.test(entry.name))
        .map((entry) => `${relDir}/${entry.name}`);

    // A leaf bundle: its index files are its pages, and everything below it is a resource.
    if (indexFiles.length > 0) {
        indexFiles.forEach((file) => pageFiles.add(file));
        bundlePages.set(relDir, indexFiles);
        return;
    }

    for (const entry of entries) {
        if (entry.isDirectory()) {
            walk(`${relDir}/${entry.name}`);
        } else if (entry.name.endsWith(".md") && !entry.name.startsWith("_index")) {
            pageFiles.add(`${relDir}/${entry.name}`);
        }
    }
};

SECTIONS.forEach(walk);

// Maps a changed content-relative path to the pages it affects: the page itself, or every
// language version of the bundle it sits in. Paths outside any current page affect none.
const pagesForPath = (path) => {
    if (pageFiles.has(path)) {
        return [path];
    }

    for (let dir = path.slice(0, path.lastIndexOf("/")); dir.includes("/"); dir = dir.slice(0, dir.lastIndexOf("/"))) {
        if (bundlePages.has(dir)) {
            return bundlePages.get(dir);
        }
    }

    return [];
};


// ------------------------------------------------------------------
// content history: every file change in the tracked sections
// ------------------------------------------------------------------

// --no-renames: a moved file reads as added, so a move starts a page's history afresh. It also
// keeps git from reading file contents to detect renames.
const history = git([
    "log", "--no-merges", "--no-renames", "--name-status",
    "--format=%x1e%H",
    "HEAD", "--", ...SECTIONS.map((section) => `content/${section}`),
]);

// Every change, including paths no current page owns: a page moved here from one of those
// shows up as a deletion there, which the move pairing below needs to see.
const allChanges = [];

for (const record of history.split("\x1e").slice(1)) {
    const lines = record.split("\n");
    const hash = lines[0].trim();

    for (const line of lines.slice(1)) {
        const match = line.match(/^([A-Z])\t(.+)$/);

        if (!match) {
            continue;
        }

        const [, status, fullPath] = match;
        const path = fullPath.replace(/^content\//, "");

        allChanges.push({ hash, status, fullPath, path, pages: pagesForPath(path), landing: mainlineIndex.get(landedBy.get(hash)) });
    }
}


// ------------------------------------------------------------------
// file contents: both versions of every changed markdown and text data file, in one batch
// ------------------------------------------------------------------

const parentOf = (hash) => commits.get(hash).parents[0];
const beforeName = (change) => `${parentOf(change.hash)}:${change.fullPath}`;
const afterName = (change) => `${change.hash}:${change.fullPath}`;
const blobNames = new Set();

for (const change of allChanges) {
    if (needsContents(change.path) && (change.pages.length > 0 || change.path.endsWith(".md"))) {
        if (change.status !== "A" && parentOf(change.hash)) {
            blobNames.add(beforeName(change));
        }

        if (change.status !== "D") {
            blobNames.add(afterName(change));
        }
    }
}

const blobs = readBlobs([...blobNames]);

// A version's text, or "" where the file does not exist (the side an add or delete lacks).
const textOf = (change, side) => {
    if (side === "before") {
        return change.status === "A" || !parentOf(change.hash) ? "" : blobs.get(beforeName(change)) ?? "";
    }

    return change.status === "D" ? "" : blobs.get(afterName(change)) ?? "";
};


// ------------------------------------------------------------------
// moves: git logs a moved file as a deletion and an addition, which would read as every word
// removed from one page and added to another. Within each commit, pair each added markdown file
// with the deleted one whose text is closest, when at least half of it matches.
// ------------------------------------------------------------------

const movedFrom = new Map();
const moved = new Set();
const byCommit = new Map();

for (const change of allChanges) {
    if (change.path.endsWith(".md") && (change.status === "A" || change.status === "D")) {
        (byCommit.get(change.hash) ?? byCommit.set(change.hash, []).get(change.hash)).push(change);
    }
}

for (const group of byCommit.values()) {
    const deleted = group.filter((change) => change.status === "D").map((change) => ({ change, words: visibleWords(textOf(change, "before")) }));

    for (const added of group.filter((change) => change.status === "A")) {
        const addedWords = visibleWords(textOf(added, "after"));
        let best = null;

        for (const candidate of deleted) {
            const distance = changedWords(candidate.words, addedWords);

            if (!moved.has(candidate.change) && distance <= Math.max(candidate.words.length, addedWords.length) / 2
                && (!best || distance < best.distance)) {
                best = { candidate, distance };
            }
        }

        if (best) {
            movedFrom.set(added, best.candidate.change);
            moved.add(best.candidate.change);
        }
    }
}

// The folder a content file's page is served from, for resolving its relative links. A file in a
// bundle renders into the bundle's page (a heat report section into its report); an index file
// is its folder's page; any other markdown file is a page of its own, named after the file.
const servedDir = (path) => {
    for (let dir = path.slice(0, path.lastIndexOf("/")); dir.includes("/"); dir = dir.slice(0, dir.lastIndexOf("/"))) {
        if (bundlePages.has(dir)) {
            return `${dir}/`;
        }
    }

    return /(^|\/)_?index(\.[a-z]+)?\.md$/.test(path)
        ? path.slice(0, path.lastIndexOf("/") + 1)
        : `${path.replace(/\.md$/, "")}/`;
};

// Only changes to current pages are dated.
const changes = allChanges.filter((change) => change.pages.length > 0);


// ------------------------------------------------------------------
// classify each change: overrides first, then what a reader would see
// ------------------------------------------------------------------

// Returns how a commit was overridden, by its message, its merge's message or the file.
const overrideOf = (hash) => {
    if (!useOverrides) {
        return null;
    }

    const landing = landedBy.get(hash);
    const messages = `${commits.get(hash).body}\n${commits.get(landing).body}`;

    if (messages.includes(SKIP_MARKER)) {
        return "skip";
    }

    if (messages.includes(COUNT_MARKER)) {
        return "count";
    }

    return overrideFor(hash) ?? overrideFor(landing);
};

// An image's content id (its blob hash) at a commit, or null when the file is not there. `src`
// is as the page wrote it: relative to the page's folder, or site-root, which Hugo serves from
// static/. Called only for images that differ between two versions, so a handful of lookups.
const imageBlob = (commit, dir, src) => {
    let file = src.replace(/^site-root:/, "").replace(/[?#].*$/, "");

    // an external image (a scheme or a protocol-relative URL) has no file in this repo
    if (!commit || /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(file)) {
        return null;
    }

    try {
        file = decodeURI(file);
    } catch {
        // a malformed escape is left as written
    }

    file = file.replace(/^\/IndicatorPublic\//i, "/");
    file = file.startsWith("/") ? posix.normalize(`static${file}`) : posix.normalize(`content/${dir}${file}`);

    const result = spawnSync("git", ["-C", REPO_ROOT, "rev-parse", "--verify", "--quiet", `${commit}:${file}`], { encoding: "utf8" });

    return result.status === 0 ? result.stdout.trim() : null;
};

for (const change of changes) {
    const override = overrideOf(change.hash);
    const source = movedFrom.get(change);
    const dirs = { before: servedDir(source ? source.path : change.path), after: servedDir(change.path) };

    // a moved file is compared with the file it moved from; the deletion half counts for nothing
    const verdict = moved.has(change)
        ? { visible: false, reason: "moved", words: 0 }
        : classifyChange(
            change.path,
            (side) => (side === "before" && source ? textOf(source, "before") : textOf(change, side)),
            dirs,
            (side, src) => (side === "before"
                ? imageBlob(parentOf(change.hash), dirs.before, src)
                : imageBlob(change.hash, dirs.after, src)),
        );

    change.reason = verdict.reason;
    change.words = verdict.words;
    change.override = override;
    change.counted = override ? override === "count" : verdict.visible;
}


// ------------------------------------------------------------------
// per page: its creation and its latest counted change
// ------------------------------------------------------------------

// For each page, the mainline index and commit of the merge that created it and of its latest change.
const created = new Map();
const updated = new Map();

for (const change of changes) {
    // Creation is the latest merge that added the page file itself.
    if (change.status === "A" && pageFiles.has(change.path) && change.landing > (created.get(change.path)?.landing ?? -1)) {
        created.set(change.path, change);
    }

    if (!change.counted) {
        continue;
    }

    for (const page of change.pages) {
        if (change.landing > (updated.get(page)?.landing ?? -1)) {
            updated.set(page, change);
        }
    }
}


// ------------------------------------------------------------------
// output: only pages updated after the merge that published them
// ------------------------------------------------------------------

const entries = {};

for (const page of [...pageFiles].sort()) {
    const update = updated.get(page);
    const creation = created.get(page);

    if (!update || (creation && update.landing <= creation.landing)) {
        continue;
    }

    const landingHash = mainline[update.landing];

    entries[page] = {
        lastmod: DAY_FORMAT.format(new Date(commits.get(landingHash).date)),
        commit: update.hash.slice(0, 10),
        landed: landingHash.slice(0, 10),
        reason: update.override === "count" ? "override" : update.reason,
    };
}

writeOutput(entries);

// --report: every classified change, for tuning the classifier and for asking why a page got its date
if (reportFile) {
    writeFileSync(reportFile, JSON.stringify(changes.map((change) => ({
        hash: change.hash,
        status: change.status,
        path: change.path,
        reason: change.reason,
        words: change.words,
        override: change.override,
        counted: change.counted,
    })), null, 1) + "\n");

    console.log(`content-lastmod: report -> ${reportFile.startsWith(REPO_ROOT) ? reportFile.slice(REPO_ROOT.length + 1) : reportFile}`);
}

console.log(
    `content-lastmod: ${Object.keys(entries).length} of ${pageFiles.size} pages have a last-updated date `
    + `(${changes.length} changes classified, ${overrides.length} overrides) -> ${OUT_FILE.slice(REPO_ROOT.length + 1)}`,
);
