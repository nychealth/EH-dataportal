---
title: "Health, housing, and history"
date: 2021-01-06T08:07:31-04:00
vega: true
draft: false
vega: true
seo_title: "Health, housing, and history"
seo_description: "A data story on how racist housing practices harm health."
tags:
categories:
  [
    "housing",
    "inequality",
    "childhealth",
    "healthoutcomes",
    "neighborhoods",
    "injuryandviolence",
  ]
keywords:
  [
    "poverty",
    "asthma",
    "injustice",
    "housing",
    "social determinants",
    "redlining",
    "disinvestment",
    "racism",
    "renting",
    "pests",
    "maintenance",
    "maintenance deficiencies",
  ]
image: ds-housing.jpeg

related:
  - title: "Housing creates health"
    url: "data-stories/housing-creates-health/"
  - title: "A brief history of redlining"
    url: "data-stories/redlining/"
  - title: "Housing maintenance"
    url: "data-explorer/housing-maintenance/?id=2396#display=summary"
---

{{< updateflag data=`[
  {"src": "data-explorer/housing-maintenance/?id=45", "text": "Housing maintenance"},
  {"src": "data-explorer/economic-conditions/?id=103", "text": "Neighborhood poverty"},
  {"src": "data-explorer/asthma/?id=2379", "text": "Asthma emergency department visits (ages 5 to 17)"},
  {"src": "data-explorer/social-conditions/?id=2325", "text": "Race and ethnicity"}
]` >}}

### For health, place matters

What determines whether or not you’re healthy? You may think about what you eat, whether you exercise, whether you smoke and your family medical history.

{{< rawhtml >}}

<p>But you may not think about <a href="#healthcollapse" data-toggle="collapse"
        class="badge badge-pill badge-success">how your home affects your health</a>
    - and you may not think about the factors that influence where you live.
</p>
<div class="asidebox collapse fs-sm m-2" id="healthcollapse">
    <P>For a home to be healthy, it should be free of:
    <ul>
        <li>Cracks</li>
        <li>Holes</li>
        <li>Leaks</li>
        <li>Smoke</li>
        <li>Pests</li>
        <li>Old, peeling paint</li>
    </ul>
    <p>In other words, a healthy home is a well-maintained home.</p>
</div>
{{< /rawhtml >}}

### But some buildings aren't healthy places to live.

Buildings with maintenance issues and disrepair can harm health. Across NYC, low-income neighborhoods have a higher percentage of buildings in disrepair – and Black and Latino people have less access to healthy housing.

Today’s inequality can be traced to a history of racism and neglect: a practice known as redlining resulted in segregation which, in turn, drove housing disrepair and led to these health disparities.

Let's explore how.

### Racism has determined where people live since colonial times.

Racism has always played a role in residential patterns in New York City. When New York City was a Dutch colony, it was just the southern tip of Manhattan. Wall Street got its name from the city’s protective wall.

In 1661, when Black people petitioned the colony for land in the area, they were given land north of the wall, outside of the city proper.

{{< figure src="colonial.webp" alt="A colonial map of New York City, showing the wall at Wall Street.">}}

Throughout history, many different practices have shaped racial and residential patterns in New York City. In the 20th century, a practice called redlining made racism a federal policy – with long-lasting repercussions for our housing and our health.

### Federal policy drove residential segregation

{{< rawhtml >}}

<p>In the 1930s, <a href="#holccollapse" data-toggle="collapse"
        class="badge badge-pill badge-success">the federal government</a> developed
    color-coded maps to guide loans to potential home buyers in cities across the
    U.S.

<div class="asidebox collapse fs-sm m-2" id="holccollapse">
    <p>In the 1930s, the Great Depression caused a wave of foreclosures throughout
        the country. Unemployment rates were high and many people couldn't make
        mortgage payments. To help keep people in their homes, the federal
        government established the Home Owners Loan Corporation (HOLC). Its goal was
        to refinance mortgages with better terms – less interest and a longer
        repayment times. This would help people make payments and avoid foreclosure.
    </p>
    <p>However, to determine what loans they could safely guarantee, HOLC sent
        people to appraise neighborhoods in cities across the USA, and generated the
        discriminatory redlining maps that would guide the real estate industry for
        decades. </p>
</div>
{{< /rawhtml >}}

On these color-coded maps, neighborhoods were divided into 4 categories:

{{< rawhtml >}}

