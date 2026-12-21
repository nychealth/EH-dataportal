// ======================================================================= //
// map.js
// ======================================================================= //

// Leaflet choropleth map: initialization, data join, color scale, and tooltips

// console.log(">> map.js");

// ----------------------------------------------------------------------- //
// module-level state
// ----------------------------------------------------------------------- //

let currentMap = null;
let currentGeojsonLayer = null;
let currentBubbleMarkers = [];

// Bumped by every resetMapForRender. Each renderer captures it before its geometry fetch and
// draws nothing if a newer render has started by the time the fetch resolves. Without it, two
// quick Boundary changes raced: the uncached geotype's fetch resolved last, drew on top of the
// newer one, and took over currentGeojsonLayer — so the newer layer was never removed again
// (review finding #2: 59 CD + 42 UHF42 paths on screen at once).

let mapRenderGeneration = 0;

const isCurrentMapRender = (generation) => generation === mapRenderGeneration;

// Display Parameters

let isPercent;
let displayType;

// ----------------------------------------------------------------------- //
// bar-chart interop contract
// ----------------------------------------------------------------------- //

// bar.js drives map highlighting through this object; the reverse direction goes through
// window.myVegaView. It is created once, here, and always exists — callers gate on `ready`,
// never on the object itself, and never on which map type is behind it. Both renderers
// attach the same two functions, so the bar chart holds no choropleth-vs-bubble knowledge.

const NO_MAP_INTEROP = {
    ready: false,
    highlight: () => {},    // highlight the geography for this GeoID + fill the legend hover panel
    reset: () => {}         // clear the tracked highlight + reset the legend hover panel
};

window.mapInterop = { ...NO_MAP_INTEROP };

// Publishes a renderer's implementations, once its geometry is on the map.

const attachMapInterop = ({ highlight, reset }) => {
    Object.assign(window.mapInterop, { ready: true, highlight, reset });
};

// The reverse direction: pushes a geography into the bar chart's linked-highlight signal, or
// null to clear it. No-op until the bar chart has published its Vega view, which is why every
// map handler can call it unconditionally.

const setBarSelection = (geoID) => {

    if (!window.myVegaView) return;

    window.myVegaView.signal("selectedGeo", geoID).run();

};

// ----------------------------------------------------------------------- //
// persistent selection
// ----------------------------------------------------------------------- //

// A click on a map area, a bubble or a bar selects that geography (Chris, 2026-11-12, D10): it
// stays outlined on the map and the bar chart, and fills the legend panel, after the pointer
// leaves. Hover still highlights on top of it, and the legend returns to the selection when the
// hover ends. A second click on it, a click on the map away from any area or bubble, or Escape
// clears it; a click on another moves it. The state is DE.map.selection (global.js).

// Set by the renderer on screen: outlines the given geography on the map and shows it in the
// legend panel, or removes both for null. A no-op while no render has drawn.

let showMapSelection = () => {};

// Pushes the selection into the bar chart's own signal for it (bar.js, pinnedGeo), separate from
// the hover signal setBarSelection drives, so a hover elsewhere leaves the selected bar outlined.

const setBarPin = (geoID) => {

    if (!window.myVegaView) return;

    window.myVegaView.signal("pinnedGeo", geoID).run();

};

// The selected geography's outline, told apart from hover's plain black (Chris, 2026-11-13): a
// black line with a white one on top. No single colour contrasts 3:1 with both ends of the
// viridis fills; one of these two lines always does. It sits in a pane of its own above the
// shapes, so a hovered neighbour brought to the front cannot cover it, and that pane ignores the
// pointer, so clicks and hovers still reach the shape underneath. makeLine builds one line from
// the options it is given; null removes the outline.

const SELECTION_PANE = 'deSelectionPane';

let selectionOutline = null;

const drawSelectionOutline = (makeLine) => {

    if (selectionOutline) {
        selectionOutline.remove();
        selectionOutline = null;
    }

    if (!makeLine || !currentMap) return;

    // Above Leaflet's overlay pane (z-index 400), where the shapes are, and below its tooltip and
    // popup panes.

    if (!currentMap.getPane(SELECTION_PANE)) {
        const pane = currentMap.createPane(SELECTION_PANE);
        pane.style.zIndex = 450;
        pane.style.pointerEvents = 'none';
    }

    const options = { pane: SELECTION_PANE, interactive: false, fill: false };

    selectionOutline = L.layerGroup([
        makeLine({ ...options, color: '#000', weight: 5 }),
        makeLine({ ...options, color: '#fff', weight: 2 })
    ]).addTo(currentMap);

};

const selectedGeoID = () => DE.map.selection?.geoID ?? null;

// A tap fires mouseover before click, so hover's plain black outline painted first and the
// selection's white line followed, a visible step on an iPhone (Chris, 2026-11-14). Taps therefore
// skip hover: the selection shows the same geography in the legend and on both views. The mouse
// events a tap fires do not say they came from a finger; the pointer events before them do.

let lastPointerType = null;

['pointerdown', 'pointerover'].forEach(type => {
    document.addEventListener(type, (event) => { lastPointerType = event.pointerType; }, true);
});

const isTouchInput = () => lastPointerType === 'touch';

// Selects a geography, or clears the selection when it is the one already selected. GeoIDs arrive
// as numbers from some sources and strings from others, so they are compared as strings.

const toggleMapSelection = (geoID) => {

    const current = selectedGeoID();
    const next = current != null && String(current) === String(geoID) ? null : geoID;

    DE.map.selection = next == null ? null : { geoID: next, geoType: DE.state.GeoType };

    showMapSelection(next);
    setBarPin(next);

};

// Clears the selection. Returns whether there was one, so the Escape handler
// (de-tab-content.js) knows whether the key was used.

const clearMapSelection = () => {

    if (!DE.map.selection) return false;

    DE.map.selection = null;

    showMapSelection(null);
    setBarPin(null);

    return true;

};

// Points the contract back at the no-ops. Called synchronously at the start of every render so
// that a bar hover during the geometry fetch can't reach the outgoing map's discarded layers —
// that used to silently no-op the highlight while still writing the previous geography's name
// and value into the legend panel.

const detachMapInterop = () => {
    Object.assign(window.mapInterop, NO_MAP_INTEROP);
};

// ----------------------------------------------------------------------- //
// base map initialization (fires immediately on script load)
// ----------------------------------------------------------------------- //

// Initialize the base tile layer early so it loads in the background

// The five boroughs' extent, Tottenville to the north Bronx and the Hudson to eastern Queens:
// the opening view on phones and tablets.

const NYC_BOUNDS = [[40.4774, -74.2591], [40.9176, -73.7004]];

// The stacked phone and tablet layout's breakpoint; the same one as its block in _de-custom.scss.

const STACKED_LAYOUT = window.matchMedia('(max-width: 959.98px)');

// The desktop opening view, which Reset zoom returns to on desktop.

const DESKTOP_CENTER = [40.700142, -73.921546];
const DESKTOP_ZOOM = 11;

// Data-layer fill opacities before the visitor touches the map's opacity control. The control
// multiplies resting and hover fills alike (DE.map.fillScale), so a hovered area stays as much
// stronger than its neighbours as it was, up to fully opaque.

const CHOROPLETH_FILL = 0.65;
const CHOROPLETH_HOVER_FILL = 0.9;
const BUBBLE_FILL = 0.9;
const BUBBLE_HOVER_FILL = 1;

const fillOpacityFor = (base) => Math.min(1, base * DE.map.fillScale);

// The resting fill of the layer on the map now, which is what the slider shows: the circles on
// the bubble map, the areas otherwise.

const currentFillBase = () => (currentBubbleMarkers.length ? BUBBLE_FILL : CHOROPLETH_FILL);

