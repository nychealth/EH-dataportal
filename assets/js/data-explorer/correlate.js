// ======================================================================= //
// correlate.js
// ======================================================================= //

// console.log(">> correlate.js");

// Correlate scatterplot rendering, note handling, and CSV export

// ----------------------------------------------------------------------- //
// resize helpers
// ----------------------------------------------------------------------- //

let correlateResizeEventRegistered = false;

// Starting legend column count: more than the five boroughs, so the first layout is one row.

const CORRELATE_LEGEND_MAX_COLUMNS = 6;

// Space between legend columns when predicting a layout. Vega's default columnPadding is
// 10, but the rendered gap measured ~11.5px (397px actual against 391 predicted at five
// columns, 2026-10-15), so 12 keeps the prediction on the wide side: the legend can wrap
// a pixel early but not clip.

const CORRELATE_LEGEND_COLUMN_GAP = 12;


// Measures the rendered legend's entries and the room the chart leaves for them.
//
// On a tab click the chart renders before Bootstrap reveals its pane, so the pane is laid
// out invisibly for the measurement, as getChartContainerWidth does, and restored in the
// same task so the browser never paints that state. Returns null when there is nothing to
// measure, including when an ancestor of the pane is hidden too.

const measureCorrelateLegend = () => {

    const svg = document.querySelector('#links svg');
    const pane = svg?.closest('.tab-pane');

    if (!svg || !pane) return null;

    const hidden = svg.getBoundingClientRect().width === 0;
    const priorDisplay = pane.style.display;
    const priorVisibility = pane.style.visibility;

    if (hidden) {
        pane.style.display = 'block';
        pane.style.visibility = 'hidden';
    }

    // One entry is one symbol plus one label, in the same order in both lists.

    const svgRect = svg.getBoundingClientRect();
    const symbols = [...svg.querySelectorAll('.role-legend-symbol path')];
    const labels = [...svg.querySelectorAll('.role-legend-label text')];

    const entries = symbols.map((symbol, i) => ({
        left: symbol.getBoundingClientRect().left,
        right: labels[i] ? labels[i].getBoundingClientRect().right : 0
    }));

    if (hidden) {
        pane.style.display = priorDisplay;
        pane.style.visibility = priorVisibility;
    }

    if (!entries.length || svgRect.width === 0) return null;

    const legendLeft = Math.min(...entries.map(entry => entry.left));

    return {
        widths: entries.map(entry => entry.right - entry.left),
        available: svgRect.right - legendLeft
    };
};


// Returns the most legend columns whose row fits the available width.
//
// Mirrors Vega's grid layout for legends (gridAlign "each"): entries fill rows left to
// right, and each column is as wide as its widest entry.

const legendColumnsThatFit = ({ widths, available }) => {

    for (let columns = widths.length; columns > 1; columns--) {

        let rowWidth = CORRELATE_LEGEND_COLUMN_GAP * (columns - 1);

        for (let column = 0; column < columns; column++) {

            let columnWidth = 0;

            for (let i = column; i < widths.length; i += columns) {
                columnWidth = Math.max(columnWidth, widths[i]);
            }

            rowWidth += columnWidth;

        }

        if (rowWidth <= available) return columns;

    }

    return 1;

};


// Fits the correlate legend inside the chart.
//
// Vega-Lite never wraps a legend, and a row wider than the chart is clipped by the SVG.
// Whether one row fits depends on the chart's width and on which boroughs the data holds,
// so the column count is predicted from the rendered entries and set in one run. Stepping
// down a column at a time instead painted a clipped legend between steps, since a Vega run
// does not update the SVG synchronously.

const fitCorrelateLegend = async () => {

    const view = window.correlateVegaView;
    const legend = view ? measureCorrelateLegend() : null;

    if (!legend) return;

    const columns = legendColumnsThatFit(legend);

    // resize(): autosize recomputes the view's size only when asked, so without it a
    // legend that wraps to a new row grows past the SVG's bottom edge.

    if (columns !== view.signal('legendColumns')) {
        await view.signal('legendColumns', columns).resize().runAsync();
    }

    // Save Chart re-renders DE.print.printSpec, whose width was measured once at render
    // time, so hand it the width and column count the live chart ended with.

    const printColumns = DE.print.printSpec?.params?.find(param => param.name === 'legendColumns');

    if (printColumns) {
        printColumns.value = columns;
        DE.print.printSpec.width = Number(document.querySelector('#links svg').getAttribute('width'));
    }
};