<ul style="list-style:none;">
    <li><strong><span style="color:#4FCF23"><i
                    class="fas fa-square-full"></i></span> Best</strong></li>
    <li><strong><span style="color:rgb(136, 145, 218)"><i
                    class="fas fa-square-full"></i></span> Still desirable</strong>
    </li>
    <li><strong><span style="color:#e4eb83"><i
                    class="fas fa-square-full"></i></span> Definitely
            declining</strong></li>
    <li><strong><span style="color:#DF0E0E"><i
                    class="fas fa-square-full"></i></span> Hazardous</strong></li>
</ul>
{{< /rawhtml >}}

This classification was clearly rooted in racism, since neighborhood descriptions included statements like:

{{< rawhtml >}}

<div class="card card-left-border shadow-sm m-2">
    <div class="card-body">
        <p><em>"Detrimental influences: Infiltration of Negroes. Mixed races."</em></p>
    </div>
  </div>
{{< /rawhtml >}}

The government denied loans to Black and Latino people trying to buy homes in redlined neighborhoods. Instead, these resources went to new White-only suburban communities.

The map below shows how New York City's neighborhoods were categorized.

<iframe loading="lazy" title="Redlining in NYC" aria-label="Locator map" id="datawrapper-chart-dpI3S" src="https://datawrapper.dwcdn.net/dpI3S/1/" scrolling="no" frameborder="0" style="width: 0; min-width: 100% !important; border: none;" height="691" data-external="1"></iframe><script type="text/javascript">!function(){"use strict";window.addEventListener("message",(function(a){if(void 0!==a.data["datawrapper-height"]){var e=document.querySelectorAll("iframe");for(var t in a.data["datawrapper-height"])for(var r,i=0;r=e[i];i++)if(r.contentWindow===a.source){var d=a.data["datawrapper-height"][t]+"px";r.style.height=d}}}))}();
</script>

### This was redlining

This process became known as "redlining:" systematically denying public and private resources based on where people live, targeting people of color.

Redlining helped drive urban segregation in the 20th century, as new neighborhoods were built for white people while people of color were forced into neighborhoods declared to be "declining."

Since home ownership is an important way to accrue wealth, redlining drove economic inequality, too - by denying people of color the same opportunities for home ownership that white people had.

### Other discriminatory practices maintain segregation.

{{< rawhtml >}}

<p>Other real estate practices, like
    <a href="#bbcollapse" data-toggle="collapse"
        class="badge badge-pill badge-success">Blockbusting</a>&nbsp;<a
        href="#contractcollapse" data-toggle="collapse"
        class="badge badge-pill badge-success">Contract selling</a> &nbsp;<a
        href="#rrccollapse" data-toggle="collapse"
        class="badge badge-pill badge-success">Racially restrictive covenants</a>,
    have maintained segregation.

<div class="collapse fs-sm py-2 px-2 mb-2" id="bbcollapse"
    style="margin-top: 0px!important; background-color: #f9f9f9;">
    <p><strong>Blockbusting</strong> was a practice used by real estate agents.
        Since many white people viewed people of color as a social and economic
        threat to their neighborhoods, agents would tell white homeowners that
        people of color were about to move into the neighborhood. </p>
    <p>This would convince homeowners that their house's value would fall - and they
        would sell for a lower price. Real estate agents would then turn around and
        sell property to people of color for inflated prices.</p>
</div>
<div class="collapse fs-sm py-2 px-2 mb-2" id="contractcollapse"
    style="background-color: #f9f9f9;">
    <p><strong>Contract selling</strong> was a deceptive and exploitative real
        estate practice that targeted people of color with private loans to buy
        homes. These loans often had high interests rates and manipulative terms -
        in some cases, forcing the buyer to give up their home if they missed even
        one loan payment. </p>
    <p>These contracts often made people responsible for paying back far more money
        than the house they bought was worth. </p>
</div>
<div class="collapse fs-sm py-2 px-2 mb-2" id="rrccollapse"
    style="background-color: #f9f9f9;">
    <p>A <strong>racially-restrictive covenant</strong> is a clause in the deed for
        a property that prevents the owner from selling the property to people of
        color.</p>
    <p>Racially-restrictive covenants were a way to enforce residential segregation,
        to ensure that people of color were kept out of white neighborhoods. </p>
</div>
{{< /rawhtml >}}