// Set by addMapControls; a render calls it so the slider shows the new layer's opacity.

let syncMapControls = () => {};

// Share of the map an open view covers before the page is scrolled.

const SHEET_SHARE = 0.45;

// Zoom levels the map steps out when a view opens over a map the visitor has zoomed or panned
// (and back in when it closes). 0 keeps their zoom; showing the same area in the 55% left would
// take about 0.86.

const SHEET_ZOOM_STEP = 0;

// How far (in screen px) the centre must drift from the last fit before the map counts as moved.
// Leaflet's own resizes round its centre by a fraction of a pixel (0.5px measured about 1.4s
// after load), which an exact comparison read as the visitor panning.

const MOVED_THRESHOLD_PX = 4;

// ----------------------------------------------------------------------- //
// stacked layout: map height and fit
// ----------------------------------------------------------------------- //

// Below lg the map is pinned and fills the screen between the card and the legend + tab bar, so
// with no view open nothing is left blank under it. An open view is pulled up over the bottom
// SHEET_SHARE of the map, and the city is fitted into the part still showing. Runs at load, on
// resize, and from de-tab-content.js when a view opens or closes. It re-fits only when the
// map's size or the overlap changed, so a toolbar showing or hiding does not undo a pan.
// Once the visitor has zoomed or panned, it stops re-fitting: opening or closing a view keeps
// their zoom (less SHEET_ZOOM_STEP) and keeps the point at the middle of the visible map there.

let stackedLayoutKey = null;
let stackedOverlap = null;
let fittedView = null;
let screenHeightProbe = null;

const layoutStackedMap = () => {

    const wrapper = document.querySelector('.de-wrapper');
    if (!currentMap || !wrapper) return;

    // Leaving the stacked layout: drop its sizing and hand the map back to the desktop CSS.

    if (!STACKED_LAYOUT.matches) {
        if (stackedLayoutKey === null) return;
        stackedLayoutKey = null;
        wrapper.classList.remove('de-sheet-open');
        wrapper.style.removeProperty('--de-map-height');
        wrapper.style.removeProperty('--de-sheet-overlap');
        currentMap.invalidateSize();
        return;
    }

    // The small viewport height (svh) rather than innerHeight, which grows and shrinks as a
    // mobile browser's toolbar hides and shows. Browsers without svh fall back to vh.

    if (!screenHeightProbe) {
        screenHeightProbe = document.createElement('div');
        screenHeightProbe.style.cssText = 'position:fixed;top:0;width:0;visibility:hidden;pointer-events:none;height:100vh;height:100svh';
        document.body.appendChild(screenHeightProbe);
    }
    const screenHeight = screenHeightProbe.getBoundingClientRect().height;

    // The map's place in the page is the card's bottom edge: the map itself is sticky, so its own
    // position reads 0 once the page has scrolled. The card is measured as if its details were
    // closed: open details push the map down the page rather than shrink it, and nothing re-runs
    // this when they open or close, so a resize while they were open (one fires ~1.2s after load)
    // left the map sized for them, with a gap under it once they closed.

    const card = document.querySelector('.de-main-details');
    const details = document.getElementById('detailsContent');
    const legend = document.querySelector('.de-legend');
    const tabBar = document.querySelector('.de-tabs-nav');
    const detailsHeight = details ? details.getBoundingClientRect().height : 0;
    const mapTop = card.getBoundingClientRect().bottom + window.scrollY - detailsHeight;
    const mapHeight = Math.max(200, Math.round(screenHeight - mapTop - legend.offsetHeight - tabBar.offsetHeight));

    const sheetOpen = document.querySelector('.de-tabs')?.classList.contains('has-open-panel');
    const overlap = sheetOpen ? Math.round(mapHeight * SHEET_SHARE) : 0;

    const key = mapHeight + '/' + overlap;
    if (key === stackedLayoutKey) return;
    stackedLayoutKey = key;

    // The visitor has moved the map if it no longer shows the view this function last fitted.
    // Read the point at the middle of the visible part (above any overlap) before resizing.
    // Only once there is a fitted view: Leaflet caches the first size getSize() reads, and
    // invalidateSize() cannot refresh it until the map has a view, so reading it before the
    // first fit pins the pre-layout height and the fit centres in the wrong box.

    let anchor = null;
    if (fittedView !== null) {
        const before = currentMap.getSize();
        const moved = currentMap.getZoom() !== fittedView.zoom ||
            currentMap.latLngToContainerPoint(fittedView.center).distanceTo(before.divideBy(2)) > MOVED_THRESHOLD_PX;
        if (moved) anchor = currentMap.containerPointToLatLng([before.x / 2, (before.y - stackedOverlap) / 2]);
    }
    const previousOverlap = stackedOverlap;
    stackedOverlap = overlap;

    wrapper.style.setProperty('--de-map-height', mapHeight + 'px');
    wrapper.style.setProperty('--de-sheet-overlap', overlap + 'px');
    wrapper.classList.toggle('de-sheet-open', sheetOpen);
    currentMap.invalidateSize();

    // Moved: keep the zoom (stepping it by SHEET_ZOOM_STEP as a view opens or closes) and put the
    // anchor back at the middle of the visible part, which sits overlap / 2 above the map's centre.

    if (anchor) {
        const step = overlap > previousOverlap ? -SHEET_ZOOM_STEP : overlap < previousOverlap ? SHEET_ZOOM_STEP : 0;
        currentMap.setView(anchor, currentMap.getZoom() + step, { animate: false });
        currentMap.panBy([0, overlap / 2], { animate: false });
        return;
    }

    fitStackedCity(sheetOpen, overlap);

};

// Fits the city into the part of the stacked map an open view leaves showing. With a view open,
// the fit trims its outer edges (pad -0.1) so it draws larger in the smaller space; with none
// open the whole city fits. Records the fit so layoutStackedMap can tell a visitor's pan from
// its own view. Also Reset zoom's target below lg.

const fitStackedCity = (sheetOpen, overlap) => {

    const bounds = L.latLngBounds(NYC_BOUNDS);
    currentMap.fitBounds(sheetOpen ? bounds.pad(-0.1) : bounds, { paddingBottomRight: [0, overlap], animate: false });
    fittedView = { zoom: currentMap.getZoom(), center: currentMap.getCenter() };

};

window.addEventListener('resize', layoutStackedMap);

// Creates the shared Leaflet base map once and reuses it across renders.

const initBaseMap = () => {

    // Skip re-initialization when the base Leaflet instance already exists.

    if (currentMap) return; // already initialized

    // Half-step zoom lets the fitted view (layoutStackedMap) land between levels: the whole city
    // needs about 814x845px at zoom 11, so whole steps would often leave it a full level too small.

    currentMap = L.map('map', {
        zoomControl: false,
        zoomSnap: 0.5
    });

    // Below lg the stacked layout sizes the map and fits the city (layoutStackedMap); the desktop
    // view keeps its fixed centre and zoom. The first stacked fit waits for DOMContentLoaded:
    // de-tab-content.js only sets .has-open-panel then, so fitting now would paint a fit with no
    // overlap and re-fit visibly once the open view is known.

    if (STACKED_LAYOUT.matches) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', layoutStackedMap);
        } else {
            layoutStackedMap();
        }
    } else {
        currentMap.setView(DESKTOP_CENTER, DESKTOP_ZOOM);
    }

    addMapControls();

    // A click on the map away from any area or bubble clears the selection. Clicks on the
    // selectable shapes stop propagation in their own handlers, so they never reach this one, and
    // the controls' container blocks clicks from reaching the map (addMapControls).

    currentMap.on('click', clearMapSelection);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}' + (L.Browser.retina ? '@2x.png' : '.png') + '?key=cb1_2vaf_1_f87644104deb54c869cef554', {
        attribution:'&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>, &copy; <a href="https://carto.com/attributions">CARTO</a>',
        crossOrigin: true,
        subdomains: 'abcd',
        minZoom: 7
    }).addTo(currentMap);

    debugLog("* initBaseMap: tile layer ready");

};

