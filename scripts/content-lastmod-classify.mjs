// Decides whether one file change in a data story or data feature bundle is something a reader
// would call an update. Used by scripts/content-lastmod.mjs; pure functions, no git.
//
// A markdown change counts when the visible text changes by MIN_CHANGED_WORDS words or more,
// when a number in it changes, or when it adds, removes or swaps a chart, data table, image,
// update notice or link target. A data file counts when its values change, not its spacing or
// punctuation. Everything else (markup, attributes, link text alone, code, metadata) does not.
// readme-development.md, "Last updated" dates, records how these rules scored against
// hand-labelled history.

// Data a page reads: compared by content, so a whitespace or unicode sweep does not count.
const TEXT_DATA_EXTENSIONS = new Set(["csv", "tsv", "geojson", "topojson"]);

// Documents and audio readers open: binary, so every change counts.
const BINARY_CONTENT_EXTENSIONS = new Set(["xlsx", "xls", "pdf", "mp3", "wav"]);

// Front matter keys whose text a page renders as content. An allowlist, so a new metadata key
// added across the site cannot make every page read as updated.
const CONTENT_FRONT_MATTER_KEYS = new Set(["aboutTheData", "PM", "O3", "NO2", "BC", "pollutantsMeasured"]);

// Shortcode arguments that carry text a reader sees. Others are settings (height, paging),
// alt text, or a source, which is compared as an embed instead.
const TEXT_ARGUMENTS = new Set(["title", "message", "data", "linktitle"]);

// Words that end in a file extension are filenames, not text: a .png becoming a .webp is not an update.
const FILENAME = /\.(png|jpe?g|gif|svg|webp|avif|ico|csv|tsv|json|geojson|topojson|html?|js|css|pdf|mp3|wav|md|xlsx?)$/;
const IMAGE = /\.(png|jpe?g|gif|svg|webp|avif|ico)$/;

// Scripts written without spaces between words; each character is counted as a word.
const UNSPACED_SCRIPT = /([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}])/gu;

// A text change smaller than this many words, with no number changed, is a copy edit.
export const MIN_CHANGED_WORDS = 3;


// ------------------------------------------------------------------
// visible text
// ------------------------------------------------------------------

// Returns a shortcode's text arguments. updateflag's data is a JSON list of links: its "text"
// values are what the notice shows.
const shortcodeText = (inner) => [...inner.matchAll(/([A-Za-z_]+)\s*=\s*(?:"([^"]*)"|`([^`]*)`)/g)]
    .filter((match) => TEXT_ARGUMENTS.has(match[1]))
    .map((match) => {
        const value = match[2] ?? match[3];

        try {
            const parsed = JSON.parse(value);

            return Array.isArray(parsed) ? parsed.map((item) => item?.text ?? "").join(" ") : value;
        } catch {
            return value;
        }
    })
    .join(" ");

// Removes every element whose class includes sr-only, with its contents. Those are screen-reader
// alternatives to something already on the page (a chart's data table), so adding or rewording
// one is accessibility work, not an update. Matches nested same-name tags to find the close.
const removeScreenReaderOnly = (html) => {
    const opening = /<([a-z][a-z0-9]*)\b[^>]*\bclass\s*=\s*["'][^"']*\bsr-only\b[^"']*["'][^>]*>/gi;
    let text = html;
    let match;

    while ((match = opening.exec(text))) {
        const tags = new RegExp(`<(/?)${match[1]}\\b[^>]*>`, "gi");
        let depth = 1;
        let end = text.length;
        let tag;

        tags.lastIndex = match.index + match[0].length;

        while ((tag = tags.exec(text))) {
            depth += tag[1] ? -1 : 1;

            if (depth === 0) {
                end = tag.index + tag[0].length;
                break;
            }
        }

        text = `${text.slice(0, match.index)} ${text.slice(end)}`;
        opening.lastIndex = match.index;
    }

    return text;
};

// Removes markup and keeps the text it displays: comments, scripts, styles, screen-reader-only
// blocks, images and footnote markers go; links and shortcodes become their text; tags and
// entities go.
const stripMarkup = (text) => removeScreenReaderOnly(text
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, " "))
    .replace(/\{\{[<%]([\s\S]*?)[>%]\}\}/g, (match, inner) => ` ${shortcodeText(inner)} `)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[\\?\[?\d+\\?\]?\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z0-9#]+;/gi, " ");

// Returns the front matter text a reader sees: the values of the allowlisted keys only.
const visibleFrontMatter = (front) => {
    const kept = [];
    let keep = false;

    for (const line of front.split("\n")) {
        const key = line.match(/^([A-Za-z_][\w-]*):/);

        // a top-level key starts a new field; its continuation lines follow its verdict
        if (key) {
            keep = CONTENT_FRONT_MATTER_KEYS.has(key[1]);
            kept.push(keep ? line.slice(key[0].length) : "");
        } else if (keep) {
            kept.push(line);
        }
    }

    return kept.join("\n");
};

// Splits text into normalized words, dropping URLs, paths and filenames.
const words = (text) => text
    .normalize("NFKC")
    .replace(UNSPACED_SCRIPT, " $1 ")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, "\"")
    .replace(/[–—]/g, " ")
    .replace(/(\p{N})\s*%/gu, "$1 percent")
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => !word.includes("/") && !/^(https?:|mailto:|www\.|#)/.test(word))
    .map((word) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%]+$/gu, ""))
    .filter((word) => word.length > 0 && !FILENAME.test(word));