Today, housing advocates say that some landlords continue discriminatory practices, describing one landlord’s behavior this way:

{{< rawhtml >}}

<div class="card card-left-border shadow-sm m-2">
    <div class="card-body">
        <p><em>“This landlord has a pattern of buying old, worn
out buildings in working class neighborhoods of color; letting the
apartments of long-term tenants fall into disrepair; and making them wait
months for low-quality repairs. Many tenants also say that this landlord
gives preferential treatment to new tenants.” </em><br> -from the <a
href="https://www.worstevictorsnyc.org/evictors-list/">Right to Counsel NYC
Coalition: Worst Evictor's List</a></p>
    </div>
  </div>
{{< /rawhtml >}}

These practices continue a legacy of housing racism, maintain residential segregation and, over time, result in **disinvestment**: when neighborhoods are deprived of resources that their residents need for health and opportunity.

### Disinvestment led to housing disrepair

Throughout the 20th century, redlined neighborhoods deteriorated as they were deprived of private investment and government resources.

Landlords in these neighborhoods are less likely to adequately maintain homes. As a result, many homes have severe and chronic maintenance problems.

Explore NYC's common housing problems in the map below.

**Percent of households with healthy housing problems**
{{< rawhtml >}}

<div class="btn-group" role="group" aria-label="Button group with nested dropdown">

  <div class="btn-group" role="group">
    <button id="btnGroupDrop1" type="button" class="btn btn-sm btn-outline-secondary dropdown-toggle mr-2" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false">
      Healthy housing problems:
    </button>
      <button type="button" class="btn btn-sm btn-outline-secondary mapselectbutton" onclick="changeMap('No healthy housing problems')">No healthy housing problems</button>
    <div class="dropdown-menu" aria-labelledby="btnGroupDrop1">
        <a class="dropdown-item mapselectbutton" onclick="changeMap('3+ healthy housing problems')">3+ healthy housing problems</a>
        <hr>
        <a class="dropdown-item mapselectbutton" onclick="changeMap('Cockroaches')">Cockroaches</a>
        <a class="dropdown-item mapselectbutton" onclick="changeMap('Mice or rats')">Mice and rats</a>
        <a class="dropdown-item mapselectbutton" onclick="changeMap('Cracks or holes')">Cracks and holes in walls</a>
        <a class="dropdown-item mapselectbutton" onclick="changeMap('Water leaks')">Water leaks</a>
        <a class="dropdown-item mapselectbutton" onclick="changeMap('Broken plaster, peeling paint')">Broken plaster, peeling paint</a>
        <a class="dropdown-item mapselectbutton" onclick="changeMap('Heating breakdown')">Heat breakdown</a>
        <a class="dropdown-item mapselectbutton" onclick="changeMap('Supplemental heat')">Supplemental heat</a>
        <a class="dropdown-item mapselectbutton" onclick="changeMap('No AC')">No air conditioning</a>
        <a class="dropdown-item mapselectbutton" onclick="changeMap('Toilet breakdowns')">Toilet breakdowns</a>
    </div>
  </div>
</div>

<div id = 'housingmap' style = "width:100%; height: 550px"></div>

<script>