// Keeps the shared links pane width aligned with the current overlay width.

const updateCorrelatePaneLayout = () => {

    // The two elements whose fixed pixel width is kept in sync below.

    const correlateHolder = document.getElementById('correlateHolder');
    const linksChart = document.getElementById('links');

    if (!correlateHolder || !linksChart) return;

    // Pin the holder to its own natural width so the chart doesn't reflow as Vega measures
    // its container. Measured with the previous pin cleared, so it is the same box
    // #barHolder fills. (This used to be .de-tabs minus 64px, but .de-tabs also spans the
    // tab-button column, which left the chart ~50px wider than the pane that clips it.)

    correlateHolder.style.removeProperty('width');
    correlateHolder.style.removeProperty('min-width');
    correlateHolder.style.removeProperty('max-width');

    const fixedHolderWidth = Math.max(280, getChartContainerWidth('#correlateHolder'));

    correlateHolder.style.removeProperty('overflow');
    correlateHolder.style.setProperty('width', `${fixedHolderWidth}px`, 'important');
    correlateHolder.style.setProperty('min-width', `${fixedHolderWidth}px`, 'important');
    correlateHolder.style.setProperty('max-width', `${fixedHolderWidth}px`, 'important');

    linksChart.style.removeProperty('overflow');
    linksChart.style.width = '100%';
    linksChart.style.maxWidth = '100%';

};


// Waits for the overlay panel to repaint before resizing the embedded view.

const scheduleCorrelateViewResize = () => {

    window.requestAnimationFrame(() => {

        window.requestAnimationFrame(() => {

            updateCorrelatePaneLayout();

            if (window.correlateVegaView && typeof window.correlateVegaView.resize === 'function') {

                // The spec's width was measured once, at render time, and resize() re-runs
                // layout without re-measuring the DOM. Re-measure here, after the pane is
                // revealed, so a chart rendered too narrow (seen at the 280px pane floor on
                // ~4 of ~50 direct loads at 1200px, cause unfound) or a window resize both
                // end at the holder's width. Under fit-x, view.width() sets the SVG's total.

                const chartWidth = getChartContainerWidth('#links');

                if (chartWidth > 0) {
                    window.correlateVegaView.width(chartWidth);
                }

                // The fit measures the rendered SVG, and a Vega run does not update it
                // synchronously, so it waits for this run to finish.

                window.correlateVegaView.resize().runAsync().then(fitCorrelateLegend);

            }
        });
    });
};


// Registers one window listener so the correlate chart follows viewport changes.

const registerCorrelateResizeHandler = () => {

    if (correlateResizeEventRegistered) return;

    window.addEventListener('resize', () => {

        if (DE.print.chartType !== 'links') return;

        scheduleCorrelateViewResize();

    });

    correlateResizeEventRegistered = true;

};


// ----------------------------------------------------------------------- //
// correlate chart rendering
// ----------------------------------------------------------------------- //

// Builds the "no correlates available" message, resolving the label from the argument, then selectedMapMetadata's type, name, and a generic fallback, in order.

const getNoCorrelatesMessage = (measureLabel) => {

    const resolvedMeasureLabel = `${measureLabel || DE.map.selectedMapMetadata?.MeasurementType || DE.map.selectedMapMetadata?.MeasureName || 'the selected measure'}`;

    return `No correlates available for ${resolvedMeasureLabel}. Change the Measure on the map to see available correlates.`;

};


// Enables or disables the correlate tab's save-chart and download-data buttons together, including removing disabled controls from keyboard tab order.