// ----------------------------------------------------------------------- //
// map controls: zoom, reset, data-layer fill
// ----------------------------------------------------------------------- //

// Returns the map to the view a page load gives: the fitted city below lg, the fixed desktop
// view above it.

const resetMapView = () => {

    if (STACKED_LAYOUT.matches) {
        const sheetOpen = document.querySelector('.de-tabs')?.classList.contains('has-open-panel');
        fitStackedCity(sheetOpen, stackedOverlap || 0);
    } else {
        currentMap.setView(DESKTOP_CENTER, DESKTOP_ZOOM);
    }

};

// Re-applies the fill settings to the layers on the map now. The choropleth's style function
// reads DE.map.fillScale, so resetStyle re-runs it; on the bubble map the setting governs the
// circles only (Chris, 2026-11-12), and at 0 they come off the map so an invisible circle
// cannot still open a popup or catch a hover.

const applyFillSettings = () => {

    if (!currentMap) return;

    if (currentBubbleMarkers.length) {

        currentBubbleMarkers.forEach(circle => {
            if (DE.map.fillScale === 0) {
                currentMap.removeLayer(circle);
            } else {
                circle.setStyle({ fillOpacity: fillOpacityFor(BUBBLE_FILL) });
                circle.addTo(currentMap);
            }
        });

    } else if (currentGeojsonLayer?.options?.style) {

        currentGeojsonLayer.resetStyle();

    }

    // Both branches restyle every shape, the selected one included, so outline it again.

    showMapSelection(selectedGeoID());
};

// Adds Leaflet's zoom control and one control of the explorer's own beneath it: Reset zoom, and
// an eye button that hides the data layer, with an opacity slider for that layer folded out
// beside it. The purpose of the last two is to let people see the basemap and the boundaries
// unobscured (Chris, 2026-11-12). Buttons rather than Leaflet's <a role="button">, so Space works
// as well as Enter. Below lg the corner is the map's own; from lg up _de-custom.scss moves it
// beside the details card, which covers it.

const addMapControls = () => {

    const zoomControl = L.control.zoom({ position: 'topleft' }).addTo(currentMap);

    // hover-hints.js gives every button in this stack the explorer's own hint, so the
    // browser's title tooltip comes off Leaflet's zoom links (Chris, 2026-11-13). Removed
    // after creation rather than by passing an empty title, because Leaflet sets the
    // links' aria-label from the same option.

    zoomControl.getContainer().querySelectorAll('a').forEach(link => link.removeAttribute('title'));

    const MapToolsControl = L.Control.extend({

        options: { position: 'topleft' },

        onAdd: () => {

            const container = L.DomUtil.create('div', 'de-map-tools');

            container.innerHTML = `
                <div class="leaflet-bar">
                    <button type="button" class="de-map-reset" aria-label="Reset zoom">
                        <i class="fas fa-undo" aria-hidden="true"></i>
                    </button>
                </div>
                <div class="leaflet-bar de-map-opacity">
                    <button type="button" class="de-map-fill-toggle" aria-label="Hide data layer" aria-pressed="false">
                        <i class="fas fa-eye" aria-hidden="true"></i>
                    </button>
                    <div class="de-map-opacity-panel" id="de-map-opacity-panel" hidden>
                        <label for="de-map-opacity-input">Opacity</label>
                        <input type="range" id="de-map-opacity-input" min="0" max="100" step="5" value="65" aria-valuetext="65%">
                        <span class="de-map-opacity-value" aria-hidden="true">65%</span>
                    </div>
                </div>`;

            // Clicks, drags and wheel turns on the control must not pan or zoom the map under it.

            L.DomEvent.disableClickPropagation(container);
            L.DomEvent.disableScrollPropagation(container);

            const opacityBox = container.querySelector('.de-map-opacity');
            const eyeButton = container.querySelector('.de-map-fill-toggle');
            const opacityPanel = container.querySelector('#de-map-opacity-panel');
            const slider = container.querySelector('#de-map-opacity-input');
            const sliderReadout = container.querySelector('.de-map-opacity-value');

            // Mirrors DE.map.fillScale onto the controls. The eye's name stays fixed and
            // aria-pressed carries its state; the icon shows the layer's state (open eye while
            // it shows), and hover-hints.js says what a click will do. The slider shows the
            // layer's actual fill opacity (65 on a choropleth by default, 90 on the bubble
            // map's circles), not the multiplier (Chris, 2026-11-13). The readout repeats it
            // on screen, for touch, where hover hints do not show; it is aria-hidden because
            // aria-valuetext already gives screen readers the value.

            const syncControls = () => {
                const isHidden = DE.map.fillScale === 0;
                eyeButton.setAttribute('aria-pressed', String(isHidden));
                eyeButton.querySelector('i').className = isHidden ? 'fas fa-eye-slash' : 'fas fa-eye';
                const opacity = Math.round(fillOpacityFor(currentFillBase()) * 100);
                slider.value = String(opacity);
                slider.setAttribute('aria-valuetext', `${slider.value}%`);
                sliderReadout.textContent = `${slider.value}%`;

                // The slider snaps to its 5-point steps, and a setting carried from one map type
                // to the other can fall between them (45 on the bubble map is 32.5 on a
                // choropleth). Move the layer to the step shown, so the number stays true.

                if (Number(slider.value) !== opacity) {
                    DE.map.fillScale = Number(slider.value) / 100 / currentFillBase();
                    applyFillSettings();
                }
            };

            syncMapControls = syncControls;

            const setFillScale = (scale) => {
                DE.map.fillScale = scale;
                syncControls();
                applyFillSettings();
            };

            container.querySelector('.de-map-reset').addEventListener('click', resetMapView);

            // Hiding sets the opacity to 0 and remembers the level it replaced; showing puts that
            // level back (Chris, 2026-11-13). A layer the slider itself took to 0 has no level to
            // return to, so it comes back at the default.

            const toggleFill = () => {
                if (DE.map.fillScale === 0) {
                    setFillScale(DE.map.fillRestore || 1);
                } else {
                    DE.map.fillRestore = DE.map.fillScale;
                    setFillScale(0);
                }
            };

            slider.addEventListener('input', () => {
                DE.map.fillRestore = 1;
                setFillScale(Number(slider.value) / 100 / currentFillBase());
            });

            // The slider stays folded behind the eye until wanted (Chris, 2026-11-13). It opens
            // on hover, on keyboard focus reaching the eye (so the next Tab reaches the slider),
            // and on a first tap of the eye. It closes when the pointer and the focus have both
            // left, on a press outside it, and on Escape.

            const setPanelOpen = (isOpen) => {
                opacityPanel.hidden = !isOpen;
            };

            const closeUnlessInUse = () => {
                if (!opacityBox.matches(':hover') && !opacityBox.contains(document.activeElement)) {
                    setPanelOpen(false);
                }
            };

            opacityBox.addEventListener('mouseenter', () => setPanelOpen(true));
            opacityBox.addEventListener('mouseleave', closeUnlessInUse);

            // Escape moves focus back to the eye, which would open the panel again at once; this
            // flag lets that one focus through without reopening it.

            let reopenOnFocus = true;

            eyeButton.addEventListener('focus', () => {
                if (reopenOnFocus) setPanelOpen(true);
            });

            // relatedTarget is where focus went; null means it left the page or went to the map.

            opacityBox.addEventListener('focusout', (e) => {
                if (!opacityBox.contains(e.relatedTarget) && !opacityBox.matches(':hover')) {
                    setPanelOpen(false);
                }
            });

            // Whether the panel was already open when this press began. A mouse has opened it
            // by hovering first, so its click hides or shows. A tap opens it during the tap
            // itself (the browser's emulated mouseenter, then focus), so the first tap only
            // leaves it open and the next one hides or shows. A keyboard press has no
            // pointerdown and arrives as a click with detail 0, which always hides or shows.

            let panelOpenAtPress = false;

            eyeButton.addEventListener('pointerdown', () => {
                panelOpenAtPress = !opacityPanel.hidden;
            });

            eyeButton.addEventListener('click', (e) => {
                if (e.detail !== 0 && !panelOpenAtPress) {
                    setPanelOpen(true);
                } else {
                    toggleFill();
                }
                panelOpenAtPress = !opacityPanel.hidden;
            });

            // A press hover-hints.js already used to dismiss a hint is skipped, so one Escape
            // does one thing, as de-tab-content.js does.

            opacityBox.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && !e.defaultPrevented && !opacityPanel.hidden) {
                    setPanelOpen(false);
                    reopenOnFocus = false;
                    eyeButton.focus();
                    reopenOnFocus = true;
                }
            });

            // Capture phase, so a press on the map closes it even where Leaflet handles the event.

            document.addEventListener('pointerdown', (e) => {
                if (!opacityBox.contains(e.target)) setPanelOpen(false);
            }, true);

            syncControls();

            return container;
        }
    });

    new MapToolsControl().addTo(currentMap);

};