function changeMap(x) {

    xLabel = x.toLowerCase()

    var extent = [1,0]

    var domain = [0,53]

    if (x === 'No healthy housing problems') {
        domain = [0,90]
    } else {}


    var defaultSpec = {
        "$schema": "https://vega.github.io/schema/vega-lite/v5.json",
        "title": {
            "text": `Homes with ${xLabel}`,
            "subtitlePadding": 10,
            "fontWeight": "normal",
            "anchor": "start",
            "fontSize": 12,
            "font": "sans-serif",
            "baseline": "top",
            "subtitleFontSize": 13
        },
        "data": {
            "url": "healthy-housing.csv",
                "format": {"parse": {"VALUE": "number"}}
        },
        "transform": [
            {"filter": `datum.VARIABLE === '${x}'`},
            {
            "calculate": "datum.VALUE + '%'",
            "as": "valueLabel"
        },
            {
            "lookup": "GEOCODE",
            "from": {
                "data": {
                "url": data_repo + data_branch + "/geography/PUMA_or_Subborough.topo.json",
                "format": {"type": "topojson", "feature": "collection"}
                },
                "key": "properties.PUMA"
            },
            "as": "geo"
            }
        ],
        "projection": {"type": "mercator"},
        "vconcat": [
            {
            "layer": [
                {
                "height": 500,
                "width": "container",
                "mark": {"type": "geoshape", "invalid": null},
                "params": [
                    {
                    "name": "highlight",
                    "select": {
                        "type": "point",
                        "on": "mouseover",
                        "clear": "mouseout"
                    }
                    }
                ],
                "encoding": {
                    "shape": {"field": "geo", "type": "geojson"},
                    "color": {
                    "bin": false,
                    "field": "VALUE",
                    "type": "quantitative",
                    "scale": {"scheme": {"name": "viridis", "extent": extent},"domain": domain},
                    "legend": {
                        "direction": "horizontal",
                        "orient": "top-left",
                        "title": null,
                        "tickCount": 3,
                        "offset": -25,
                        "gradientLength": 200
                    }
                    },
                    "stroke": {
                    "condition": [
                        {"param": "highlight", "empty": false, "value": "cyan"}
                    ],
                    "value": "#2d2d2d"
                    },
                    "strokeWidth": {
                    "condition": [
                        {"param": "highlight", "empty": false, "value": 1.25}
                    ],
                    "value": 0.5
                    },
                    "order": {
                    "condition": [{"param": "highlight", "empty": false, "value": 1}],
                    "value": 0
                    },
                    "tooltip": [
                    {"field": "NAME", "title": "Neighborhood"},
                    {"field": "valueLabel", "title": `Homes with ${xLabel}`}
                    ]
                }
                }
            ]
            },
                {
            "height": 150,
            "width": "container",
            "config": {"axisY": {"labelAngle": 0, "labelFontSize": 13}},
            "mark": {"type": "bar", "tooltip": true, "stroke": "#161616"},
            "params": [
                {
                "name": "highlight",
                "select": {"type": "point", "on": "mouseover", "clear": "mouseout"}
                }
            ],
            "encoding": {
                "y": {
                "field": "VALUE",
                "type": "quantitative",
                "title": null,
                "axis": {"labelAngle": 0, "labelFontSize": 11, "tickCount": 3,"labelExpr": "datum.value + '%'"}
                },
                "tooltip": [
                {"field": "NAME", "title": "Neighborhood"},
                {"field": "valueLabel", "title": `Homes with ${xLabel}`}
                ],
                "x": {"field": "GEOCODE", "sort": "y", "axis": null},
                "color": {
                "bin": false,
                "field": "VALUE",
                "type": "quantitative",
                "scale": {"scheme": {"name": "viridis", "extent": extent},"domain": domain},
                "legend": false
                },
                "stroke": {
                "condition": [
                    {"param": "highlight", "empty": false, "value": "cyan"}
                ],
                "value": "white"
                },
                "strokeWidth": {
                "condition": [{"param": "highlight", "empty": false, "value": 3}],
                "value": 0
                }
            }
            }
        ]
        }

        // vega-embed's actions <summary> holds only an SVG and has no name
        vegaEmbed('#housingmap',defaultSpec, {renderer: "svg"}).then(() => {
            document.querySelector('#housingmap details > summary')?.setAttribute('aria-label', 'Export or view source for this map');
        })

}

changeMap('3+ healthy housing problems')

</script>

{{< /rawhtml >}}

<div class="sr-only">
<iframe title="Percent of households with healthy housing problems" aria-label="Table" id="datawrapper-chart-IlMbE" src="https://datawrapper.dwcdn.net/IlMbE/5/" scrolling="no" frameborder="0" style="width: 0; min-width: 100% !important; border: none;" height="992" data-external="1"></iframe><script type="text/javascript">!function(){"use strict";window.addEventListener("message",(function(a){if(void 0!==a.data["datawrapper-height"]){var e=document.querySelectorAll("iframe");for(var t in a.data["datawrapper-height"])for(var r,i=0;r=e[i];i++)if(r.contentWindow===a.source){var d=a.data["datawrapper-height"][t]+"px";r.style.height=d}}}))}();
</script>
</div>

### Who shoulders the burden of housing disrepair?

These problems go far beyond inconvenience or mess. {{< rawhtml >}}
<a href="#disrepaircollapse"
        data-toggle="collapse" class="badge badge-pill badge-success">Disrepair can
harm health.</a></p>