const setCorrelateActionState = (isEnabled) => {

    // The two correlate-tab action controls this function enables/disables together.

    const saveChartButton = document.querySelector('.de-save-chart-button[data-print-context="correlate"]');
    const downloadDataButton = saveChartButton?.parentElement?.querySelector('a[onclick^="downloadData("]');

    [saveChartButton, downloadDataButton].forEach(button => {

        if (!button) return;

        button.classList.toggle('disabled', !isEnabled);
        button.setAttribute('aria-disabled', String(!isEnabled));
        button.style.pointerEvents = isEnabled ? '' : 'none';

        if (isEnabled) {

            button.removeAttribute('tabindex');

        } else {

            button.setAttribute('tabindex', '-1');

        }
    });
};


// Renders the no-correlates fallback: resets chart/note regions, shows a warning alert, clears shared print/export state, and disables tab actions.

const renderNoCorrelatesMessage = (measureLabel) => {

    // The correlate-tab regions this function clears/resets when no correlates exist.

    const viewDescription = document.getElementById('viewDescription');
    const correlateHolder = document.getElementById('correlateHolder');
    const linksChart = document.getElementById('links');
    const unreliabilityHolder = document.getElementById('links-unreliability');
    const linksViewNote = document.getElementById('linksViewNote');

    if (correlateHolder && linksChart) {
        correlateHolder.classList.remove('hide');
        linksChart.classList.add('d-flex', 'align-items-center', 'justify-content-center');
        // The message names the measure, from EHDP-data metadata (audit A-076).

        linksChart.innerHTML = DOMPurify.sanitize(`<div class="alert alert-warning mb-0 w-100" role="alert">${getNoCorrelatesMessage(measureLabel)}</div>`);
    }

    if (viewDescription) viewDescription.innerHTML = '';

    if (linksViewNote) {
        linksViewNote.innerHTML = '';
        linksViewNote.classList.add('hide');
    }

    if (unreliabilityHolder) {
        unreliabilityHolder.innerHTML = '';
        unreliabilityHolder.classList.add('hide');
    }

    DE.print.printSpec = null;
    DE.print.CSVforDownload = '';
    DE.print.vizSource = null;
    DE.print.vizSourceSecond = null;
    window.correlateVegaView = null;

    setCorrelateActionState(false);

};

// Renders the linked-measure scatterplot used by the correlate tab.

