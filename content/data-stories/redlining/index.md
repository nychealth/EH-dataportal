---
title: "A brief history of redlining"
date: 2021-01-06T08:07:31-04:00
draft: false
seo_title: "A brief history of redlining"
seo_description: "A data story on how redlining affected NYC's neighborhoods and its residents."
tags:
categories:
  ["housing", "inequality", "childhealth", "neighborhoods", "injuryandviolence"]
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
  ]
image: ds-redlining.jpeg
related:
  - title: "Housing creates health"
    url: "data-stories/housing-creates-health/"
  - title: "A walk through history"
    url: "data-stories/block-by-block/"
  - title: "Economic conditions"
    url: "data-explorer/economic-conditions/?id=103#display=summary"
---

{{< updateflag data=`[
  {"src": "data-explorer/economic-conditions/?id=103", "text": "Neighborhood poverty"},
  {"src": "data-explorer/asthma/?id=2379", "text": "Asthma emergency department visits (ages 5 to 17)"},
  {"src": "data-explorer/social-conditions/?id=2325", "text": "Race and ethnicity"}
]` >}}

### Inside the 90-year-old financial policy that harms our health

In public health, we often cite structural racism to help explain health patterns in our society. But what, specifically, does this mean? A close look at the history of redlining shows this connection.