// ----------------------------------------------------------------------- //
// Clear existing bubbles from the map
// ----------------------------------------------------------------------- //

// Removes any bubble overlays left from number-map rendering.

const clearBubbles = () => {

    currentBubbleMarkers.forEach(marker => {
        currentMap.removeLayer(marker);
    });
    currentBubbleMarkers = [];

};

// ----------------------------------------------------------------------- //
// shared render helpers
// ----------------------------------------------------------------------- //

// Builds a plain object mapping each row's GeoID to the row itself, for O(1) lookup when joining data onto GeoJSON features.

const createDataLookup = (data) => {

    const dataLookup = {};
    data.forEach(item => {
        dataLookup[item.GeoID] = item;
    });
    return dataLookup;

};

// Reuses the base map instance while clearing old geometry overlays between renders.

const resetMapForRender = () => {

    mapRenderGeneration += 1;

    detachMapInterop();

    // The outgoing render's selection drawer holds its discarded layers; the incoming render
    // installs its own and redraws the selection once its geometry is on the map.

    showMapSelection = () => {};
    drawSelectionOutline(null);

    // The outgoing render's hover text describes geography that is about to disappear, and with
    // the interop detached no mouseout can clear it — so clear it here, at the render boundary.

    clearHoverUI();

    // Likewise the unmapped-measure hint: it points at the tab bar on behalf of the outgoing
    // render, so a move to a mapped measure must not leave it pointing at nothing.

    clearVisBarHighlight();

    // Restore the legend and the export control by default; only the unmapped renderer hides them,
    // and it does so after calling this, so a mapped measure always gets them back.

    setMapLegendVisible(true);
    setSaveMapVisible(true);

    clearBubbles();
    initBaseMap();

    // Popups opened with L.popup().openOn(map) — the citywide-only and unmapped messages — belong
    // to no layer, so removing the geometry below does not take them with it. Without this, the
    // outgoing render's message stays open on top of the incoming one: switching from an unmapped
    // measure to a mapped one left "Data not mapped for this indicator" sitting over a working
    // choropleth (observed on ?id=73, measures 138/326/327).

    currentMap.closePopup();

    if (currentGeojsonLayer) {
        currentMap.removeLayer(currentGeojsonLayer);
        currentGeojsonLayer = null;
    }

    return currentMap;

};

// Calculates legend bounds from the currently filtered map rows.

const getMapStats = (data) => {

    const values = data.map(d => d.Value).filter(v => v != null);
    return {
        values,
        minValue: values.length ? Math.min(...values) : 0,
        maxValue: values.length ? Math.max(...values) : 0
    };
};

// Prints current legend endpoints using the active display units.

const setMapLegendValues = (minValue, maxValue, digits) => {

    const minFormatted = minValue.toLocaleString(undefined, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits
    }) + displayType;
    const maxFormatted = maxValue.toLocaleString(undefined, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits
    }) + displayType;

    // displayType is the indicator metadata's unit text, from EHDP-data (audit A-076).

    document.getElementById('minVal').innerHTML = DOMPurify.sanitize(minFormatted);
    document.getElementById('maxVal').innerHTML = DOMPurify.sanitize(maxFormatted);

    // Screen readers can't infer a data range from a color gradient; describe it in words instead.

    document.getElementById('viridisRect').setAttribute('aria-label', `Legend: ${minFormatted} (low) to ${maxFormatted} (high)`);

};

// Uses a reversed Viridis scale so larger values remain visually darker.

const createColorScale = (minValue, maxValue) => {
    return d3.scaleSequential()
        .domain([maxValue, minValue])
        .interpolator(d3.interpolateViridis);
};

// Centralizes map value formatting for tooltips, legend hover, and popups.

const formatMapValue = (value, digits) => {

    return value != null
        ? value.toLocaleString(undefined, {
            minimumFractionDigits: digits,
            maximumFractionDigits: digits
        }) + displayType
        : '—';

};

// Builds shared popup markup for both choropleth polygons and bubble markers.

const createMapPopupContent = (properties, metadata, options = {}) => {

    const requireGeoRank = options.requireGeoRank ?? true;
    const valueDigits = options.valueDigits ?? 1;

    if (requireGeoRank && !properties.GeoRank) return;

    if (!requireGeoRank && properties.Value == null && !properties.GeoRank) {
        return;
    }

    const note = properties.Note && properties.Note.length > 1
        ? `<div class="popup-note">${properties.Note}</div>`
        : '';

    // The name, display type and note are EHDP-data text, which is published without review (audit N-120).

    return DOMPurify.sanitize(`
        <div class="popup-content">
            <div class="popup-header">
                <strong>${properties.Geography}</strong>
            </div>
            <div class="popup-body">
                <div class="popup-row">
                    <div class="popup-indicator">
                        ${DE.indicator.indicator.IndicatorName}
                        <div class="popup-period">(${properties.TimePeriod || 'Unknown'})</div>
                    </div>
                    <div class="popup-value">
                        <span class="value-number">${formatMapValue(properties.Value, valueDigits)}</span>
                        <span class="value-unit">${metadata[0].DisplayType.toLowerCase()}</span>
                    </div>
                </div>
            </div>
            ${note}
        </div>
    `);

};


// Shows or hides the whole legend overlay — gradient, endpoints, tick and hover readout together.
// The unmapped state has no values, no range and nothing to hover, and a gradient bar left on
// screen with blank endpoints still implies a scale that doesn't exist.

const setMapLegendVisible = (visible) => {
    document.querySelector('.de-legend')?.classList.toggle('d-none', !visible);
};

// Shows or hides the Save map control. The export path (print-map.js) builds its own off-screen
// Leaflet map from DE.map.filteredMapData, so on an unmapped measure it renders the citywide value
// as a bubble with a viridis legend — mapped-looking output for data the screen has just said is
// not mapped. Rather than teach that path a third render mode, withhold the control that can only
// produce a misleading artifact. d-none, so it leaves the tab order too.

const setSaveMapVisible = (visible) => {
    document.getElementById('deSaveMapButton')?.classList.toggle('d-none', !visible);
};