<div class="collapse fs-sm py-2 px-2 mb-2" id="disrepaircollapse"
    style="background-color: #f9f9f9;">
    <p>Healthy housing problems - like maintenance deficiencies and general
        disrepair - are associated with many adverse health outcomes.
    <ul>
        <li>General disrepair is associated with anxiety and depression.</li>
        <li>Some forms, like <strong>broken plaster and peeling paint</strong>, or
            <strong>cracks and holes in interior walls</strong>, can <a
                href="{{< relURL >}}data-explorer/lead/?id=2189#display=summary">expose
                children to lead paint</a>.
        </li>
        <li><strong>Water leaks</strong>, broken windows, or <strong>toilet
                breakdowns</strong> can introduce mold - which triggers allergies,
            <a
                href="{{< relURL >}}data-explorer/asthma/?id=2380#display=summary">asthma</a>,
            and can make chronic conditions worse.
        </li>
        <li>Pests, like <strong>cockroaches, mice, and rats</strong> can make <a
                href="{{< relURL >}}data-explorer/asthma/?id=2380#display=summary">asthma</a>
            and allergies worse.</li>
        <li>The <strong>lack of an air conditioner</strong> places people at risk of
            <a
                href="{{< relURL >}}data-explorer/weather-related-illness/?id=2074#display=summary">death
                during hot weather</a>.
        </li>
    </ul>
</div>
{{< /rawhtml >}}

As a result of the segregation and disinvestment caused by redlining, Black and Latino people have less access to healthy housing. They are more likely to live in buildings that have health-threatening maintenance issues.

</div>
<div class="wide my-4" aria-hidden="true">

<iframe loading="lazy" title="" aria-label="Split Bars" id="datawrapper-chart-PTyc4" src="https://datawrapper.dwcdn.net/PTyc4/2/" scrolling="no" frameborder="0" style="width: 0; min-width: 100% !important; border: none;" height="231" data-external="1"></iframe><script type="text/javascript">!function(){"use strict";window.addEventListener("message",(function(a){if(void 0!==a.data["datawrapper-height"]){var e=document.querySelectorAll("iframe");for(var t in a.data["datawrapper-height"])for(var r,i=0;r=e[i];i++)if(r.contentWindow===a.source){var d=a.data["datawrapper-height"][t]+"px";r.style.height=d}}}))}();
</script>

</div>
<div class="sr-only">
<iframe title="Disrepair can harm health" aria-label="Table" id="datawrapper-chart-L4GDU" src="https://datawrapper.dwcdn.net/L4GDU/1/" scrolling="no" frameborder="0" style="width: 0; min-width: 100% !important; border: none;" height="313" data-external="1"></iframe><script type="text/javascript">!function(){"use strict";window.addEventListener("message",(function(a){if(void 0!==a.data["datawrapper-height"]){var e=document.querySelectorAll("iframe");for(var t in a.data["datawrapper-height"])for(var r,i=0;r=e[i];i++)if(r.contentWindow===a.source){var d=a.data["datawrapper-height"][t]+"px";r.style.height=d}}}))}();
</script>
</div>
<div class="narrow">

### These disparities persist across income levels

Black and Latino people have less access to healthy housing, but this isn’t due to higher poverty rates in these populations.

Black and Latino people with higher incomes are also more likely to live in buildings with serious maintenance issues - further suggesting that racism is behind these disparities.

{{< rawhtml >}}

</div>
<div class="wide my-4">
<div class="text-center mb-3">
    View data by income level:<br>
    <input type="radio" name="income" onclick="elow()" id="elow"
        checked="checked"><label for="elow">&nbsp;Extremely low</label> &nbsp;
    <input type="radio" name="income" onclick="vlow()" id="vlow" /><label
        for="vlow">&nbsp;Very low</label> &nbsp;
    <input type="radio" name="income" onclick="low()" id="low" /><label
        for="low">&nbsp;Low</label> &nbsp;
    <input type="radio" name="income" onclick="mod()" id="mod" /><label
        for="mod">&nbsp;Moderate or higher</label> &nbsp;
</div>

<div id="ifElow" style="display:block">
    <iframe loading="lazy" title="" aria-label="Split Bars" id="datawrapper-chart-gOFSx"
        src="https://datawrapper.dwcdn.net/gOFSx/1/" scrolling="no" frameborder="0"
        style="width: 0; min-width: 100% !important; border: none;"
        height="231"></iframe>
    <script type="text/javascript">!function () { "use strict"; window.addEventListener("message", (function (a) { if (void 0 !== a.data["datawrapper-height"]) for (var e in a.data["datawrapper-height"]) { var t = document.getElementById("datawrapper-chart-" + e) || document.querySelector("iframe[src*='" + e + "']"); t && (t.style.height = a.data["datawrapper-height"][e] + "px") } })) }();
    </script>
