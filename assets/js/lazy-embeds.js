// ======================================================================= //
// lazy-embeds.js
// ======================================================================= //

// Loads Datawrapper's responsive embeds only when they are needed, because each
// `embed.js` renders its chart on the page's own main thread, and a page loading
// dozens at once blocks for seconds (audit N-125). Markdown authors write
// Datawrapper's snippet with the `<script>` removed and its `src` moved onto the
// container as `data-lazy-embed-src`; a raw iframe can use `data-lazy-src`.
//
// Two triggers load a placeholder, whichever comes first:
// - it comes within a screen's height of the viewport;
// - the Bootstrap tab holding it is shown. An embed rendered while its pane is
//   still `display:none` has a 0x0 box and Datawrapper's script throws
//   "negative/NaN SVG dimension" errors sizing itself. The viewport trigger never
//   fires for a hidden pane, since an element with no box never intersects.
//
// Loaded on every page from partials/js_bottom.html, after the page's content,
// so the placeholders already exist when it runs.
//
// Leave a chart inside an `.sr-only` block (a screen-reader table) eager: no
// `data-lazy-embed-src`, no `loading="lazy"`. Its clipped 1px box never comes
// near the viewport, so neither trigger nor the browser's own lazy loading ever
// loads it.

(() => {

    // Load one placeholder. The script is appended inside the container, where
    // the pasted snippet had it: Datawrapper's older `embed.js?v=N` form ignores
    // data-target and draws its chart just before its own <script>, found through
    // document.currentScript. The current form finds its container by data-target,
    // which only its containers carry an id for (`#` alone is no selector).

    function loadEmbed(container) {

        holdHeight(container);

        const script = document.createElement("script");

        script.src = container.dataset.lazyEmbedSrc;
        script.defer = true;
        if (container.id) script.dataset.target = `#${container.id}`;
        container.removeAttribute("data-lazy-embed-src");
        container.appendChild(script);

    }

    // Keep the placeholder's height for a second while a chart draws. Datawrapper's
    // script replaces its container's whole style attribute, the min-height with it,
    // and for a few frames the container is about 60px tall: everything below jumps
    // up and back. That shows when the chart is in view as it loads: after a click
    // reveals it, as with the rat report's table buttons, or after a fast scroll.
    // A MutationObserver callback runs before the next paint, so putting the height
    // back there means the short frame is never drawn. Datawrapper's new style is
    // `all: initial`, which makes the container inline, and min-height does nothing
    // on an inline box: the hold sets display: block beside it.

    function holdHeight(container) {

        const height = container.offsetHeight;

        if (!height) return;

        // Clearing min-height and display at the end leaves the style as Datawrapper
        // set it: `all: initial` from the current form, and an empty style from the
        // older `embed.js?v=N` form, which removes the page's min-height itself once
        // its chart has drawn. If Datawrapper never touches the style, neither does this.

        const minHeight = `${height}px`;
        let restored = false;
        const observer = new MutationObserver(() => {
            if (container.style.minHeight === minHeight && container.style.display === "block") return;
            container.style.display = "block";
            container.style.minHeight = minHeight;
            restored = true;
        });

        observer.observe(container, { attributes: true, attributeFilter: ["style"] });

        setTimeout(() => {
            observer.disconnect();
            if (!restored) return;
            container.style.minHeight = "";
            container.style.display = "";
        }, 1000);

    }

    // Load every placeholder inside a tab pane that has just been shown.

    function activateLazyEmbeds(pane) {

        pane.querySelectorAll("[data-lazy-src]").forEach((iframe) => {
            iframe.src = iframe.dataset.lazySrc;
            iframe.removeAttribute("data-lazy-src");
        });

        pane.querySelectorAll("[data-lazy-embed-src]").forEach(loadEmbed);

    }

    // Viewport trigger. The margin is one screen height above and below, so a
    // chart starts loading about a screen before the reader reaches it. A
    // placeholder the tab trigger already loaded has lost its attribute.

    const placeholders = document.querySelectorAll("[data-lazy-embed-src]");

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver((entries) => {

            entries.forEach((entry) => {

                if (!entry.isIntersecting) return;

                observer.unobserve(entry.target);
                if (entry.target.hasAttribute("data-lazy-embed-src")) loadEmbed(entry.target);

            });

        }, { rootMargin: "100% 0px" });

        placeholders.forEach((container) => observer.observe(container));

    } else {

        placeholders.forEach(loadEmbed);

    }

    // Tab trigger. shown.bs.tab (not show.bs.tab, and not a plain click listener)
    // fires only after Bootstrap's fade transition finishes and the pane is
    // actually display:block. It's a jQuery-custom event Bootstrap's own tab.js
    // triggers, so it's bound through jQuery (already a hard dependency of
    // data-toggle="tab" itself) rather than a native document listener, which
    // isn't guaranteed to see it.

    $(document).on("shown.bs.tab", '[data-toggle="tab"]', function () {

        const targetSelector = this.getAttribute("href") || this.dataset.target;
        const pane = targetSelector ? document.querySelector(targetSelector) : null;

        if (!pane) return;

        activateLazyEmbeds(pane);

    });
})();