// Resets the legend hover panel to its idle, no-selection state. Module-level rather than
// per-render because it depends on nothing a render supplies, and resetMapForRender() needs
// it before the incoming render's helpers exist.

const clearHoverUI = () => {

    document.getElementById('hoveredGeo').textContent = 'Hover for details';
    document.getElementById('hoveredValue').textContent = '';
    document.getElementById('hoveredUnits').textContent = '';
    document.getElementById('legend-tick').style.display = 'none';

};

// Coordinates legend hover text and tick placement with hovered map features.

const createHoverUIHelpers = (metadata, minValue, maxValue, digits) => {

    // Converts a value into a 0-100 percent position along the legend's color range.

    const calculatePercent = (x) => {
        const range = maxValue - minValue;
        if (range === 0 || x == null) return 0;
        return 100 * (x - minValue) / range;
    };

    // Updates the legend hover panel and tick position to reflect the hovered feature.

    const updateHoverUI = (props) => {

        document.getElementById('hoveredGeo').textContent = props.Geography || 'Unknown';
        document.getElementById('hoveredValue').textContent = formatMapValue(props.Value, digits);
        document.getElementById('hoveredUnits').textContent = metadata[0].DisplayType.toLowerCase();

        const legendTick = document.getElementById('legend-tick');

        // Keep no-data hover text visible without drawing a stray tick on the legend.

        if (props.Value == null) {
            legendTick.style.display = 'none';
            return;
        }

        legendTick.style.display = 'block';
        document.querySelector('.viridis-tick').style.left = calculatePercent(props.Value) + '%';

    };

    return {
        updateHoverUI,
        calculatePercent
    };
};

// Copies filtered indicator rows onto matching geometry features before rendering.
// Both branches build a new properties object rather than writing into the existing one:
// topojson.feature() hands back the *cached* topology's own properties objects (by
// reference), so an in-place write would leak this render's data into every later render
// of the same geotype. See loadMapGeojson below.

const attachDataToGeojsonFeatures = (geojson, dataLookup) => {

    geojson.features.forEach((feature) => {

        const geoID = feature.properties.GEOCODE;
        const matchedData = dataLookup[geoID];

        feature.properties = matchedData
            ? { ...feature.properties, ...matchedData }
            : { ...feature.properties, dataValue: null };

    });
    return geojson;

};

// Fetches the geotype's TopoJSON, converts it to GeoJSON, and joins the filtered rows onto its features.
// The fetch + JSON parse is cached per geotype for the session — the geometry never changes, while
// this ran on every measure, time-period, and geography change. topojson.feature() still runs per
// render, rebuilding the GeoJSON wrapper so each render gets its own features to attach data to.

const loadMapGeojson = (topoFile, dataLookup) => {

    return loadOnce(topoFile, () =>
        fetch(`${data_repo}${data_branch}/geography/${topoFile}`).then(response => response.json())
    )
        .then(topology => {
            const geojson = topojson.feature(topology, topology.objects.collection);
            return attachDataToGeojsonFeatures(geojson, dataLookup);
        });
};

// ----------------------------------------------------------------------- //
// citywide-only handling
// ----------------------------------------------------------------------- //

// Builds popup markup specifically for citywide-only data

const createCitywidePopupContent = (citywideData, metadata) => {

    // Sanitized for the same reason as createMapPopupContent (audit N-120).

    return DOMPurify.sanitize(`
        <div class="popup-content">
            <div class="popup-header">
                <strong>NYC</strong>
            </div>
            <div class="popup-body">
                <div class="popup-row">
                    <div class="popup-indicator">
                        ${DE.indicator.indicator.IndicatorName}
                        <div class="popup-period">(${citywideData.TimePeriod || 'Unknown'})</div>
                    </div>
                    <div class="popup-value">
                        <span class="value-number">${citywideData.Value}</span>
                        <span class="value-unit">${metadata[0].DisplayType.toLowerCase()}</span>
                    </div>
                </div>
            </div>
            <div class="popup-note fs-xs">This dataset isn't available broken down by neighborhood.</div>
        </div>
    `);

};

// Roughly lower Manhattan — anchors the citywide popup over the middle of the city.

const CITYWIDE_POPUP_LATLNG = [40.711409, -74.016813];

// Sends the user to the trend tab, consuming the one-shot per-indicator-load flag.
// A citywide-only indicator has nothing to show per neighborhood, so the map nudges the
// user to the trend view — but only once per indicator load. Otherwise every measure/geo/
// time re-render, and every re-click on the popup, would keep overriding whatever tab the
// user actually picked. See citywideTrendDefaultPending in global.js.

const switchToTrendTabOnce = () => {

    if (!DE.map.citywideTrendDefaultPending) return;

    DE.map.citywideTrendDefaultPending = false;

    const element = document.getElementById('v-pills-trends-tab');

    if (element) {

        element.click();

    } else {

        console.warn("Trend tab element not found for citywide map click-through.");

    }
};

// Opens the citywide popup at the city center and nudges the user to the trend tab.

const handleCitywideOnly = (map, data, metadata) => {

    L.popup()
        .setLatLng(CITYWIDE_POPUP_LATLNG)
        .setContent(createCitywidePopupContent(data[0], metadata))
        .openOn(map);

    switchToTrendTabOnce();

};

// ----------------------------------------------------------------------- //
// unmapped-measure handling
// ----------------------------------------------------------------------- //

// Distinct from the citywide-only case above, and deliberately so. There, the catalog holds a
// citywide value and the map draws it. Here the catalog says the measure has no map at all — a null
// GeoType in VisOptions[0].Map — while its Table and Trend views hold real data at real
// geographies. So the map says that plainly and points at the tabs that do have something, rather
// than colouring a one-number citywide choropleth that would read as the mapped answer.
// See withCitywideMapFallback in global.js and fresh audit §4.12.

const UNMAPPED_MAP_MESSAGE = 'Data not mapped for this indicator. Click or tap on the visualization bar for other data views.';

// Flat gray, based on the bubble map's base-polygon fill but opaque enough to read as a deliberate
// shape rather than a failed render.

const UNMAPPED_POLYGON_STYLE = {
    fillColor: '#d9d9d9',
    weight: 1,
    color: '#999',
    fillOpacity: 0.6
};

// Message-only popup: no header, no value row, nothing that implies a measurement.

const createUnmappedPopupContent = () => `
    <div class="popup-content">
        <div class="popup-note">${UNMAPPED_MAP_MESSAGE}</div>
    </div>
`;

// Shows the unmapped hint — the message popup and the outline on the bar it refers to — consuming
// the one-shot flag so both halves appear and disappear together.
//
// Both are gated, not just the outline. Without the flag, every measure/geo/time re-render would
// re-apply an outline the user had already dismissed, which is the failure switchToTrendTabOnce
// guards against for the same reason. But gating only the outline splits the hint in two: the popup
// reopened on every re-render while the outline did not, so after a Time change the message read
// "click the visualization bar" with nothing highlighted. A re-render now leaves the gray polygon
// speaking for itself, which it can. See unmappedHintPending in global.js.

const showUnmappedHintOnce = (map) => {

    if (!DE.map.unmappedHintPending) return;

    DE.map.unmappedHintPending = false;

    L.popup()
        // Anchored to the map's own view centre, not the shared CITYWIDE_POPUP_LATLNG (lower
        // Manhattan, which sits on the West Side shoreline and put the popup over the Hudson with
        // its body across New Jersey) and not the polygon's bounding-box centre either — Staten
        // Island drags that south-west onto the harbour. This message is about the view rather than
        // about a place, so the centre of the view is where it belongs, and it stays centred in
        // both the desktop and mobile layouts.
        .setLatLng(map.getCenter())
        .setContent(createUnmappedPopupContent())
        .openOn(map);

    document.getElementById('v-pills-tab')?.classList.add('vis-bar-required');

};