</div>

<div id="ifVlow" style="display:none">
    <iframe loading="lazy" title="" aria-label="Split Bars" id="datawrapper-chart-pbMFA"
        src="https://datawrapper.dwcdn.net/pbMFA/1/" scrolling="no" frameborder="0"
        style="width: 0; min-width: 100% !important; border: none;"
        height="231"></iframe>
    <script type="text/javascript">!function () { "use strict"; window.addEventListener("message", (function (a) { if (void 0 !== a.data["datawrapper-height"]) for (var e in a.data["datawrapper-height"]) { var t = document.getElementById("datawrapper-chart-" + e) || document.querySelector("iframe[src*='" + e + "']"); t && (t.style.height = a.data["datawrapper-height"][e] + "px") } })) }();
    </script>
</div>

<div id="ifLow" style="display:none">
    <iframe loading="lazy" title="" aria-label="Split Bars" id="datawrapper-chart-yon1f"
        src="https://datawrapper.dwcdn.net/yon1f/1/" scrolling="no" frameborder="0"
        style="width: 0; min-width: 100% !important; border: none;"
        height="231"></iframe>
    <script type="text/javascript">!function () { "use strict"; window.addEventListener("message", (function (a) { if (void 0 !== a.data["datawrapper-height"]) for (var e in a.data["datawrapper-height"]) { var t = document.getElementById("datawrapper-chart-" + e) || document.querySelector("iframe[src*='" + e + "']"); t && (t.style.height = a.data["datawrapper-height"][e] + "px") } })) }();
    </script>
</div>

<div id="ifMod" style="display:none">
    <iframe loading="lazy" title="" aria-label="Split Bars" id="datawrapper-chart-rMOZd"
        src="https://datawrapper.dwcdn.net/rMOZd/1/" scrolling="no" frameborder="0"
        style="width: 0; min-width: 100% !important; border: none;"
        height="231"></iframe>
    <script type="text/javascript">!function () { "use strict"; window.addEventListener("message", (function (a) { if (void 0 !== a.data["datawrapper-height"]) for (var e in a.data["datawrapper-height"]) { var t = document.getElementById("datawrapper-chart-" + e) || document.querySelector("iframe[src*='" + e + "']"); t && (t.style.height = a.data["datawrapper-height"][e] + "px") } })) }();
    </script>
</div>
</div>
<div class="wide my-2 px-5">

<script>
    function elow() {
        document.getElementById('ifElow').style.display = "block";
        document.getElementById('ifVlow').style.display = "none";
        document.getElementById('ifLow').style.display = "none";
        document.getElementById('ifMod').style.display = "none";
    }

    function vlow() {
        document.getElementById('ifElow').style.display = "none";
        document.getElementById('ifVlow').style.display = "block";
        document.getElementById('ifLow').style.display = "none";
        document.getElementById('ifMod').style.display = "none";
    }

    function low() {
        document.getElementById('ifElow').style.display = "none";
        document.getElementById('ifVlow').style.display = "none";
        document.getElementById('ifLow').style.display = "block";
        document.getElementById('ifMod').style.display = "none";
    }

    function mod() {
        document.getElementById('ifElow').style.display = "none";
        document.getElementById('ifVlow').style.display = "none";
        document.getElementById('ifLow').style.display = "none";
        document.getElementById('ifMod').style.display = "block";
    }
</script>
<hr>
{{< /rawhtml >}}
<div class="sr-only">
<iframe title="Black and Latino people have less access to healthy housing -- even across income levels (extremely low income table)" aria-label="Table" id="datawrapper-chart-IKPCG" src="https://datawrapper.dwcdn.net/IKPCG/1/" scrolling="no" frameborder="0" style="width: 0; min-width: 100% !important; border: none;" height="386" data-external="1"></iframe><script type="text/javascript">!function(){"use strict";window.addEventListener("message",(function(a){if(void 0!==a.data["datawrapper-height"]){var e=document.querySelectorAll("iframe");for(var t in a.data["datawrapper-height"])for(var r,i=0;r=e[i];i++)if(r.contentWindow===a.source){var d=a.data["datawrapper-height"][t]+"px";r.style.height=d}}}))}();
</script>

