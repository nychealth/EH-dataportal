// ======================================================================= //
// draw-when-near.js
// ======================================================================= //

// drawWhenNear(element, draw) calls `draw` once `element` comes within a screen's
// height of the viewport, and straight away on every later call for that element.
// For charts a page draws itself, below the first screen, where drawing them all at
// load blocks the main thread (audit N-127). lazy-embeds.js applies the same margin
// to Datawrapper's embeds.
//
// Call it for every draw of a chart, not only the first: a call made while the chart
// is still waiting replaces the waiting draw, so a selection made before the reader
// scrolls down is what gets drawn.
//
// The element needs its height set in the page, or the content below it moves when
// the chart draws.

const drawWhenNear = (() => {

    const waiting = new Map();
    const reached = new WeakSet();

    // Without IntersectionObserver every chart draws at once, as it did before

    if (!("IntersectionObserver" in window)) return (element, draw) => draw();

    const observer = new IntersectionObserver((entries) => {

        entries.forEach((entry) => {

            if (!entry.isIntersecting) return;

            observer.unobserve(entry.target);
            reached.add(entry.target);

            const draw = waiting.get(entry.target);
            waiting.delete(entry.target);
            draw();

        });

    }, { rootMargin: "100% 0px" });

    return (element, draw) => {

        if (reached.has(element)) {
            draw();
            return;
        }

        waiting.set(element, draw);
        observer.observe(element);

    };
})();