// Drops the outline. Called both by the bar's own click handler and from every render boundary, so
// moving to a measure that *is* mapped can't leave a hint pointing at nothing.

const clearVisBarHighlight = () => {
    document.getElementById('v-pills-tab')?.classList.remove('vis-bar-required');
};

// Bound once, on the bar container rather than its five links, so any click inside the bar
// dismisses the hint — including the Data Sources link and the mobile Take Action button.

const bindVisBarHighlightDismissal = () => {
    document.getElementById('v-pills-tab')?.addEventListener('click', clearVisBarHighlight);
};

// Draws the citywide outline in gray with no value, no legend range, and an automatic message.
// Tolerates a missing `metadata` entirely: when none of an indicator's measures is mapped, the
// default map metadata is empty and showMap's resolveMapMetadata (measures.js) hands this an empty
// array. A lone unmapped measure in an otherwise mapped indicator arrives with its own
// MapUnavailable entry instead.

const renderUnmappedCitywide = (metadata) => {

    debugLog("** renderMap: no map available for this measure, rendering unmapped citywide");

    const map = resetMapForRender();
    const generation = mapRenderGeneration;

    // ----- hide the legend ----- //

    // Blanking the endpoints alone left a viridis gradient on screen with no numbers against it,
    // which reads as a scale whose labels failed to load. There is no range here, so the whole
    // overlay goes — and with it the export control, which would contradict the message.

    setMapLegendVisible(false);
    setSaveMapVisible(false);

    const mapRenderPromise = loadMapGeojson(getGeoFile('Citywide'), {})
        .then(geojson => {

            if (!isCurrentMapRender(generation)) return;

            // ----- add the gray citywide outline ----- //

            // No bindPopup here on purpose: a click must not reopen a message the user dismissed.

            currentGeojsonLayer = L.geoJson(geojson, {
                style: () => UNMAPPED_POLYGON_STYLE
            }).addTo(map);

            // ----- state the situation, then point at the tabs that have data ----- //

            showUnmappedHintOnce(map);

        })
        .catch(error => {

            console.log(error);

            // A newer render has replaced this map, so its failure is no longer on screen.

            if (generation === mapRenderGeneration) showLoadError(DE.state.IndicatorID);

        });

    // send info for printing

    DE.print.vizYear = undefined;
    DE.print.vizGeography = 'Citywide';
    DE.map.selectedMapMetadata = metadata?.[0] || null;
    DE.print.vizSource = metadata?.[0]?.Sources;
    DE.print.chartType = 'map';

    return mapRenderPromise;

};

// Fire immediately

initBaseMap();

if (document.readyState === 'loading') {

    document.addEventListener('DOMContentLoaded', bindVisBarHighlightDismissal);

} else {

    bindVisBarHighlightDismissal();

}

// Derives shared time/geo/measurement metadata from the filtered data, then dispatches to renderBubbleMap or renderChoroplethMap.

const renderMap = (
    data, 
    metadata
) => {

    debugLog("** renderMap");
    debugLog("** renderMap: metadata", metadata);

    // ----- drop a selection made under another boundary ----- //

    // Its GeoID would name a different place here (CD 501 and CDTA 501 are in different boroughs).
    // Runs before either renderer and before showBar, which seeds the bar chart from DE.map.selection.

    if (DE.map.selection && DE.map.selection.geoType !== DE.state.GeoType) clearMapSelection();

    // ----- bail out to the unmapped state before reading any measure fields ----- //

    // Two ways to get here with no map to draw, and both must be caught before the reads below:
    // the catalog marked this measure unmappable (MapUnavailable, set by withCitywideMapFallback,
    // and passed through by resolveMapMetadata even when the measure never entered
    // DE.lookups.mapMeasures), or none of the indicator's measures is mapped, so the default that
    // resolveMapMetadata falls back to is empty too. The second case is why this tests both — a
    // MapUnavailable test alone can never fire for it.

    if (!metadata?.[0] || metadata[0].MapUnavailable) {
        return renderUnmappedCitywide(metadata);
    }

    // ----- get unique time in data ----- //

    const mapTimes =  [...new Set(data.map(item => item.TimePeriod))];

    // ----- set metadata ----- //

    let mapGeoType = data[0]?.GeoType;
    let mapMeasurementType = metadata[0]?.MeasurementType;
    let mapTime = mapTimes[0];
    let topoFile = '';

    // ----- set geo file based on geo type ----- //

    topoFile = getGeoFile(mapGeoType);

    // ----- check if the data are citywide only ----- //

    // Guarded independently of the bail-out above: a measure can reach here with metadata present
    // but AvailableGeoTypes absent, which is a different catalog shape from an unmappable measure.

    const availableGeoTypes = metadata[0].AvailableGeoTypes || [];

    const isCitywideOnly = availableGeoTypes.length === 1 &&
                           availableGeoTypes[0] === 'Citywide';

    if (isCitywideOnly) debugLog("** renderMap: citywide only");

    // ----- determine map type based on measurement type ----- //

    const isNumberMap = mapMeasurementType.includes('number') ||
                        mapMeasurementType.includes('Number') ||
                        mapMeasurementType.includes('Total');

    if (isNumberMap) {

        debugLog("** renderMap: number map, rendering bubble map");
        return renderBubbleMap(data, metadata, mapGeoType, mapTime, topoFile, isCitywideOnly);

    } else {

        debugLog("** renderMap: choropleth map, rendering choropleth");

        // - - - choropleth map rendering - - - //

        return renderChoroplethMap(data, metadata, mapGeoType, mapTime, topoFile, isCitywideOnly);

    }
};

// ----------------------------------------------------------------------- //
// Choropleth map rendering function
// ----------------------------------------------------------------------- //

// Renders the choropleth map variant, joining data to GeoJSON polygons and wiring popup, hover, and click interactions linked to the bar chart.