const renderCorrelate = (
    data,
    primaryMetadata,
    secondaryMetadata,
    primaryIndicatorName,
    secondaryIndicatorName,
) => {

    debugLog("** renderCorrelate");

    // ----- guard clauses & element setup ----- //

    if (
        !Array.isArray(data)
        || !data.length
        || !primaryMetadata?.length
        || !secondaryMetadata?.length
    ) {
        return;
    }

    // The correlate-tab regions this function populates for a successful render.

    const viewDescription = document.getElementById('viewDescription');
    const correlateHolder = document.getElementById('correlateHolder');
    const linksChart = document.getElementById('links');
    const unreliabilityHolder = document.getElementById('links-unreliability');
    const linksViewNote = document.getElementById('linksViewNote');

    if (!correlateHolder || !linksChart || !unreliabilityHolder) {
        return;
    }

    linksChart.classList.remove('d-flex', 'align-items-center', 'justify-content-center');

    // #links is not cleared here: embedChart below either keeps the chart already drawn from this
    // same spec (audit N-114) or calls vegaEmbed, which clears its target itself (vega-embed's
    // embed(), `element.innerHTML = ''`). Clearing here deleted the chart embedChart would reuse.

    setCorrelateActionState(true);

    // ----- view text & pane layout sync ----- //

    if (viewDescription) {
        viewDescription.innerHTML = 'Hover on points for more information.';
    }

    if (linksViewNote) {
        linksViewNote.innerHTML = '<strong>Correlates</strong> shows data at the finest available geography for both indicators. It may be different than what is on the map.';
        linksViewNote.classList.remove('hide');
    }

    correlateHolder.classList.remove('hide');

    // Keep the holder width fixed to the current overlay width, but refresh it
    // whenever the window changes so the correlate chart stays responsive.

    updateCorrelatePaneLayout();
    registerCorrelateResizeHandler();

    // ----- extract plot values & resolve measurement-display formatting ----- //

    // Pull plotting values up front so axis/domain logic stays readable.

    const aqData = aq.from(data);
    const value1 = aqData.array('Value_1');
    const value2 = aqData.array('Value_2');

    // console.log("aqData [renderCorrelate]");
    // aqData.print(100)

    // Resolve display formatting (percent vs. other units) and time period for the
    // primary measure, then repeat the same resolution for the secondary measure —
    // the two branches mirror each other by design, one per joined indicator.

    // - - - primary measure - - - //

    const primaryMeasurementType = primaryMetadata[0]?.MeasurementType;
    const primaryMeasureName = primaryMetadata[0]?.MeasureName;

    const { displayUnit: primaryDisplay, measurementDisplay: primaryMeasurementDisplay } =
        resolveMeasureDisplay(primaryMeasurementType, primaryMetadata[0]?.DisplayType);

    const primaryTimePeriod = data[0]?.TimePeriod_1;
    const geoTypeShortDesc = data[0]?.GeoTypeShortDesc_1;

    // - - - secondary measure - - - //

    const secondaryMeasurementType = secondaryMetadata[0]?.MeasurementType;
    const secondaryMeasureName = secondaryMetadata[0]?.MeasureName;
    const secondaryMeasureId = secondaryMetadata[0]?.MeasureID;

    const { displayUnit: secondaryDisplay, measurementDisplay: secondaryMeasurementDisplay } =
        resolveMeasureDisplay(secondaryMeasurementType, secondaryMetadata[0]?.DisplayType);

    const secondaryTimePeriod = data[0]?.TimePeriod_2;

    // ----- resolve axis assignment via secondaryAxis switch ----- //

    const secondaryAxis = primaryMetadata[0].VisOptions[0].Links[0].Measures.filter(
        link => link.MeasureID === secondaryMeasureId
    )[0]?.SecondaryAxis;

    // Resolve which measure belongs on each axis from metadata instead of hard-coding.

    let xMeasure;
    let yMeasure;
    let xMeasureName;
    let yMeasureName;
    let xDisplay = null;
    let yDisplay = null;
    let xTimePeriod;
    let yTimePeriod;
    let xIndicatorName;
    let yIndicatorName;
    let xMin;
    let xAxisLabel;
    let yAxisLabel;
    let xValue;
    let yValue;
    let xNoteField;
    let yNoteField;

    switch (secondaryAxis) {

        case 'x':

            // - - - secondary measure on x, primary on y - - - //

            xMeasure = secondaryMeasurementType;
            yMeasure = primaryMeasurementType;
            xMeasureName = secondaryMeasureName;
            yMeasureName = primaryMeasureName;
            xValue = 'Value_2';
            yValue = 'Value_1';
            xNoteField = 'Note_2';
            yNoteField = 'Note_1';
            xMin = Math.min.apply(null, value2);
            xDisplay = secondaryDisplay || '';
            yDisplay = primaryDisplay || '';
            xTimePeriod = secondaryTimePeriod;
            yTimePeriod = primaryTimePeriod;
            xIndicatorName = secondaryIndicatorName;
            yIndicatorName = primaryIndicatorName;
            xAxisLabel = [
                secondaryIndicatorName,
                `${secondaryMeasurementType}${secondaryMetadata[0].DisplayType ? `, ${secondaryMetadata[0].DisplayType}` : ''} (${secondaryTimePeriod})`
            ];
            yAxisLabel = `${primaryMeasurementDisplay} (${yTimePeriod})`;

            break;

        case 'y':
        default:

            // - - - primary measure on x, secondary on y - - - //

            xMeasure = primaryMeasurementType;
            yMeasure = secondaryMeasurementType;
            xMeasureName = primaryMeasureName;
            yMeasureName = secondaryMeasureName;
            xValue = 'Value_1';
            yValue = 'Value_2';
            xNoteField = 'Note_1';
            yNoteField = 'Note_2';
            xMin = Math.min.apply(null, value1);
            xDisplay = primaryDisplay || '';
            yDisplay = secondaryDisplay || '';
            xTimePeriod = primaryTimePeriod;
            yTimePeriod = secondaryTimePeriod;
            xIndicatorName = primaryIndicatorName;
            yIndicatorName = secondaryIndicatorName;
            xAxisLabel = [
                primaryIndicatorName,
                `${primaryMeasurementType}${primaryMetadata[0].DisplayType ? `, ${primaryMetadata[0].DisplayType}` : ''} (${primaryTimePeriod})`
            ];
            yAxisLabel = `${secondaryMeasurementDisplay} (${yTimePeriod})`;

            break;

    }

    // ----- responsive layout constants & unreliability notes ----- //

    const bubbleSize = window.innerWidth < 576 ? 100 : 200;
    const height = window.innerWidth < 576 ? 350 : 400;

    // Show each distinct note once even if both joined measures repeat it.

    const combinedUnreliability = data.map(d => d.Note_1).concat(data.map(d => d.Note_2));
    const linksUnreliability = [...new Set(combinedUnreliability)].filter(note => note);
    const displayNotes = getDisplayNotes(linksUnreliability);

    renderUnreliabilityNotes(unreliabilityHolder, displayNotes);

    const xLabelWithNoteExpression = xNoteField
        ? `datum.xLabel + (datum.${xNoteField} ? ' — ' + datum.${xNoteField} : '')`
        : 'datum.xLabel';
    const yLabelWithNoteExpression = yNoteField
        ? `datum.yLabel + (datum.${yNoteField} ? ' — ' + datum.${yNoteField} : '')`
        : 'datum.yLabel';

    // ----- Vega-Lite spec assembly (correlateSpec) ----- //

    // Build the scatterplot after axis labels and joined-value formatting are settled.

    const correlateSpec = {
        "$schema": "https://vega.github.io/schema/vega-lite/v5.json",
        "description": `Scatterplot correlating ${xIndicatorName} and ${yIndicatorName}`,
        // Legend column count, as a signal so fitCorrelateLegend can step it down after
        // measuring; starts at one row (more columns than there are boroughs).
        "params": [{ "name": "legendColumns", "value": CORRELATE_LEGEND_MAX_COLUMNS }],
        "title": {
            "text": `${yIndicatorName}`,
            "align": "left",
            "anchor": "start",
            "fontSize": 14,
            "fontWeight": "normal",
            "font": "sans-serif",
            "baseline": "top",
            "dy": -10,
            "subtitle": yAxisLabel,
            "subtitleFontSize": 12,
            "limit": 1000
        },
        // A measured width, so the chart still sizes correctly when this render beats
        // Bootstrap's reveal of the pane and "container" would resolve to 0px. fit-x is
        // what Vega-Lite applies implicitly for "container" — declared here so a numeric
        // width lays out identically.
        "width": getChartContainerWidth('#links') || "container",
        "autosize": { "type": "fit-x", "contains": "padding" },
        "height": height,
        "config": {
            "background": "#FFFFFF",
            "axisX": {
                "labelFontSize": 12,
                "titleFontSize": 14,
                "titleFont": "sans-serif",
                "titlePadding": 10,
                "titleFontWeight": "normal",
                "labelExpr":
                    "(isObject(datum) ? datum.value : datum) === 0 ? '' : (isObject(datum) ? datum.value : datum)",
            },
            "axisY": {
                "labelFontSize": 11,
                "titleFontSize": 0,
                "labelAngle": 0,
                "titlePadding": 10,
                "titleFont": "sans-serif",
                "tickMinStep": 1,
                "domain": false,
                "ticks": false,
                "labelBaseline": "bottom",
                "labelExpr":
                    "(isObject(datum) ? datum.value : datum) === 0 ? '' : (isObject(datum) ? datum.value : datum)",
            },
            "legend": {
                "columns": { "expr": "legendColumns" },
                "labelFontSize": 12,
                "labelFontWeight": "bold",
                "symbolSize": 140,
                "orient": "bottom",
                "title": null,
                "labelColor": {
                    "expr": "scale('color', datum.label)"
                }
            },
            "view": { "stroke": "transparent" },
            "range": {
                "category": [
                    "#40826D",
                    "#000F89",
                    "#a05195",
                    "#d45087",
                    "#ffa600"
                ]
            }
        },
        "data": {
            "values": data
        },
        "transform": [
            {
                "calculate": `format(datum.${xValue}, '.1f') + ' ${xDisplay}'`,
                "as": "xLabel"
            },
            {
                "calculate": `format(datum.${yValue}, '.1f') + ' ${yDisplay}'`,
                "as": "yLabel"
            },
            {
                "calculate": xLabelWithNoteExpression,
                "as": "xLabelWithNote"
            },
            {
                "calculate": yLabelWithNoteExpression,
                "as": "yLabelWithNote"
            }
        ],
        "layer": [
            {
                "mark": {
                    "type": "circle",
                    "filled": true,
                    "size": bubbleSize,
                    "stroke": "#7C7C7C",
                    "strokeWidth": 2
                },
                "params": [
                    {
                        "name": "borough",
                        "select": { "type": "point", "fields": ["Borough"], "on": "click" },
                        "bind": "legend"
                    },
                    {
                        "name": "hover",
                        "value": "#7C7C7C",
                        "select": { "type": "point", "on": "mouseover" }
                    }
                ],
                "encoding": {
                    "y": {
                        "field": yValue,
                        "type": "quantitative",
                        "axis": {
                            "tickCount": 4
                        }
                    },
                    "x": {
                        "title": xAxisLabel,
                        "field": xValue,
                        "type": "quantitative",
                        "scale": { "domainMin": xMin, "nice": true },
                        "axis": {
                            "titleAlign": "center",
                            "tickCount": 4
                        }
                    },
                    "tooltip": [
                        {
                            "title": geoTypeShortDesc,
                            "field": "Geography_1",
                            "type": "nominal"
                        },
                        {
                            "title": "Borough",
                            "field": "Borough",
                            "type": "nominal"
                        },
                        {
                            "title": yMeasureName,
                            "field": "yLabelWithNote",
                            "type": "nominal"
                        },
                        {
                            "title": xMeasureName,
                            "field": "xLabelWithNote",
                            "type": "nominal"
                        }
                    ],
                    "color": {
                        "field": "Borough",
                        "type": "nominal"
                    },
                    "opacity": {
                        "condition": {
                            "param": "borough",
                            "empty": true,
                            "value": 1
                        },
                        "value": 0.2
                    },
                    "stroke": {
                        "condition": {
                            "param": "hover",
                            "empty": false,
                            "value": "#7C7C7C"
                        },
                        "value": null
                    }
                }
            },
            {
                "mark": {
                    "type": "line",
                    "color": "darkgray"
                },
                "transform": [
                    {
                        "regression": yValue,
                        "on": xValue
                    }
                ],
                "encoding": {
                    "x": {
                        "field": xValue,
                        "type": "quantitative"
                    },
                    "y": {
                        "field": yValue,
                        "type": "quantitative"
                    }
                }
            }
        ]
    };

    // A long indicator name would otherwise run past the SVG's right edge (N-105).
    wrapChartTitle(correlateSpec.title, correlateSpec.width);

    // ----- render, bookkeeping & CSV export ----- //

    embedChart('#links', correlateSpec, {
        renderer: "svg",

        actions: false
        // {
        //     export: { png: false, svg: false },
        //     source: false,
        //     compiled: false,
        //     editor: true
        // }
    }).then((result) => {
        window.correlateVegaView = result.view;
        fitCorrelateLegend();
        scheduleCorrelateViewResize();
    });

    DE.print.printSpec = correlateSpec;
    DE.print.chartType = 'links';
    DE.print.vizSource = primaryMetadata[0].Sources;
    DE.print.vizSourceSecond = secondaryMetadata[0].Sources;

    // Export only analyst-facing columns, then append readable measure labels.
    // Labelled by primary/secondary, not by axis: Value_1 is always the primary (data.js joins it
    // on the left), whichever axis SecondaryAxis puts it on.

    const dataForDownload = [...correlateSpec.data.values];

    const downloadTable = buildLinksDownloadTable(dataForDownload, [], {
        value1Indicator: `${primaryIndicatorName} - ${primaryMeasurementType} ${primaryDisplay || ''}`,
        value2Indicator: `${secondaryIndicatorName} - ${secondaryMeasurementType} ${secondaryDisplay ? `(${secondaryDisplay})` : ''}`
    });

    DE.print.CSVforDownload = downloadTable.toCSV();

};