// Splits a markdown file into its front matter and body.
const splitFrontMatter = (source) => {
    const text = source.replace(/\r\n?/g, "\n");
    const front = text.match(/^---\n([\s\S]*?)\n---(\n|$)/);

    return front ? [front[1], text.slice(front[0].length)] : ["", text];
};

// Returns the words a reader sees in a markdown file: allowlisted front matter, then the body.
export const visibleWords = (source) => {
    const [front, body] = splitFrontMatter(source);

    return words(`${stripMarkup(visibleFrontMatter(front))}\n${stripMarkup(body)}`);
};

// ------------------------------------------------------------------
// media: the charts, images, update notices and links a page shows
// ------------------------------------------------------------------

// The portal's own address, in absolute links, and the path prefix it serves under.
const SITE_ORIGIN = /^https?:\/\/a816-dohbesp\.nyc\.gov\/indicatorpublic\//i;
const SITE_PREFIX = /^\/indicatorpublic\//i;

// Marks where a relURL/ref/baseurl shortcode produced a site-root path, so link patterns can
// read through the shortcode's spaces and quotes. Written as a URL scheme so it resolves as one.
const SITE_ROOT = "site-root:/";

// An HTML attribute's value, quoted or not: browsers follow href=/path as readily as href="/path".
const attribute = (name) => new RegExp(`\\b${name}=(?:"([^"]*)"|'([^']*)'|([^\\s>"']+))`, "gi");
const attributeValue = (match) => match[1] ?? match[2] ?? match[3];
const ROOT_SHORTCODE = /\{\{[<%]\s*(?:relURL|relref|ref|baseurl)\s*(?:"([^"]*)")?\s*[>%]\}\}/gi;

// Normalizes a link target so the same destination compares equal however it was written:
// relative to the page, through relURL or baseurl, root-relative, or as an absolute portal URL.
// External links keep their host, without the scheme or a leading www/www1.
export const normalizeLink = (raw, baseDir) => {
    // HTML entities first: an address written as &#109;&#97;... is the same address
    let link = raw.trim()
        .replace(/&#(\d+);/g, (match, code) => String.fromCodePoint(Number(code)))
        .replace(/&#x([0-9a-f]+);/gi, (match, code) => String.fromCodePoint(parseInt(code, 16)))
        .replace(/&amp;/g, "&")
        .replace(ROOT_SHORTCODE, (match, path) => `${SITE_ROOT}${path ?? ""}`);

    if (link.startsWith(SITE_ROOT)) {
        link = `/${link.slice(SITE_ROOT.length).replace(/^\/+/, "")}`;
    } else if (SITE_ORIGIN.test(link)) {
        link = `/${link.replace(SITE_ORIGIN, "")}`;
    } else if (/^[a-z][a-z0-9+.-]*:/i.test(link)) {
        return link.replace(/^https?:\/\/(www\d*\.)?/i, "").replace(/\/+(?=[?#]|$)/, "").toLowerCase();
    } else if (!link.startsWith("/")) {
        // page-relative: resolve against the page's own folder
        const resolved = new URL(link, `https://page.invalid/${baseDir}`);
        link = `${resolved.pathname}${resolved.search}${resolved.hash}`;
    }

    return `site:${link.replace(SITE_PREFIX, "/")}`
        .replace(/\/index\.html?(?=[?#]|$)/i, "")
        .replace(/\/+(?=[?#]|$)/, "")
        .toLowerCase();
};

// Identifies an image by its filename without the extension, so a PNG re-encoded as WebP, or a
// photo resized in place, is the same image. Datawrapper's own fallback images are its charts.
const imageIdentity = (src) => {
    if (/dwcdn\.net|^data:/i.test(src)) {
        return null;
    }

    const file = src.replace(/[?#].*$/, "").split("/").pop().toLowerCase();

    return file ? file.replace(/\.[a-z0-9]+$/, "") : null;
};

// Returns the links an updateflag notice points to, in either of its two argument forms: a data
// JSON list of {src, text}, or linkdest.
const updateNoticeTargets = (inner) => {
    const targets = [];
    const data = inner.match(/\bdata\s*=\s*`([^`]*)`/);
    const linkdest = inner.match(/\blinkdest\s*=\s*"([^"]*)"/);

    if (data) {
        try {
            JSON.parse(data[1]).forEach((item) => item?.src && targets.push(item.src));
        } catch {
            targets.push(data[1]);
        }
    }

    if (linkdest) {
        targets.push(linkdest[1]);
    }

    return targets.length > 0 ? targets : ["(no link)"];
};

// Returns what a markdown file shows besides its words, as four sets: charts (Datawrapper ids,
// Vega specs, iframe and csvtable sources), images, update notices and links. Reads the body and
// the allowlisted front matter, plus the banner `image`; comments and screen-reader-only blocks
// are left out. `baseDir` is the page's folder, for resolving relative links.
export const media = (markdown, baseDir = "") => {
    const [front, body] = splitFrontMatter(markdown);
    const banner = front.match(/^image:\s*["']?([^"'\n]+?)["']?\s*$/m);

    // with scripts, for chart specs a script loads; without them, for links and images
    const withScripts = removeScreenReaderOnly(`${visibleFrontMatter(front)}\n${body}`.replace(/<!--[\s\S]*?-->/g, " "));
    const source = withScripts.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, " ");
    const linkable = source.replace(ROOT_SHORTCODE, (match, path) => `${SITE_ROOT}${path ?? ""}`);

    // imageSources keeps each image's src as written, so a caller can look up its file
    const found = { chart: new Set(), image: new Set(), notice: new Set(), link: new Set(), imageSources: new Map() };
    const addImage = (src) => {
        const identity = imageIdentity(src);

        if (identity) {
            found.image.add(identity);
            (found.imageSources.get(identity) ?? found.imageSources.set(identity, new Set()).get(identity)).add(src);
        }
    };

    // a source that is a chart: a Datawrapper URL, or any non-image file or page
    const addSource = (src) => {
        const chart = src.match(/datawrapper\.dwcdn\.net\/([A-Za-z0-9]{5})\b/);
        const file = src.replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop().toLowerCase();

        if (chart) {
            found.chart.add(`datawrapper:${chart[1]}`);
        } else if (IMAGE.test(file)) {
            addImage(src);
        } else if (file) {
            found.chart.add(`src:${file}`);
        }
    };

    // charts
    for (const match of withScripts.matchAll(/datawrapper-(?:vis|chart)-([A-Za-z0-9]{5})\b/g)) {
        found.chart.add(`datawrapper:${match[1]}`);
    }

    for (const match of withScripts.matchAll(/([\w-]+\.v[lg]\.json)\b/gi)) {
        found.chart.add(`vega:${match[1].toLowerCase()}`);
    }

    // tags are read from `linkable`, where a relURL shortcode's ">}}" no longer ends the tag early
    for (const tag of linkable.matchAll(/<iframe\b[^>]*>/gi)) {
        for (const match of tag[0].matchAll(attribute("src"))) {
            addSource(attributeValue(match));
        }
    }

    for (const match of source.matchAll(/\{\{[<%]([\s\S]*?)[>%]\}\}/g)) {
        const isDatawrapper = /^\s*datawrapper\b/.test(match[1]);

        // the datawrapper shortcode's src is "<chart id>/<version>/", not a URL
        for (const argument of match[1].matchAll(/\bsrc\s*=\s*"([^"]*)"/g)) {
            if (isDatawrapper && /^[A-Za-z0-9]{5}\b/.test(argument[1])) {
                found.chart.add(`datawrapper:${argument[1].slice(0, 5)}`);
            } else {
                addSource(argument[1]);
            }
        }

        // An updateflag notice says the page's data was updated: each link it points to counts
        // however short its link text is. Its sources are site-root paths whatever their
        // leading ../, so they are read as such.
        if (/^\s*updateflag\b/.test(match[1])) {
            updateNoticeTargets(match[1]).forEach((target) => found.notice.add(/^[a-z][a-z0-9+.-]*:/i.test(target)
                ? normalizeLink(target, baseDir)
                : normalizeLink(`${SITE_ROOT}${target.replace(/^(\.\.\/|\.\/|\/)+/, "")}`, baseDir)));
        }
    }

    // images
    if (banner) {
        addImage(banner[1]);
    }

    for (const match of source.matchAll(/!\[[^\]]*\]\(\s*([^)\s]+)/g)) {
        addImage(match[1]);
    }

    for (const tag of linkable.matchAll(/<img\b[^>]*>/gi)) {
        for (const match of tag[0].matchAll(attribute("src"))) {
            addImage(attributeValue(match));
        }
    }

    // links: markdown links that are not images, and anchors; in-page #anchors are left out, and
    // a link to an image file is compared as that image, so re-encoding it is not a link change
    const addLink = (href) => {
        if (!href || href.startsWith("#") || /^javascript:/i.test(href)) {
            return;
        }

        if (IMAGE.test(href.replace(/[?#].*$/, "").toLowerCase())) {
            addImage(href);
        } else {
            found.link.add(normalizeLink(href, baseDir));
        }
    };

    for (const match of linkable.matchAll(/(^|[^!])\[(?:[^\][]|\\[[\]]|\[[^\]]*\])*\]\(\s*([^)\s]+)/g)) {
        addLink(match[2]);
    }

    for (const tag of linkable.matchAll(/<a\b[^>]*>/gi)) {
        for (const match of tag[0].matchAll(attribute("href"))) {
            addLink(attributeValue(match));
        }
    }

    return found;
};


// ------------------------------------------------------------------
// comparison
// ------------------------------------------------------------------

// Counts each word's occurrences, so moved text is not a change but added or removed text is.
const tally = (list) => {
    const counts = new Map();

    list.forEach((word) => counts.set(word, (counts.get(word) ?? 0) + 1));

    return counts;
};

// Words added plus words removed, ignoring order. hasNumber restricts it to words with a digit.
export const changedWords = (before, after, hasNumber = false) => {
    const filter = (list) => (hasNumber ? list.filter((word) => /\p{N}/u.test(word)) : list);
    const a = tally(filter(before));
    const b = tally(filter(after));
    let total = 0;

    for (const word of new Set([...a.keys(), ...b.keys()])) {
        total += Math.abs((a.get(word) ?? 0) - (b.get(word) ?? 0));
    }

    return total;
};

// The text with spaces and punctuation gone, so a spacing, hyphen or punctuation fix compares equal.
const squash = (text) => text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

// Compares two word lists: the same text once spaces and punctuation are gone, a changed
// number, enough changed words, or a copy edit.
const compareWords = (before, after) => {
    const total = changedWords(before, after);

    if (squash(before.join("")) === squash(after.join(""))) {
        return { visible: false, reason: "same text", words: 0 };
    }

    if (changedWords(before, after, true) > 0) {
        return { visible: true, reason: "number changed", words: total };
    }

    return total >= MIN_CHANGED_WORDS
        ? { visible: true, reason: "text changed", words: total }
        : { visible: false, reason: "copy edit", words: total };
};

// Whether two sets differ.
const differ = (a, b) => a.size !== b.size || [...b].some((item) => !a.has(item));

// Whether the images one version dropped and the other gained are the same files under new
// names: a banner renamed in place is not a new picture. `identify(side, src)` returns a file's
// content id, or null when it cannot be found, which leaves the change counted.
const renamedImagesOnly = (before, after, identify) => {
    if (!identify) {
        return false;
    }

    const ids = (side, own, other) => [...own.image]
        .filter((identity) => !other.image.has(identity))
        .flatMap((identity) => [...own.imageSources.get(identity)].map((src) => identify(side, src)));

    const dropped = ids("before", before, after);
    const gained = ids("after", after, before);

    return dropped.length === gained.length
        && dropped.every((id) => id)
        && gained.every((id) => id)
        && dropped.sort().join() === gained.sort().join();
};

// Compares two versions of a markdown file. Each version's links resolve against the folder
// its page is served from (the caller knows the bundle layout), so a moved page's relative
// links compare equal. `identify` is optional; see renamedImagesOnly. Returns { visible, reason, words }.
export const compareMarkdown = (beforeSource, afterSource, beforeDir = "", afterDir = beforeDir, identify = null) => {
    const before = media(beforeSource, beforeDir);
    const after = media(afterSource, afterDir);

    for (const kind of ["chart", "image", "notice", "link"]) {
        if (kind === "image" && renamedImagesOnly(before, after, identify)) {
            continue;
        }

        if (differ(before[kind], after[kind])) {
            return { visible: true, reason: `${kind} changed`, words: changedWords(visibleWords(beforeSource), visibleWords(afterSource)) };
        }
    }

    return compareWords(visibleWords(beforeSource), visibleWords(afterSource));
};

// Classifies a change to any file in a bundle. `read` returns a file version's text, or ""
// when that version does not exist (an added or deleted file). It is called only for markdown
// and text data, so images and code never cost a blob read. `dirs` are the folders the old and
// new versions' pages are served from, for resolving relative links. `identify` looks up an
// image file's content id, so a renamed image is not counted (renamedImagesOnly).
export const classifyChange = (path, read, dirs = { before: "", after: "" }, identify = null) => {
    const extension = path.slice(path.lastIndexOf(".") + 1).toLowerCase();

    if (extension === "md") {
        return compareMarkdown(read("before"), read("after"), dirs.before, dirs.after, identify);
    }

    if (TEXT_DATA_EXTENSIONS.has(extension)) {
        return squash(read("before")) === squash(read("after"))
            ? { visible: false, reason: "data formatting", words: 0 }
            : { visible: true, reason: "data changed", words: 0 };
    }

    if (BINARY_CONTENT_EXTENSIONS.has(extension)) {
        return { visible: true, reason: "document changed", words: 0 };
    }

    return { visible: false, reason: `${extension} file`, words: 0 };
};

// Whether classifyChange will read this path's contents, so the caller can batch the reads.
export const needsContents = (path) => {
    const extension = path.slice(path.lastIndexOf(".") + 1).toLowerCase();

    return extension === "md" || TEXT_DATA_EXTENSIONS.has(extension);
};
