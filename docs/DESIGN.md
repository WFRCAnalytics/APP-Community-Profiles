# Design decisions for the app rebuild

Decided with the maintainer after reviewing layout prototypes (canvas "Community profiles layout prototypes", layouts A to D). Layout D is the target. The first Svelte build (map-first with a long side panel) is being replaced.

## Layout (D)

- **Navbar:** app name, search (find any city, county or planning area), Methods, theme toggle. No link to wfrc.utah.gov.
- **Floating icon rail** (rounded, shadowed, over the page like education-explorer) for the tabs: Overview, Population, Housing, Income and education, Jobs and commute, Indicators.
- **Map workspace** (left, about 390px, balanced: neither a thumbnail nor the whole page): a map of any variable, an optional second variable for a **bivariate map** (3 by 3 palette), a legend, the area pickers (kind, area, compare) and a short key to the method labels. This replaces the list of counties.
- **Content** (right): an area header with the compare switch and a **period slider with Play**, then the tab's screen.
- **Every tab is one screen**: no page scroll at 1440 by 900; panels are fixed grids that scale. Narrow screens stack and may scroll.
- A regional atlas plate (redesign, December 2026; see docs/planning/UI-POLISH-2026-12.md): one deep basin-coloured frame (`#10313f`) holds the top bar, a labelled rail and the area header: on Overview the full plate (the name, compared area and year on the left; the area's boundary with contour rings on the right, in its own space), on every other tab a compact bar held at the top of the window (a small map of Utah, the name, compared area and year), followed by the key figures; the data sits on one white sheet, panels divided by fine rules rather than boxed. Overpass for every word (800 for names and figures), Lucide icons. Colour is for the data.

## Choosing areas

- **The navbar search is the area picker.** The field shows the current area as a chip; opening it shows filter chips (Region, MPO, RPO, Workshop areas, Counties, Cities and towns), type-ahead and a browsable list. Every row has a Compare action.
- **Compare is any area against any other** (county with county, city with county, planning area with the state). Utah is only the first benchmark offered, not the only one.
- **What the compare list suggests, in order:** (1) areas of the same kind (counties for a county, cities for a city), (2) the larger areas around it: for a city, its county, the WFRC region or MPO if it lies in one, and Utah; for a county, the WFRC region, MPO and Utah, (3) anything else by search. Salt Lake City against Salt Lake County, Salt Lake City against Utah, Salt Lake County against Utah County and Salt Lake County against Utah are all first-class.
- Needs a containment lookup in the pipeline: each place and county mapped to its county, WFRC region, MPO and RPO (spatial join in DuckDB, written to `data/meta/`).
- No separate kind and area selects.

## The map

- The map is not a permanent column. It is its own tab, large enough to use, with any variable, an optional second variable (bivariate), counties, cities or tracts, and a Wasatch Front or all-of-Utah extent. The Overview carries a smaller locator map.
- Real basemap (OpenFreeMap), county and place names, selected outline in the accent, compared outline dashed brine red, legend overlaid with markers for the selected and compared areas.

## Years and sources

- The control is a **Year** (2009 to 2024), not "ACS 5-year period". A year means the ACS 5-year estimate ending that year (2024 is 2020 to 2024); 2010 and 2020 also use the Decennial Census where it publishes the figure (the pipeline does not carry decennial tables yet).
- **Sources are specific, never one long footnote.** Every panel names its source and the span behind the year shown ("Source: 2020–2024 American Community Survey", "Source: LEHD LODES8, 2024", "BLS QCEW, 2024"). The footer states the source for the year currently shown.

## Method chips

Published, Aggregate and Estimate are colour-tinted chips (green, blue, amber; separate dark-mode tints) and the explanation appears on hover or focus on the chip itself. No separate key or legend elsewhere.

## Colour grammar

- Selected area lake blue (`--sel`: `#1E5B8A`, `#8EC5EA` in dark mode), compared area brine red (`--cmp`: `#C2453D`, `#F08B7E` in dark mode), every other area sage, everywhere on screen including the map outlines and the figures on the plate. Categories are not coloured: dot plots on one axis, and parts of a whole as one 100% bar per area in tones of the area's colour. Exceptions: the age pyramid (men and women) and trend views with many category lines (Okabe-Ito). The PDF report follows the same grammar, set in Overpass, with the cover drawn as the area plate. Separate light and dark steps.
- **Population pyramid uses the industry convention:** males blue on the left, females pink (`#CC79A7`) on the right. A compared area is a dashed outline.
- Map data ramp is yellow to green (ColorBrewer YlGn) and a standard 3 by 3 bivariate palette, never the accent or orange used for selection.

## The period control

The chosen ACS period (a slider labelled by end year, with Play) drives the whole screen: the pyramid and sex split redraw for that period, every trend chart highlights that period (ringed point, value label, guide), and the key figures show that period. A profile is always "as of" one period.

## Chart gallery to build (richer than the prototype)

Every chart has a table view and CSV. Each panel shows the selected area and, when comparing, the other area.

- **Overview:** key figures (population, households, median age, median income, rent, home value), map, population and income trends, pyramid.
- **Population:** men and women (counts, shares, sex ratio, female share over time), pyramid by period, age groups (under 18, 18 to 64, 65 and over) and 65-plus over time, race, Hispanic or Latino origin and its trend, median age over time, group quarters, language spoken at home, disability, nativity if added.
- **Housing:** own or rent, units in structure, year built, vacancy, household type and size, vehicles by tenure, rent and home value brackets, rent and owner cost burden, median rent and home value over time.
- **Income and education:** income brackets, median income over time, poverty over time, educational attainment, school enrollment, employment status and unemployment, internet access.
- **Jobs and commute:** jobs and workers over time, jobs by industry, who holds the jobs (age, earnings, education, race, sex, firm size), commute mode, travel time, where workers live and where residents work, QCEW employment and pay by industry.
- **Indicators:** the full indicator table with margins of error and method labels, CSV download.

## Kept from the first build

Data layer and queries, method labels and MOE handling, vintages and era split, URL hash state, accessible table views, light and dark themes, DuckDB-WASM reading the committed Parquet, no ranking or recommendations.
