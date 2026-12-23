# Design decisions

The decisions behind the app. What is on each page is in [CHARTS.md](CHARTS.md).

## Layout

- **Frame:** one deep basin-colored frame (`#10313f`) holds the top bar, a labeled rail (a bottom bar on a phone) and the area header. The data sits on one white sheet, panels divided by fine rules rather than boxed. Overpass for every word (800 for names and figures), Lucide icons. Color is for the data.
- **Area header:** on Overview the full plate (the name, compared area and year on the left; the area's boundary with contour rings on the right); on other tabs a compact bar held at the top of the window, followed by the key figures.
- **Tabs:** Overview, People, Housing, Economy, Getting around, Indicators, Map, with sub-tabs inside most of them.
- **Scrolling:** the page scrolls; each page's panels keep about one screen of height. Narrow screens stack.
- The redesign proposal behind this is [planning/UI-POLISH-2026-12.md](planning/UI-POLISH-2026-12.md).

## Choosing areas

- **The navbar search is the area picker.** The field shows the current area as a chip; opening it shows filter chips (All, Regions, Workshop areas, Counties, Cities/Towns), type-ahead and a browsable list. Which counties and places are listed is set in `config/areas.yml`.
- **Compare is any area against any other** (county with county, city with county, planning area with the state). Utah is only the first benchmark offered, not the only one.
- **What the compare list suggests, in order:** (1) areas of the same kind (counties for a county, cities for a city), (2) the larger areas around it: for a city, its county, the WFRC region or MPO if it lies in one, and Utah; for a county, the WFRC region, MPO and Utah, (3) anything else by search. Salt Lake City against Salt Lake County, Salt Lake City against Utah, Salt Lake County against Utah County and Salt Lake County against Utah are all first-class.
- No separate kind and area selects.

## The map

- The map is not a permanent column. It is its own tab, large enough to use, with any variable, an optional second variable (bivariate), and counties, cities, tracts or WFRC areas.
- Real basemap (OpenFreeMap), county and place names, selected outline in the accent, compared outline dashed brine red, legend overlaid with markers for the selected and compared areas.

## Years and sources

- The control is a **Year** (2009 to 2024), not "ACS 5-year period". A year means the ACS 5-year estimate ending that year (2024 is 2020 to 2024).
- **Sources are specific, never one long footnote.** Every panel names its source and the span behind the year shown ("Source: 2020–2024 American Community Survey", "Source: LEHD LODES8, 2024", "BLS QCEW, 2024"). The footer states the source for the year currently shown.

## Method chips

Published, Aggregate and Estimate are tinted chips (green, blue, amber; separate dark-mode tints) that explain themselves on hover or focus. On the area header they appear only for figures that are not published, and for large margins.

## Color grammar

- Selected area lake blue (`--sel`: `#1E5B8A`, `#8EC5EA` in dark mode), compared area brine red (`--cmp`: `#C2453D`, `#F08B7E` in dark mode), every other area sage, everywhere on screen including the map outlines and the figures on the plate. Categories are not colored: dot plots on one axis, and parts of a whole as one 100% bar per area in tones of the area's color. Exceptions: the age pyramid (men and women) and trend views with many category lines (Okabe-Ito). The PDF report follows the same grammar, set in Overpass, with the cover drawn as the area plate. Separate light and dark steps.
- **Population pyramid uses the industry convention:** males blue on the left, females pink (`#CC79A7`) on the right. A compared area is a dashed outline.
- Map data ramp is yellow to green (ColorBrewer YlGn) and a standard 3 by 3 bivariate palette, never the lake blue or brine red used for selection.

## The year control

The chosen year (with Play) drives the whole page: the pyramid and sex split redraw for it, every trend highlights it (ringed point, value label, guide), and the key figures show it. A profile is always "as of" one year. Sources that end earlier (BEA, LODES, QCEW) hold at their latest year.

## Kept from the first build

Data layer and queries, method labels and MOE handling, vintages and era split, URL hash state, accessible table views, light and dark themes, DuckDB-WASM reading the committed Parquet, no ranking or recommendations.