<iframe title="Black and Latino people have less access to healthy housing -- even across income levels (very low income table)" aria-label="Table" id="datawrapper-chart-ajUBs" src="https://datawrapper.dwcdn.net/ajUBs/1/" scrolling="no" frameborder="0" style="width: 0; min-width: 100% !important; border: none;" height="382" data-external="1"></iframe><script type="text/javascript">!function(){"use strict";window.addEventListener("message",(function(a){if(void 0!==a.data["datawrapper-height"]){var e=document.querySelectorAll("iframe");for(var t in a.data["datawrapper-height"])for(var r,i=0;r=e[i];i++)if(r.contentWindow===a.source){var d=a.data["datawrapper-height"][t]+"px";r.style.height=d}}}))}();
</script>

<iframe title="Black and Latino people have less access to healthy housing -- even across income levels (low income table)" aria-label="Table" id="datawrapper-chart-mhj0X" src="https://datawrapper.dwcdn.net/mhj0X/1/" scrolling="no" frameborder="0" style="width: 0; min-width: 100% !important; border: none;" height="382" data-external="1"></iframe><script type="text/javascript">!function(){"use strict";window.addEventListener("message",(function(a){if(void 0!==a.data["datawrapper-height"]){var e=document.querySelectorAll("iframe");for(var t in a.data["datawrapper-height"])for(var r,i=0;r=e[i];i++)if(r.contentWindow===a.source){var d=a.data["datawrapper-height"][t]+"px";r.style.height=d}}}))}();
</script>

<iframe title="Black and Latino people have less access to healthy housing -- even across income levels (moderate or higher income table)" aria-label="Table" id="datawrapper-chart-pLXtX" src="https://datawrapper.dwcdn.net/pLXtX/1/" scrolling="no" frameborder="0" style="width: 0; min-width: 100% !important; border: none;" height="424" data-external="1"></iframe><script type="text/javascript">!function(){"use strict";window.addEventListener("message",(function(a){if(void 0!==a.data["datawrapper-height"]){var e=document.querySelectorAll("iframe");for(var t in a.data["datawrapper-height"])for(var r,i=0;r=e[i];i++)if(r.contentWindow===a.source){var d=a.data["datawrapper-height"][t]+"px";r.style.height=d}}}))}();
</script>
</div>

These healthy housing problems can’t be fixed by a little bit of tidying up – they stem from chronic neglect of maintenance by building management and landlords, and old housing stock in disrepair after decades of disinvestment.

And the disparities in access to healthy housing are related to real estate practices that maintain segregation.

### Racism and disinvestment show up in health data.

Disinvestment in neighborhoods of color leads to housing disrepair which, in turn, creates unhealthy homes. Disrepair, mold, and pests trigger asthma attacks, sending children with asthma to hospitals - an often frightening experience for both children and their caregivers.

As a result, the highest rates of asthma emergency department visits for children age 5 to 14 are in neighborhoods that are home largely to people of color.

{{< rawhtml >}}

</div>
<div class="wide my-4">
<ul class="nav nav-tabs" id="myTab" role="tablist">
    <li class="nav-item" role="presentation">
        <a class="nav-link active" id="home-tab" data-toggle="tab" href="#home"
            role="tab" aria-controls="home" aria-selected="true">Bar charts</a>
    </li>
    <li class="nav-item" role="presentation">
        <a class="nav-link" id="profile-tab" data-toggle="tab" href="#profile"
            role="tab" aria-controls="profile" aria-selected="false">Scatterplot</a>
    </li>
</ul>

