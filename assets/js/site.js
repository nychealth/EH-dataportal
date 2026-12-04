(() => {

    function canTrackAnalytics() {
        return typeof window.gtag === "function";
    }

    function getClickUrl(element) {
        return element.getAttribute("href") || element.getAttribute("data-target") || "";
    }

    function getAnalyticsLabel(element) {

        const explicitLabel =
            element.dataset.homepageLabel ||
            element.dataset.gaLabel ||
            element.getAttribute("aria-label") ||
            element.getAttribute("title");

        if (explicitLabel) return explicitLabel.trim();

        const textLabel = element.textContent.replace(/\s+/g, " ").trim();

        if (textLabel) return textLabel;

        const image = element.querySelector("img[alt]");

        if (image && image.getAttribute("alt")) {
            return image.getAttribute("alt").trim();
        }

        return "";

    }

    function getAnalyticsPlace(element) {

        const homepageSection = element.closest("[data-homepage-section]");

        if (homepageSection) {
            return `homepage:${homepageSection.dataset.homepageSection}`;
        }

        if (element.closest("#global-header")) return "header";

        if (element.closest("#global-footer")) return "footer";

        if (element.closest("#article-footer")) {
            return "article-footer";
        }

        return "body";

    }

    function sendAnalyticsEvent(eventName, params = {}) {

        if (!canTrackAnalytics()) return;

        window.gtag("event", eventName, {
            page: window.location.pathname,
            ...params,
        });
    }

    // An event sent on a click that navigates never reaches GA: gtag.js batches hits for a
    // few seconds and the page unloads first (search_click, checked in Chrome 2026-12-01).
    // Such events are stored for this tab and sent by the next page it loads.

    const PENDING_EVENTS_KEY = "ehdp_pending_analytics_events";

    // Stores an event for the next page; sends it now if storage is unavailable

    function sendAnalyticsEventOnNextPage(eventName, params = {}) {

        try {

            const pending = JSON.parse(sessionStorage.getItem(PENDING_EVENTS_KEY) || "[]");

            pending.push({ eventName, params });
            sessionStorage.setItem(PENDING_EVENTS_KEY, JSON.stringify(pending));

        } catch (error) {

            if (canTrackAnalytics()) window.gtag("event", eventName, params);

        }
    }

    // Sends what the previous page stored; removed before parsing so a bad entry cannot recur

    function sendPendingAnalyticsEvents() {

        let pending = [];

        try {

            const stored = sessionStorage.getItem(PENDING_EVENTS_KEY);

            sessionStorage.removeItem(PENDING_EVENTS_KEY);
            pending = JSON.parse(stored || "[]");

        } catch (error) {

            return;

        }

        if (!canTrackAnalytics()) return;

        pending.forEach(({ eventName, params }) => window.gtag("event", eventName, params));

    }

    // The search modal's inline script stores its result-click and page-leave events here

    window.sendAnalyticsEventOnNextPage = sendAnalyticsEventOnNextPage;

    sendPendingAnalyticsEvents();

    // True when the click loads another page of this site in this tab, which unloads this one.
    // A new tab, a download or an in-page anchor leaves this page alive to send the event.
    // Another site unloads it too, but its next page cannot send for us, so that is sent now.

    function clickLoadsSitePage(event, element) {

        if (element.tagName !== "A" || !element.href) return false;

        const opensElsewhere =
            event.defaultPrevented ||
            event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
            element.hasAttribute("download") ||
            (element.target && element.target !== "_self");

        if (opensElsewhere) return false;

        const destination = new URL(element.href);

        // element.href keeps a bare "#", which URL.hash reports as empty

        const isInPageAnchor =
            destination.pathname === window.location.pathname &&
            destination.search === window.location.search &&
            element.href.includes("#");

        return destination.origin === window.location.origin && !isInPageAnchor;

    }

    // Sends a click event from the next page when the click leaves this one, otherwise now

    function sendClickAnalyticsEvent(event, element, eventName, params) {

        if (clickLoadsSitePage(event, element)) {

            sendAnalyticsEventOnNextPage(eventName, { page: window.location.pathname, ...params });

        } else {

            sendAnalyticsEvent(eventName, params);

        }
    }

    // Delegate common CTA tracking in one place instead of scattering inline handlers.

    document.addEventListener("click", (event) => {

        const clickTarget = event.target.closest("a, button");

        if (!clickTarget) return;

        if (clickTarget.classList.contains("pagefind-ui__result-link")) {

            // The result link navigates, so this is sent from the result page

            sendAnalyticsEventOnNextPage("search_click", {
                page: window.location.pathname,
                page_viewed: clickTarget.href,
                result_label: getAnalyticsLabel(clickTarget),
            });
            return;

        }

        if (clickTarget.classList.contains("lang-select")) {

            sendAnalyticsEvent("click_language", {
                language: clickTarget.dataset.lang || getAnalyticsLabel(clickTarget),
                place: getAnalyticsPlace(clickTarget),
            });
            return;

        }

        // Track both direct subscribe links and subscribe CTAs that open the shared modal.

        if (
            clickTarget.classList.contains("subscribe-link") ||
            clickTarget.dataset.subscribeClick ||
            clickTarget.getAttribute("data-target") === "#subscribeModal"
        ) {

            sendAnalyticsEvent("click_subscribe", {
                place: clickTarget.dataset.subscribeClick || getAnalyticsPlace(clickTarget),
                click_url: getClickUrl(clickTarget),
            });
            return;

        }

        if (clickTarget.getAttribute("data-target") === "#searchModal") {

            sendAnalyticsEvent("click_search_open", {
                place: getAnalyticsPlace(clickTarget),
            });
            return;

        }

        const homepageSection = clickTarget.closest("[data-homepage-section]");

        if (homepageSection) {

            const clickLabel = getAnalyticsLabel(clickTarget);

            if (!clickLabel) return;

            sendClickAnalyticsEvent(event, clickTarget, "click_homepage_link", {
                homepage_section: homepageSection.dataset.homepageSection,
                homepage_label: clickLabel,
                click_url: getClickUrl(clickTarget),
            });
            return;

        }

        if (clickTarget.classList.contains("link-track")) {

            sendClickAnalyticsEvent(event, clickTarget, "click_topic_link", {
                click_url: getClickUrl(clickTarget),
                click_label: getAnalyticsLabel(clickTarget),
            });
            return;

        }

        const navigationRoot = clickTarget.closest("#global-header, #global-footer");
        const clickUrl = getClickUrl(clickTarget);

        if (
            navigationRoot &&
            clickUrl &&
            clickUrl !== "#" &&
            !clickTarget.hasAttribute("data-toggle")
        ) {

            const clickLabel = getAnalyticsLabel(clickTarget);

            if (!clickLabel) return;

            sendClickAnalyticsEvent(event, clickTarget, "click_navigation", {
                navigation_region: navigationRoot.id === "global-header" ? "header" : "footer",
                navigation_label: clickLabel,
                click_url: clickUrl,
            });
        }
    });
})();