const renderChoroplethMap = (data, metadata, mapGeoType, mapTime, topoFile, isCitywideOnly = false) => {

    // Percent measures show percent-formatted legends; everything else stays unitless here.

    ({ isPercent, displayUnit: displayType } = resolveMeasureDisplay(metadata[0].MeasurementType));

    const dataLookup = createDataLookup(data);
    const map = resetMapForRender();
    const generation = mapRenderGeneration;
    const { minValue, maxValue } = getMapStats(data);

    setMapLegendValues(minValue, maxValue, 1);

    const colorScale = createColorScale(minValue, maxValue);

    // Colors each polygon by its value using the shared color scale, falling back to gray when data is missing.

    const styleFeature = (feature) => {

        const value = feature.properties.Value;
        return {
            fillColor: value != null ? colorScale(value) : '#ccc',
            weight: 0.35,
            color: 'black',
            fillOpacity: fillOpacityFor(CHOROPLETH_FILL)
        };
    };

    // Assigned once the GeoJSON layer is built inside the fetch chain below. The hover helpers
    // are defined before that resolves, so they close over this binding and read it at hover time.

    let geojsonLayer = null;

    // Only one polygon is ever highlighted at a time, so tracking it lets a hover reset restyle
    // that single layer instead of sweeping every layer in the collection (~195 on NTA) on each
    // mousemove. Bar-chart hovers highlight through these same helpers via window.mapInterop,
    // so a highlight from either source lands in this tracker and gets cleared correctly.

    let highlightedLayer = null;

    // The selected polygon (see "persistent selection" above). It keeps the highlight outline when
    // a hover moves elsewhere, so every reset below skips it.

    let selectedLayer = null;

    // Draws the highlight outline on a polygon and brings it to the front of the layer stack, so
    // its neighbours' strokes don't cover it.

    const outlineLayer = (layer) => {

        layer.setStyle({
            weight: 3,
            color: '#000',
            fillOpacity: fillOpacityFor(CHOROPLETH_HOVER_FILL)
        });

        if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
            layer.bringToFront();
        }
    };

    // Applies the hover-highlight outline, clearing any previous hover highlight.

    const highlightFeature = (e) => {

        const layer = e.target;

        if (highlightedLayer && highlightedLayer !== layer && highlightedLayer !== selectedLayer) {
            geojsonLayer.resetStyle(highlightedLayer);
        }

        outlineLayer(layer);

        highlightedLayer = layer;

    };

    // Restores a layer's base style, unless it is the selected one. Falls back to the tracked layer
    // so callers that don't hold a reference (or pass a stale one) still clear the highlight that
    // is actually on screen. The hovered polygon was brought to the front, so the selected one goes
    // back in front of it.

    const resetHighlight = (layer) => {

        const target = layer ?? highlightedLayer;

        if (!target || !geojsonLayer) return;

        if (target !== selectedLayer) geojsonLayer.resetStyle(target);

        if (target === highlightedLayer) highlightedLayer = null;

        if (selectedLayer && !L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
            selectedLayer.bringToFront();
        }
    };

    // Builds popup markup for a feature, substituting the citywide popup when the data is citywide-only.

    const createPopupContent = (properties) => {

        // Use citywide-specific popup if this is citywide-only data

        if (isCitywideOnly) {
            return createCitywidePopupContent(data[0], metadata);
        }

        return createMapPopupContent(properties, metadata, {
            requireGeoRank: true,
            valueDigits: 1
        });
    };

    const { updateHoverUI } = createHoverUIHelpers(metadata, minValue, maxValue, 1);

    // What the legend panel shows when nothing is hovered: the selection, or its idle text.

    const showSelectionInLegend = () => {
        if (selectedLayer) {
            updateHoverUI(selectedLayer.feature.properties);
        } else {
            clearHoverUI();
        }
    };

    const mapRenderPromise = loadMapGeojson(topoFile, dataLookup)
        .then(geojson => {

            if (!isCurrentMapRender(generation)) return;

            // - - - lookup to match GeoID → Leaflet layer - - - //

            const geoIDtoLayer = {};

            // ----- Add the GeoJSON to the map ----- //

            geojsonLayer = L.geoJson(geojson, {

                style: styleFeature,
                onEachFeature: (feature, layer) => {
                    
                    // Store reference so we can highlight later using GeoID from chart
                    
                    const joinedGeoID = feature.properties.GeoID;
                    const featureGeoCode = feature.properties.GEOCODE;

                    // Keep a direct GeoID-to-layer map for bar-to-map hover interop.
                    // Register both joined GeoID and source GEOCODE in raw and string form.

                    [joinedGeoID, featureGeoCode].forEach((candidate) => {

                        if (candidate !== undefined && candidate !== null && candidate !== '') {
                            geoIDtoLayer[candidate] = layer;
                            geoIDtoLayer[String(candidate)] = layer;
                        }
                    });
                    
                    // - - - bind popup content - - - //

                    layer.bindPopup(createPopupContent(feature.properties));
                    
                    layer.on('click', (e) => {

                        const props = feature.properties;
                        debugLog("** click", feature.properties);

                        // Keep this click from reaching the map's own handler, which clears the
                        // selection (initBaseMap). The popup opens from the layer, so it still does.

                        L.DomEvent.stopPropagation(e);

                        if (isCitywideOnly) switchToTrendTabOnce();

                        const linkedGeoID = props.GeoID ?? props.GEOCODE;

                        if (linkedGeoID != null) toggleMapSelection(linkedGeoID);

                    });

                    layer.on('mouseover', (e) => {

                        if (isTouchInput()) return;

                        const props = feature.properties;
                        const linkedGeoID = props.GeoID ?? props.GEOCODE;
                        const hasMappedValue = props.Value != null;

                        // highlightFeature clears the previously highlighted polygon itself.

                        highlightFeature(e);

                        updateHoverUI(props);

                        // Do not push no-data geographies into the linked bar highlight.

                        setBarSelection(hasMappedValue && linkedGeoID != null ? linkedGeoID : null);

                    });
                    
                    layer.on('mouseout', (e) => {

                        resetHighlight(e.target);
                        showSelectionInLegend();

                        setBarSelection(null);

                    });
                }
            }).addTo(map);

            currentGeojsonLayer = geojsonLayer;
            syncMapControls();

            if (isCitywideOnly) handleCitywideOnly(map, data, metadata);

            // ----- publish the hover contract for bar.js ----- //

            attachMapInterop({

                highlight: (geoID) => {

                    // The lookup registers both GeoID and GEOCODE, raw and stringified, so a
                    // single fallback covers the number-vs-string mismatch between the two sources.

                    const layer = geoIDtoLayer[geoID] ?? geoIDtoLayer[String(geoID)];

                    if (!layer) return;

                    highlightFeature({ target: layer });
                    updateHoverUI(layer.feature.properties);

                },

                reset: () => {

                    // No argument: resetHighlight falls back to whichever layer is tracked, so a
                    // highlight from either source (map hover or bar chart) clears correctly.

                    resetHighlight();
                    showSelectionInLegend();

                }
            });

            // ----- draw the selection, now and on later changes ----- //

            // Outlines the polygon for a GeoID (looked up as for the bar hover above) and shows it
            // in the legend panel, unless a hover is showing there now; null removes it. A
            // selection with no polygon on this map stays in DE.map.selection and is drawn again
            // if a later render has one.

            showMapSelection = (geoID) => {

                const previous = selectedLayer;

                selectedLayer = geoID == null ? null : (geoIDtoLayer[geoID] ?? geoIDtoLayer[String(geoID)] ?? null);

                if (previous && previous !== selectedLayer && previous !== highlightedLayer) {
                    geojsonLayer.resetStyle(previous);
                }

                if (selectedLayer) outlineLayer(selectedLayer);

                const outlined = selectedLayer;

                drawSelectionOutline(outlined && ((options) => L.polygon(outlined.getLatLngs(), options)));

                if (!highlightedLayer) showSelectionInLegend();

            };

            showMapSelection(selectedGeoID());
        })
        .catch(error => {

            console.log(error);

            // A newer render has replaced this map, so its failure is no longer on screen.

            if (generation === mapRenderGeneration) showLoadError(DE.state.IndicatorID);

        });

    // send info for printing

    DE.print.vizYear = mapTime;
    DE.print.vizGeography = mapGeoType;
    DE.map.selectedMapMetadata = metadata[0] || null;
    DE.print.vizSource = metadata[0]?.Sources;
    DE.print.chartType = 'map';

    return mapRenderPromise;

};

// ----------------------------------------------------------------------- //
// Bubble map rendering function
// ----------------------------------------------------------------------- //

// Renders the number/total map variant, joining data to circle markers sized and colored by value, with popup, hover, and click interactions mirroring the choropleth map.