<div class="tab-content" id="myTabContent" class="mb-4">
    <div class="tab-pane fade show active mb-4" id="home" role="tabpanel"
        aria-labelledby="home-tab">
        <iframe loading="lazy" title="" aria-label="Table" id="datawrapper-chart-LeCdQ"
            src="//datawrapper.dwcdn.net/LeCdQ/3/" scrolling="no" frameborder="0"
            style="width: 0; min-width: 100% !important; border: none;"
            height="795"></iframe>
        <script
            type="text/javascript">!function () { "use strict"; window.addEventListener("message", function (a) { if (void 0 !== a.data["datawrapper-height"]) for (var e in a.data["datawrapper-height"]) { var t = document.getElementById("datawrapper-chart-" + e) || document.querySelector("iframe[src*='" + e + "']"); t && (t.style.height = a.data["datawrapper-height"][e] + "px") } }) }();</script>
    </div>
    <div class="tab-pane fade mb-4" id="profile" role="tabpanel"
        aria-labelledby="profile-tab">
        <iframe title="" aria-label="chart" id="datawrapper-chart-XBLYk"
            data-lazy-src="https://datawrapper.dwcdn.net/XBLYk/2/" scrolling="no"
            frameborder="0"
            style="width: 0; min-width: 100% !important; border: none;"
            height="600"></iframe>
        <script type="text/javascript">!function () { "use strict"; window.addEventListener("message", (function (a) { if (void 0 !== a.data["datawrapper-height"]) for (var e in a.data["datawrapper-height"]) { var t = document.getElementById("datawrapper-chart-" + e) || document.querySelector("iframe[src*='" + e + "']"); t && (t.style.height = a.data["datawrapper-height"][e] + "px") } })) }();
        </script>
    </div>
</div>
</div>
<div class="wide my-2 px-5">
{{< /rawhtml >}}

### A healthy home should be a right.

A home in good repair is vital. It’s protection from the weather. It’s a place for you to be safe. It’s a place where your family can grow and thrive.

But a poorly maintained, unhealthy home can’t provide a truly safe haven. Instead, it presents a dangerous environment.

**_So how can we create a city in which race - and racism - doesn't determine whether you have an opportunity to stay healthy?_**

{{< figure src="h1.webp" alt="Workers work on a building.">}}

<div class="card card-left-border shadow-sm mb-4">
    <div class="card-body">
        <p>Policymakers and community advocates can support racial justice initiatives:</p>
<ul>
<li>Invest in neighborhoods harmed by a history of structural racism. <a href="https://wherewelive.cityofnewyork.us/">Promote economic and educational equity and support Where We Live initiatives</a>.</li>
<li>Support Department of Housing Preservation and Development initiatives aimed at rehabilitating older housing.
</ul></p>
    </div>
  </div>

{{< figure src="h2.webp" alt="A New York City residential street.">}}

<div class="card card-left-border shadow-sm mb-4">
    <div class="card-body">
        <p>Tenants and homeowners can tap into systems that are here to support you.</p>
        <ul>
        <li>Report maintenance problems to your building&rsquo;s management. <a href="https://www1.nyc.gov/nyc-resources/service/1950/residential-maintenance-complaint">If your building manager doesn&rsquo;t address issues, call 311 to file a landlord maintenance complaint</a>.</li>
        <li>Get help if you need it: If you have been diagnosed with asthma and live in a home with mice or cockroaches, <a href="https://www1.nyc.gov/site/doh/health/health-topics/healthy-neighborhoods-asthma-triggers.page">you may be eligible for a free home assessment by the Health Department’s Healthy Neighborhoods Program</a>.</li>
        <li><a href="https://wherewelive.cityofnewyork.us/">Take action for fair housing with Where We Live</a>.
    </div>
  </div>

{{< figure src="h3.webp" alt="A New York City apartment building.">}}

<div class="card card-left-border shadow-sm mb-4">
    <div class="card-body">
        <p>Building owners and landlords should keep apartments safe and sanitary – it’s the law.</p>
        <ul>
        <li>Promptly fix problems that tenants report.</li>
        <li>Get rid of pests and mold, seal cracks, fix leaks, and improve garbage management.</li>
        <li>Hire a good pest management professional that uses integrated pest management (IPM). <a href="https://www1.nyc.gov/assets/doh/downloads/pdf/pesticide/ipm-toolkit.pdf">For information on how to safely manage pests, see the Health Department’s IPM toolkit</a>.
    </div>
  </div>

<div class="asidebox">

<strong>Get the data</strong>

- Data on housing maintenance conditions come from the [2017 Housing and Vancancy Survey](https://www.census.gov/programs-surveys/nychvs.html).
- [Data on childhood asthma emergency department visits]({{< relURL >}}data-explorer/asthma/?id=2383) come from the New York State Statewide Planning and Research Cooperative System (SPARCS) Deidentified Hospital Discharge Data.
- [Data on the race/ethnicity of people by neighborhood]({{< relURL >}}data-explorer/social-conditions/?id=2325) come from the American Community Survey.

</div>