When we analyze data on the health of New Yorkers, we often find the same geographic patterns, with higher rates of preventable health conditions in high-poverty neighborhoods. For example, [we've written about how asthma and poverty are closely connected]({{< ref "/data-stories/asthma-and-poverty" >}}).

These high-poverty neighborhoods are also home to a higher proportion of people of color than other communities.

The chart below shows the relationship between each neighborhood's poverty rate and percent population of color, with the rate of childhood asthma ED visits represented by the size of each bubble.

</div>
<div class="wide my-4">
<iframe loading="lazy" title="Race, poverty, and health are connected in NYC" aria-label="Scatter Plot" id="datawrapper-chart-KOI8H" src="//datawrapper.dwcdn.net/KOI8H/4/" scrolling="no" frameborder="0" style="width: 0; min-width: 100% !important; border: none;" height="516" data-external="1"></iframe><script type="text/javascript">!function(){"use strict";window.addEventListener("message",(function(a){if(void 0!==a.data["datawrapper-height"]){var e=document.querySelectorAll("iframe");for(var t in a.data["datawrapper-height"])for(var r=0;r<e.length;r++)if(e[r].contentWindow===a.source){var i=a.data["datawrapper-height"][t]+"px";e[r].style.height=i}}}))}();
</script>
</div>
<div class="sr-only">
<iframe title="Race, poverty, and health are connected in NYC" aria-label="Table" id="datawrapper-chart-iQTOe" src="https://datawrapper.dwcdn.net/iQTOe/1/" scrolling="no" frameborder="0" style="width: 0; min-width: 100% !important; border: none;" height="1066" data-external="1"></iframe><script type="text/javascript">!function(){"use strict";window.addEventListener("message",(function(a){if(void 0!==a.data["datawrapper-height"]){var e=document.querySelectorAll("iframe");for(var t in a.data["datawrapper-height"])for(var r=0;r<e.length;r++)if(e[r].contentWindow===a.source){var i=a.data["datawrapper-height"][t]+"px";e[r].style.height=i}}}))}();
</script>
</div>
<div class="narrow">

This dynamic extends beyond asthma. To understand why poverty, race, and health are related in New York City, we look back at **redlining**. This government policy from the 1930s illustrates the nature of poverty and racism in our society - and how racism affects health.

### A Brief History of Redlining

In the 1930s, during the Great Depression, unemployment rates were high and many people couldn't make their mortgage payments. A wave of foreclosures swept the country. To help keep people in their homes, the federal government established the Home Owners Loan Corporation (HOLC). Its goal was to refinance mortgages with better terms, like lower interest rates and longer repayment periods, to help people make payments and avoid foreclosure.

To determine what loans they would guarantee, HOLC sent people to appraise neighborhoods in cities across the US. They documented the types of housing in neighborhoods, along with information about the people who lived there. They also catalogued “detrimental influences,” with racist descriptions like “infiltration of Negroes” and “mixed races" as characteristics that lowered a neighborhood's value.

{{< figure src="rl1.png" alt="A redlining document that details housing, construction type, average age, repair condition, occupancy, price range, and other information" >}}
_A redlining document that details housing, construction type, average age, repair condition, occupancy, price range, and other information._

{{< figure src="rl2.png" alt="A redining document that reads: Detrimental influences: Obsolescence and poor maintenance. Infiltration of Negroes. Elevated structures on Lexington Ave & Fulton & Grand Avenue. Mixed races." >}}
_A redining document that reads: Detrimental influences: Obsolescence and poor maintenance. Infiltration of Negroes. Elevated structures on Lexington Ave & Fulton & Grand Avenue. Mixed races._

With this information, HOLC made “residential security maps” for almost 250 cities, including New York City. On these maps, HOLC gave each neighborhood a classification:

{{< rawhtml >}}

<ul style="list-style:none;">
    <li><strong><span style="color:#4FCF23"><i class="fas fa-square-full"></i></span>
            Best</strong></li>
    <li><strong><span style="color:rgb(136, 145, 218)"><i
                    class="fas fa-square-full"></i></span> Still desirable</strong></li>
    <li><strong><span style="color:#e4eb83"><i class="fas fa-square-full"></i></span>
            Definitely declining</strong></li>
    <li><strong><span style="color:#DF0E0E"><i class="fas fa-square-full"></i></span>
            Hazardous</strong></li>
</ul>
{{< /rawhtml >}}

The government used these classifications to determine whether to guarantee loans. Banks used them to determine if people were eligible for mortgages, and wouldn't provide loans to buy homes in the "declining" or "hazardous" neighborhoods.

This was **redlining** - drawing boundaries around neighborhoods based on residents' race and depriving them of resources and opportunities - effectively racializing poverty in cities across the U.S.. This is structural racism: where racism is built into the rules of society.

The map below shows the extent of redlining in New York City.

{{< rawhtml >}}

<div class="py-0">
<iframe loading="lazy" title="Redlining in NYC" aria-label="Locator map" id="datawrapper-chart-dpI3S" src="https://datawrapper.dwcdn.net/dpI3S/1/" scrolling="no" frameborder="0" style="width: 0; min-width: 100% !important; border: none;" height="691" data-external="1"></iframe><script type="text/javascript">!function(){"use strict";window.addEventListener("message",(function(a){if(void 0!==a.data["datawrapper-height"]){var e=document.querySelectorAll("iframe");for(var t in a.data["datawrapper-height"])for(var r=0;r<e.length;r++)if(e[r].contentWindow===a.source){var i=a.data["datawrapper-height"][t]+"px";e[r].style.height=i}}}))}();
</script>
</div>
{{< /rawhtml >}}

### Redlining drove residential segregation

As a result of redlining, people of color were denied access to “desirable” neighborhoods by racist real estate practices - and denied loans to buy homes in neighborhoods labeled "declining" or "hazardous." Real estate agents also used exploitative tactics like {{< rawhtml >}}<a href="#bbcollapse" data-toggle="collapse"
        class="badge badge-pill badge-warning">blockbusting</a>, <a
        href="#contractcollapse" data-toggle="collapse"
        class="badge badge-pill badge-warning">contract selling</a>, and <a
        href="#rrccollapse" data-toggle="collapse"
        class="badge badge-pill badge-warning">racially restrictive covenants</a>, to
deepen and enforce neighborhood segregation.</p>

<div class="collapse fs-sm py-2 px-2 mb-2 mx-2" id="bbcollapse"
    style="margin-top: 0px!important; background-color: #f9f9f9;">
    <p><strong>Blockbusting</strong> was a practice used by real estate agents. Since
        many white people viewed people of color as a social and economic threat to
        their neighborhoods, agents would tell white homeowners that people of color
        were about to move into the neighborhood. </p>
    <p>This would convince homeowners that their house's value would fall - and they
        would sell for a lower price. Real estate agents would then turn around and sell
        property to people of color for inflated prices.</p>
</div>
<div class="collapse fs-sm py-2 px-2 mb-2 mx-2" id="contractcollapse"
    style="background-color: #f9f9f9;">
    <p><strong>Contract selling</strong> was a deceptive and exploitative real estate
        practice that targeted people of color with private loans to buy homes. These
        loans often had high interests rates and manipulative terms - in some cases,
        forcing the buyer to give up their home if they missed even one loan payment.
    </p>
    <p>These contracts often made people responsible for paying back far more money than
        the house they bought was worth. </p>
</div>
<div class="collapse fs-sm py-2 px-2 mb-2 mx-2" id="rrccollapse"
    style="background-color: #f9f9f9;">
    <p>A <strong>racially-restrictive covenant</strong> is a clause in the deed for a
        property that prevents the owner from selling the property to people of color.
    </p>
    <p>Racially-restrictive covenants were a way to enforce residential segregation, to
        ensure that people of color were kept out of white neighborhoods. </p>
</div>
{{< /rawhtml >}}

Owning a home is a powerful way to achieve financial stability. These policies concentrated people of color in neighborhoods deprived of investment and prevented them from accessing loans and buying property - while while white residents were provided more resources and opportunities.

Enormous areas of New York City were redlined. Explore the extent of HOLC's redlining in NYC's five boroughs:

{{< rawhtml >}}

<div aria-hidden="true">
<ul class="nav nav-tabs fs-sm" id="myTab" role="tablist">
    <li class="nav-item">
        <a class="nav-link active" id="manhattan-tab" data-toggle="tab"
            href="#manhattan" role="tab" aria-controls="manhattan"
            aria-selected="true">Manhattan</a>
    </li>
    <li class="nav-item">
        <a class="nav-link" id="bronx-tab" data-toggle="tab" href="#bronx" role="tab"
            aria-controls="bronx" aria-selected="false">The Bronx</a>
    </li>
    <li class="nav-item">
        <a class="nav-link" id="brooklyn-tab" data-toggle="tab" href="#brooklyn"
            role="tab" aria-controls="brooklyn" aria-selected="false">Brooklyn</a>
    </li>
    <li class="nav-item">
        <a class="nav-link" id="queens-tab" data-toggle="tab" href="#queens" role="tab"
            aria-controls="queens" aria-selected="false">Queens</a>
    </li>
    <li class="nav-item">
        <a class="nav-link" id="staten-tab" data-toggle="tab" href="#staten" role="tab"
            aria-controls="staten" aria-selected="false">Staten island</a>
    </li>
    <li class="nav-item">
        <a class="nav-link" id="map-tab" data-toggle="tab" href="#citywidemap"
            role="tab" aria-controls="citywidemap" aria-selected="false">Citywide
            Map</a>
    </li>
</ul>
<div class="tab-content" id="myTabContent">
    <div class="tab-pane fade show active" id="manhattan" role="tabpanel"
        aria-labelledby="manhattan-tab">
        <br>
        <iframe loading="lazy" title="Redlining in Manhattan" aria-label="Stacked Bars"
            id="datawrapper-chart-8RvsX" src="//datawrapper.dwcdn.net/8RvsX/4/"
            scrolling="no" frameborder="0"
            style="width: 0; min-width: 100% !important; border: none;"
            height="426"></iframe>
        <script
            type="text/javascript">!function () { "use strict"; window.addEventListener("message", function (a) { if (void 0 !== a.data["datawrapper-height"]) for (var e in a.data["datawrapper-height"]) { var t = document.getElementById("datawrapper-chart-" + e) || document.querySelector("iframe[src*='" + e + "']"); t && (t.style.height = a.data["datawrapper-height"][e] + "px") } }) }();</script>
        <br><br>
        <p>Large parts of Manhattan were redlined. However, reinvestment in recent
            decades has lead to rising property values and the displacement of some
            former residents. Neighborhoods that were once redlined now have some of the
            city's most expensive real estate. </p>
    </div>
    <div class="tab-pane fade" id="bronx" role="tabpanel" aria-labelledby="bronx-tab">
        <br>
        <iframe title="Redlining in the Bronx" aria-label="Stacked Bars"
            id="datawrapper-chart-kO9TQ" data-lazy-src="//datawrapper.dwcdn.net/kO9TQ/4/"
            scrolling="no" frameborder="0"
            style="width: 0; min-width: 100% !important; border: none;"
            height="426"></iframe>
        <script
            type="text/javascript">!function () { "use strict"; window.addEventListener("message", function (a) { if (void 0 !== a.data["datawrapper-height"]) for (var e in a.data["datawrapper-height"]) { var t = document.getElementById("datawrapper-chart-" + e) || document.querySelector("iframe[src*='" + e + "']"); t && (t.style.height = a.data["datawrapper-height"][e] + "px") } }) }();</script>
        <br><br>
        <p>As with Manhattan, huge swaths of residential neighborhoods in the Bronx were
            declared "declining" or "hazardous" in HOLC's redlining map. Unlike
            Manhattan, though, the Bronx has not seen the same level of reinvestment and
            redevelopment,and poverty rates remain high. </p>
    </div>
    <div class="tab-pane fade" id="brooklyn" role="tabpanel"
        aria-labelledby="brooklyn-tab">
        <br>
        <iframe title="Redlining in Brooklyn" aria-label="Stacked Bars"
            id="datawrapper-chart-9oZ0R" data-lazy-src="//datawrapper.dwcdn.net/9oZ0R/4/"
            scrolling="no" frameborder="0"
            style="width: 0; min-width: 100% !important; border: none;"
            height="570"></iframe>
        <script
            type="text/javascript">!function () { "use strict"; window.addEventListener("message", function (a) { if (void 0 !== a.data["datawrapper-height"]) for (var e in a.data["datawrapper-height"]) { var t = document.getElementById("datawrapper-chart-" + e) || document.querySelector("iframe[src*='" + e + "']"); t && (t.style.height = a.data["datawrapper-height"][e] + "px") } }) }();</script>
        <br><br>
        <p>Brooklyn also saw extensive redlining that lead to deep disinvestment and
            generations of poverty.</p>
    </div> 
    <div class="tab-pane fade" id="queens" role="tabpanel" aria-labelledby="queens-tab">
        <br>
        <iframe title="Redlining in Queens" aria-label="Stacked Bars"
            id="datawrapper-chart-eAlbF" data-lazy-src="//datawrapper.dwcdn.net/eAlbF/4/"
            scrolling="no" frameborder="0"
            style="width: 0; min-width: 100% !important; border: none;"
            height="474"></iframe>
        <script
            type="text/javascript">!function () { "use strict"; window.addEventListener("message", function (a) { if (void 0 !== a.data["datawrapper-height"]) for (var e in a.data["datawrapper-height"]) { var t = document.getElementById("datawrapper-chart-" + e) || document.querySelector("iframe[src*='" + e + "']"); t && (t.style.height = a.data["datawrapper-height"][e] + "px") } }) }();</script>
        <br><br>
        <p>Queens saw significantly less redlining than other boroughs.</p>
    </div>
    <div class="tab-pane fade" id="staten" role="tabpanel" aria-labelledby="staten-tab">
        <br>
        <iframe title="Redlining in Staten Island" aria-label="Stacked Bars"
            id="datawrapper-chart-n8cgy" data-lazy-src="//datawrapper.dwcdn.net/n8cgy/4/"
            scrolling="no" frameborder="0"
            style="width: 0; min-width: 100% !important; border: none;"
            height="210"></iframe>
        <script
            type="text/javascript">!function () { "use strict"; window.addEventListener("message", function (a) { if (void 0 !== a.data["datawrapper-height"]) for (var e in a.data["datawrapper-height"]) { var t = document.getElementById("datawrapper-chart-" + e) || document.querySelector("iframe[src*='" + e + "']"); t && (t.style.height = a.data["datawrapper-height"][e] + "px") } }) }();</script>
        <br><br>
        <p>Like Queens, Staten Island saw much less redlining than other boroughs.</p>
    </div>
    <div class="tab-pane fade" id="citywidemap" role="tabpanel"
        aria-labelledby="map-tab">
        <iframe title="Aggressive redlining of the Bronx, Brooklyn, and Manhattan"
            aria-label="USA new york city community districts choropleth map"
            id="datawrapper-chart-4Vuf4" data-lazy-src="//datawrapper.dwcdn.net/4Vuf4/4/"
            scrolling="no" frameborder="0"
            style="width: 0; min-width: 100% !important; border: none;"
            height="400"></iframe>
        <script
            type="text/javascript">!function () { "use strict"; window.addEventListener("message", function (a) { if (void 0 !== a.data["datawrapper-height"]) for (var e in a.data["datawrapper-height"]) { var t = document.getElementById("datawrapper-chart-" + e) || document.querySelector("iframe[src*='" + e + "']"); t && (t.style.height = a.data["datawrapper-height"][e] + "px") } }) }();</script>
    </div>
</div>
</div>
{{< /rawhtml >}}
<div class="sr-only">
<iframe title="Percent of each neighborhood in NYC that was redlined" aria-label="Table" id="datawrapper-chart-JB9Yc" src="https://datawrapper.dwcdn.net/JB9Yc/1/" scrolling="no" frameborder="0" style="width: 0; min-width: 100% !important; border: none;" height="1389" data-external="1"></iframe><script type="text/javascript">!function(){"use strict";window.addEventListener("message",(function(a){if(void 0!==a.data["datawrapper-height"]){var e=document.querySelectorAll("iframe");for(var t in a.data["datawrapper-height"])for(var r=0;r<e.length;r++)if(e[r].contentWindow===a.source){var i=a.data["datawrapper-height"][t]+"px";e[r].style.height=i}}}))}();
</script>
<p>Large parts of Manhattan were redlined. However, reinvestment in recent decades has lead to rising property values and the displacement of some former residents. Neighborhoods that were once redlined now have some of the city's most expensive real estate.</p>
<p>As with Manhattan, huge swaths of residential neighborhoods in the Bronx were declared "declining" or "hazardous" in HOLC's redlining map. Unlike Manhattan, though, the Bronx has not seen the same level of reinvestment and redevelopment,and poverty rates remain high.</p>
<p>Brooklyn also saw extensive redlining that lead to deep disinvestment and generations of poverty.</p>
<p>Queens saw significantly less redlining than other boroughs.</p>
<p>Like Queens, Staten Island saw much less redlining than other boroughs.</p>
<iframe title="Redlining and poverty" aria-label="Table" id="datawrapper-chart-sGkqI" src="https://datawrapper.dwcdn.net/sGkqI/6/" scrolling="no" frameborder="0" style="width: 0; min-width: 100% !important; border: none;" height="1161" data-external="1"></iframe><script type="text/javascript">!function(){"use strict";window.addEventListener("message",(function(a){if(void 0!==a.data["datawrapper-height"]){var e=document.querySelectorAll("iframe");for(var t in a.data["datawrapper-height"])for(var r=0;r<e.length;r++)if(e[r].contentWindow===a.source){var i=a.data["datawrapper-height"][t]+"px";e[r].style.height=i}}}))}();
</script>
</div>

### Redlining's effects continue today

In New York City, many once-thriving neighborhoods experienced severe disinvestment as a result of redlining, which caused inequality that continued from one generation to the next. Neighborhoods that were redlined in the 1930s have higher rates of poverty even today – nearly 90 years after the maps were created. According to the [National Community Reinvestment Coalition](https://ncrc.org/holc/), 3 out of every 4 neighborhoods in the USA that were redlined in the 1930s are still low-to-moderate income today - and 2 out of every 3 are predominantly populated by people of color.

Redlining is a prime example of {{< rawhtml >}} <a href="#disinvestmentCollapseTwo" data-toggle="collapse"
class="badge badge-pill badge-warning">neighborhood disinvestment</a>{{< /rawhtml >}}: denying or withholding public and private funding, city services, or other resources that neighborhoods - and their residents - need to thrive. When these resources are withheld, it creates ["environments that make [people] sick"](https://www.who.int/hdp/poverty/en/).

{{< rawhtml >}}

<div class="collapse py-2 px-2 mx-2 fs-sm" id="disinvestmentCollapseTwo"
    style="margin-top: 0px!important; background-color: #f9f9f9;">
    <p><strong>Disinvestment</strong> can be:
    <ul>
        <li>Denying people loans to buy homes - like through <span
                style="font-weight: bold; color:#7e0000">redlining</span> and other
            well-documented racist real estate practices</li>
        <li>Housing neglect by landlords, leading to unhealthy housing</li>
        <li>A decline in public funding for housing, schools, and other vital services
        </li>
        <li>Fewer job opportunities and lower-paying jobs</li>
        <li>Emphasis on policing over pro-social resources</li>
    </ul>
    </p>
</div>
{{< /rawhtml >}}
Policies like redlining show us that poverty isn't a bit of bad luck, inability to find a good job, or not working hard enough. Poverty is deeper and more powerful: generations of deprivation and disinvestment withholding resources, opportunity, wealth, and health from people and neighborhoods - often, driven by racism.

Though redlining was banned in 1968, other forms of housing discrimination persist. But redlining was special: because of how it worsened poverty and segregation in cities across the United States, leaving a legacy of income and racial disparities in health outcomes.

Public health is about far more than changing people's behaviors at the individual level: it's about building a society that supports health and well-being, and moving into our future by confronting the past.

_More resources about redlining:_

- [Mapping Inequality: Redlining in New Deal America](https://dsl.richmond.edu/panorama/redlining/#loc=4/36.71/-96.93&opacity=0.8), where you can explore redlining maps and original documents for your neighborhood.
- [The persistent structure of segregation and economic inequality](https://ncrc.org/holc/) from the National Community Reinvestment Coalition.