const renderBubbleMap = (data, metadata, mapGeoType, mapTime, topoFile, isCitywideOnly = false) => {

    const dataLookup = createDataLookup(data);
    const map = resetMapForRender();
    const generation = mapRenderGeneration;
    const { minValue, maxValue } = getMapStats(data);
    isPercent = false;
    displayType = '';

    setMapLegendValues(minValue, maxValue, 0);

    const colorScale = createColorScale(minValue, maxValue);

    const radiusScale = d3.scaleSqrt()
        .domain([minValue, maxValue])
        .range([4, 20]);

    // Styles the base polygons as light gray fill so the circle-marker bubbles remain the visual focus.

    const styleFeature = () => ({
        fillColor: '#eee',
        weight: 1,
        color: '#999',
        fillOpacity: 0.3
    });

    // Builds popup markup for a bubble or polygon, substituting the citywide popup when the data is citywide-only.

    const createPopupContent = (properties) => {

        // Use citywide-specific popup if this is citywide-only data

        if (isCitywideOnly) {
            return createCitywidePopupContent(data[0], metadata);
        }

        return createMapPopupContent(properties, metadata, {
            requireGeoRank: false,
            valueDigits: 0
        });
    };

    const { updateHoverUI } = createHoverUIHelpers(metadata, minValue, maxValue, 0);

    const mapRenderPromise = loadMapGeojson(topoFile, dataLookup)
        .then(geojson => {

            if (!isCurrentMapRender(generation)) return;

            // - - - bubble lookup for chart interop - - - //

            // Bubble-map highlighting works on the circle markers, not the gray base polygons,
            // so this map needs no GeoID → polygon-layer lookup of its own.

            const circleMarkers = [];

            // Only one bubble is highlighted at a time. Tracking it here — rather than in each
            // handler — means a map hover and a bar-chart hover clear each other correctly,
            // the same way highlightedLayer works for the choropleth.

            let highlightedMarker = null;

            // The selected bubble (see "persistent selection" above). It keeps the highlight style
            // when a hover moves elsewhere, so the resets below skip it.

            let selectedMarker = null;

            // Draws the highlight style on a marker entry, or restores its base style.

            const outlineMarker = (markerEntry) => {
                markerEntry.marker.setStyle({
                    weight: 3,
                    color: '#000',
                    fillOpacity: fillOpacityFor(BUBBLE_HOVER_FILL)
                });
            };

            const restoreMarker = (markerEntry) => {
                markerEntry.marker.setStyle({ ...markerEntry.originalStyle, fillOpacity: fillOpacityFor(BUBBLE_FILL) });
            };

            // Applies the hover-highlight style to a marker entry, clearing any previous hover.

            const highlightMarker = (markerEntry) => {

                if (!markerEntry || markerEntry === highlightedMarker) {
                    return;
                }

                if (highlightedMarker && highlightedMarker !== selectedMarker) restoreMarker(highlightedMarker);

                outlineMarker(markerEntry);

                highlightedMarker = markerEntry;

            };

            // Restores whichever marker is currently highlighted, whoever highlighted it, unless
            // it is the selected one.

            const resetMarkerHighlight = () => {

                if (!highlightedMarker) return;

                if (highlightedMarker !== selectedMarker) restoreMarker(highlightedMarker);

                highlightedMarker = null;

            };

            // What the legend panel shows when nothing is hovered: the selection, or its idle text.

            const showSelectionInLegend = () => {
                if (selectedMarker) {
                    updateHoverUI(selectedMarker.row);
                } else {
                    clearHoverUI();
                }
            };

            // ----- Add the GeoJSON overlay (light gray polygons) ----- //

            const geojsonLayer = L.geoJson(geojson, {

                style: styleFeature,
                onEachFeature: (feature, layer) => {

                    layer.bindPopup(createPopupContent(feature.properties));

                    if (isCitywideOnly) layer.on('click', switchToTrendTabOnce);

                }
            }).addTo(map);

            currentGeojsonLayer = geojsonLayer;

            // ----- Add bubbles on top ----- //

            data.forEach(item => {

                if (item.Lat != null && item.Long != null && item.Value != null) {

                    const latlng = [item.Lat, item.Long];
                    const circle = L.circleMarker(latlng, {
                        radius: radiusScale(item.Value),
                        fillColor: colorScale(item.Value),
                        color: '#333',  // dark stroke
                        weight: 1,
                        opacity: 1,
                        fillOpacity: fillOpacityFor(BUBBLE_FILL)
                    });

                    // Off the map while the visitor has the data layer hidden (applyFillSettings
                    // adds it back); tracked either way, for cleanup and for that re-add.

                    if (DE.map.fillScale !== 0) circle.addTo(map);

                    currentBubbleMarkers.push(circle);

                    circle.bindPopup(createPopupContent(item));

                    // Store reference for chart interop. `row` is kept so a bar-driven highlight
                    // can fill the legend panel from the same source the map's own hover uses.

                    const markerEntry = {
                        geoID: item.GeoID,
                        marker: circle,
                        row: item,
                        originalStyle: {
                            radius: radiusScale(item.Value),
                            fillColor: colorScale(item.Value),
                            color: '#333',
                            weight: 1,
                            opacity: 1
                        }
                    };

                    circleMarkers.push(markerEntry);

                    // - - - Add hover and click interactions to bubbles - - - //

                    circle.on('click', (e) => {

                        debugLog("** click", item);

                        // Keep this click from reaching the map's own handler, which clears the
                        // selection (initBaseMap). A click on the gray areas under the bubbles
                        // does reach it: on this map the bubbles are what a click selects.

                        L.DomEvent.stopPropagation(e);

                        if (isCitywideOnly) switchToTrendTabOnce();

                        toggleMapSelection(item.GeoID);

                    });

                    circle.on('mouseover', (e) => {

                        if (isTouchInput()) return;

                        highlightMarker(markerEntry);

                        updateHoverUI(item);

                        setBarSelection(item.GeoID);

                    });

                    circle.on('mouseout', (e) => {

                        resetMarkerHighlight();

                        showSelectionInLegend();

                        setBarSelection(null);

                    });
                }
            });

            syncMapControls();

            if (isCitywideOnly) handleCitywideOnly(map, data, metadata);

            // ----- publish the hover contract for bar.js ----- //

            attachMapInterop({

                highlight: (geoID) => {

                    const markerEntry = circleMarkers.find(c => c.geoID === geoID);

                    if (!markerEntry) return;

                    highlightMarker(markerEntry);
                    updateHoverUI(markerEntry.row);

                },

                reset: () => {
                    resetMarkerHighlight();
                    showSelectionInLegend();
                }
            });

            // ----- draw the selection, now and on later changes ----- //

            // As on the choropleth: outlines the bubble for a GeoID and shows it in the legend
            // panel unless a hover is showing there; null removes it. A geography with no bubble
            // on this map (no value, or no coordinates) stays selected and draws nothing.

            showMapSelection = (geoID) => {

                const previous = selectedMarker;

                selectedMarker = geoID == null ? null : (circleMarkers.find(c => String(c.geoID) === String(geoID)) ?? null);

                if (previous && previous !== selectedMarker && previous !== highlightedMarker) restoreMarker(previous);

                if (selectedMarker) outlineMarker(selectedMarker);

                // No outline while the eye has taken the bubbles off the map (applyFillSettings).

                const outlined = DE.map.fillScale === 0 ? null : selectedMarker?.marker;

                drawSelectionOutline(outlined && ((options) =>
                    L.circleMarker(outlined.getLatLng(), { ...options, radius: outlined.getRadius() })
                ));

                if (!highlightedMarker) showSelectionInLegend();

            };

            showMapSelection(selectedGeoID());
        })
        .catch(error => {

            console.log(error);

            // A newer render has replaced this map, so its failure is no longer on screen.

            if (generation === mapRenderGeneration) showLoadError(DE.state.IndicatorID);

        });

    // send info for printing

    DE.print.vizYear = mapTime;
    DE.print.vizGeography = mapGeoType;
    DE.map.selectedMapMetadata = metadata[0] || null;
    DE.print.vizSource = metadata[0]?.Sources;
    DE.print.chartType = 'bubble-map';

    return mapRenderPromise;

};