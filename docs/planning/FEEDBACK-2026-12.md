# Feedback on the two viewers, December 2026: decisions to make

Draft for discussion. It turns the review notes on the two community profile viewers into decisions, one per point. Nothing here is built yet.

- **Version 1** is the app on `main` (and the new `dev`): rail of thematic buttons, sub-tabs, key-figure tiles, the two-variable map on Overview, the year slider with Play.
- **Version 2** is the Wasatch Front Atlas, kept on the branch `design/atlas` (last commit `d244bf1`). Its plan and prototype live in that branch's `docs/planning/` and `prototype/atlas/`.

**Direction:** version 1 is the base. Version 2 is a source of parts, not a layout.

Each decision lists what the reviewers said, what is proposed, and what is still open. Tick or edit the proposal; open questions are collected at the end.

---

## D1. Version 1 stays the base

**Said:** the first version presents the information; the second presents a complex set of ways to present it. The first is easier to get acquainted with.

**Proposed:** keep version 1's structure (rail, sub-tabs, tiles, cards, Svelte components). Bring over pieces of version 2 only where they fit that structure (see D9). The atlas page (`web/atlas.html`) is not merged to `dev`.

---

## D2. Wasatch Choice progress measures lead the profile

**Said:** the thematic buttons are excellent. The Wasatch Choice progress measures could be shown together as a summary, and/or separately as the lead items of each thematic button.

**Proposed:** both.

- **Overview** becomes the summary across themes: one row of progress measures per theme, each linking to its tab. No map on Overview (see D4).
- **Each thematic tab** opens with its own progress measures as the first row of tiles, above the Census figures.

The measures come from WFRC's published progress-measure layer (ArcGIS item `a7274c`, by city, county and region). A first mapping of its fields to version 1's tabs:

| Tab | Progress-measure fields |
|---|---|
| People | `pop_proj_*`, `median_age_*` |
| Households | `hh_proj_*` |
| Housing | `HCOST_*`, `TCOST_*`, `HPLUST_*` (housing plus transportation cost) |
| Income and poverty | `median_income_*`, `persons_below_poverty_*` |
| Education | `persons_with_bachelors_*` |
| Jobs and economy | `weighted_ato_jobauto_*`, `weighted_ato_jobtransit_*` (access to jobs), `hhjob_wcc_pct_*` (households and jobs in centers) |
| Commute | `commuters_drive_alone_*`, `commuters_public_transport_*`, `commuters_work_home_*`, `commuter_travel_time_*`, `hh_20min_walk_transit_*` |
| (no tab yet) | `hh_5min_walk_parks_*`, `hh_10min_walk_parks_*`, `hh_5min_walk_trail_*`, `hh_10min_walk_trail_*`, `pop_within_centers_*` |

**Open:**
- Which of these fields are the official Wasatch Choice progress measures, and which are supporting data? The list above is every field in the layer, not WFRC's official set.
- Parks, trails and centers have no home tab. Options: a new "Growth and centers" tab, or put them under Housing (where people live) and Commute (getting around).
- Several fields duplicate Census figures version 1 already shows (median income, poverty, bachelor's degrees, commute mode). Show the progress-measure version, the Census version, or both with their sources?

---

## D3. Comparison with all Wasatch Front places, as a pop-up

**Said:** keep the "compare to" function of version 1. The dot distribution of all Wasatch Front communities from version 2 is liked, but as an optional view (click to open), not dedicated space; one variable at a time, not all at once. "83rd out of 90" will not be liked; showing the distribution is better.

**Proposed:**

- Keep version 1's "Compare with another area" exactly as it is.
- Add a small "See across the Wasatch Front" control on each key-figure tile and trend card. It opens a pop-up with one variable: a dot strip of every place of the same kind, this place and the compared area marked and labelled, the county and region values as reference lines. Hover a dot for the place's name and value.
- No rank numbers anywhere: not in the pop-up, the tiles, the exports or the CSVs.

**Open:** which places go in the strip for a county (the other counties only, or all places)? Proposed: the same kind of area as the one shown.

---

## D4. The map becomes its own last button

**Said:** love the map of version 1 and its two-variable 3×3 map and legend. Make it the last thematic button, a standalone multipurpose tool, rather than a map built into each thematic group. The summary button can be the overview across categories with no map.

**Proposed:**

- New rail button **Map**, last in the rail, full working area.
- It keeps version 1's map as it is: one or two variables, the 3×3 legend, counties/cities/tracts, full screen.
- Overview loses its map; its space goes to the progress-measure summary (D2) and the population and income trends.
- The commute flow map stays in Commute → "Where they go", since it is that topic's main chart, not a general map.

**Open:** should the Map tab also offer version 2's other map modes (tracts inside one place; growth to 2050)? Proposed: tracts already exist in version 1's map; add growth to 2050 only once D9's projection data is in.

---

## D5. The year slider stays, with less emphasis

**Said:** love the time slider and Play, but it could sit lower in the visual hierarchy; people still need to know it is there.

**Proposed:**

- Replace the wide slider in the context bar with a compact year control: the year as a button with a small Play beside it. Clicking the year opens the slider in a small pop-over.
- The first-visit tour (`lib/tour.ts`) points to it once.
- Charts that show the year keep marking it, so changing it stays visible.

**Open:** is a year button too hidden? Alternative: a short slider (about a third of today's width) with no tick labels.

---

## D6. Fewer, larger containers

**Said:** information containers sometimes get too small, especially in version 2. Prioritize: show the most important information bigger and give controls (tabs, toggles) for related information or other views of it. Version 1 is good at this.

**Proposed:** a rule for every sub-tab: one lead chart takes at least half the area; at most three supporting cards beside it; anything more moves behind a toggle on the card (e.g. count/share, chart/table) or to another sub-tab. Sub-tabs that hold more (Income → Income has five cards) are split or toggled.

**Open:** none; to be reviewed tab by tab with screenshots.

---

## D7. Basic figures only on Overview and thematic pages; bigger, higher sub-tabs

**Said:** some space in both sites keeps showing basic information (like population) in every view; summary and thematic pages are enough. The sub-thematic buttons (Income, Poverty and work) could be bigger and higher.

**Proposed:**

- The context bar shrinks to one line: area name, compare control, the compact year (D5).
- **Kept (Pukar):** the small map of the area within Utah and the area-type line under the name. The review did not ask to remove them; the first layout commit (`a4a748d`) dropped them by mistake. They come back in the one-line bar: the map at the left, the area type as small text after the name.
- Population and other basic figures appear on Overview and on the tab they belong to (People), not across every view.
- Sub-tabs move above the tiles, directly under the context bar, at a larger size (roughly the rail labels' size), so the tiles change with the sub-tab below them.

**Open:** is the context bar itself the "persistent basic info" meant here, or the tiles row? Both are addressed above; confirm.

---

## D8. Search: no separate Ctrl K palette

**Said:** neutral on Ctrl K. It may be better for quick search than picking from a long list, or not needed with version 1.

**Proposed:** keep version 1's area picker as the one place to choose an area, and make sure it filters as you type with the cursor already in the search box. The `/` key opens it from anywhere. No second search control.

---

## D9. What to bring over from version 2

Version 2's interface code (`web/src/atlas/legacy.js`) does not transfer as-is; the ideas and the data pipeline do. Proposed, in order of value:

| Piece | Where it goes in version 1 | Source on `design/atlas` |
|---|---|---|
| **Kept (Pukar):** exact table IDs and a source sheet for every figure | every card's source line opens a sheet with table ID, variables and formula | prototype `srcOpen`, `openSource` |
| PNG, SVG and CSV export from each chart, sized to the chart, 300 dpi | a download button on every card | `276f672`, `3f31b61` |
| Population, households and jobs: ACS history plus WFRC travel-model projections to 2050 | People and Households trends; Map tab "growth to 2050" (D4) | `pipeline/wfrc.py`, `pipeline/atlas.py`, `c644b0f` |
| Wasatch Choice centers in WFRC's official colours | a map layer in the Map tab | `3b6f9ce` |
| Commutes in both directions at once, richer tooltips, up to 50 flows | Commute → "Where they go" | `a9c6208`, `3f31b61` |
| Housing counts (units by type, by year built, occupied/vacant, owner/renter) | Housing → Homes | prototype housing page |
| Panels shown only for counties (QCEW, WFEDD measures) | Jobs and economy, county only | prototype `PAGES_COUNTY` |
| Follow the system theme until the reader picks one | theme toggle | `e565296` |

**Not brought over:** the left/right two-pane layout, the five map-stage views, the scatter ("plot two measures"), the separate search palette, rank numbers.

---

## Proposed order of work

1. **Layout** (D4, D7, D5): Map as the last button, Overview without a map, one-line context bar, larger sub-tabs above the tiles, compact year control. *Done, `a4a748d`; the area map and type line restored with the container review.*
2. **Progress measures** (D2): pipeline for the `a7274c` layer into version 1's data, then Overview summary and the lead tiles per tab. *Done, `4274f33`, with the defaults in D2's open questions: every modelled field, parks/trails/centers on the Overview only, Census copies left out.*
3. **Wasatch Front pop-up** (D3). *Built: an "Across the region" button on trend cards and a small icon on each key-figure tile (Census and Wasatch Choice) open a dot strip, one measure at a time, no ranks. Dots use the viridis ramp (liked in review). Cities and towns sit among the cities, towns and metro townships of the WFRC counties (CDPs among CDPs); counties among Utah's counties; workshop areas among each other; the AOG, MPO and state among the counties. Counts (residents, households, housing units) show only areas of the same kind and no county, region or state lines, so the AOG, MPO and state get no count pop-up.*
4. **Container review** (D6), tab by tab. *Built: every sub-tab is one lead chart at full height on the left and two cards stacked on the right. Related charts share one card with a small switch in its header (CardSwitch): for example age groups, sex and marital status; or the four commute trends. Charts that were dropped from view: none; the LODES earnings, race and education cards are in the workforce card's "Break down by" picker, and the industry of employed residents moved from Poverty and work to Jobs and economy, Industries.*
5. **Pieces from version 2** (D9), one at a time, starting with sources and exports.
   - *Source sheet built:* every card's note ends with "Tables and formula", which opens a sheet with the dataset, each table linked to data.census.gov with its title, the formula, every variable with its label (for the selected year's vintage), how WFRC areas are built when one is shown, and a citation to copy. LODES and QCEW cards name their dataset and link to it.
   - *Exports built:* a download button on every chart card gives PNG (300 dpi, resolution written into the file), SVG or CSV. Images are the card as shown (title, chart or table, source line) plus a line naming the area and any compared area. The SVG is plain shapes and text with the fonts embedded, so it stays editable in Illustrator, Inkscape or PowerPoint. Exports use the current theme. Maps and the region pop-up: see *Map downloads built* below.
   - *Growth to 2050 built:* residents, households and jobs as history (ACS 5-year for residents and households, LODES for jobs) in a solid line and WFRC's travel-model projection (2023 RTP city-area layers, 2019 to 2050) dashed, each as published, not joined. On Overview (a Residents / Households / Jobs switch in place of the population trend), People › Age and sex (beside median age), Households › Household makeup (in place of the households trend) and Jobs › Workforce (beside jobs located here). Places take the city area of their name; counties, the AOG and the state sum the city areas inside them; for the MPO and its counties and cities, residents and households are WFRC's own progress-measure figures. Workshop areas and tracts have no projection. The Map tab's "growth to 2050" mode (D4) is still to come.
   - *Wasatch Choice centers built:* a "Wasatch Choice centers" switch on the Map tab draws WFRC's centers and districts (WCV_Centers_and_Regional_Land_Uses, 622 shapes) over the shading, in the colours of that layer's own renderer, with a key in the legend; the shading fades while they are shown. Hovering a center gives its name, type and city.
   - *Commutes: nothing to bring over.* Version 1's flow map already draws both directions at once (the default), offers the top 50, 100, 250 or all routes, and has the richer tooltips (a route's share of commuters and both directions; a place's flows in, out and net). The atlas commits caught the atlas up to it. What version 1 lacks is an image export of the map, which goes with map exports.
   - *Housing counts built:* the Homes cards (units in structure, year built, occupied and vacant, why vacant) and Households' own-or-rent card have a Share / Number switch; Number draws the counts of homes (or households) as bars, with each one's share in its tooltip.
   - *County panels built:* Jobs gains an Economy sub-tab for the areas BLS QCEW covers (counties, the state, the WFRC region, Morgan RPO). Lead: all covered jobs, establishments or average annual pay, 2014 to 2025 (QCEW ownership 0, industry 10: private and government together). For counties and the state, beside it: labor force participation of people 20 to 64 (S2301), the part-time share of workers 16 to 64 (S2303), both 2017 to 2024, and the Gini index (B19083, 2010 to 2024), from `profiles county-measures`; a vintage is kept only where the API's labels show each column is the expected row. Not yet brought over: taxable sales per resident (the WFRC sales layers are by city, so it is not a county-only panel).
   - *System theme: already in version 1.* It follows the system setting until the reader picks Light or Dark (the navbar button cycles Auto, Light, Dark; the choice is kept per viewer). Added: the theme is set in the page head before the first paint, so a dark-mode reader no longer sees a light flash while the app loads.
   - *Growth to 2050 on the Map tab built (D4):* a "Growth to 2050" switch shades cities (for a city) or counties (for anything else) by the projected change in residents, households or jobs from 2024 to 2050, as a percent or a number, from the same projections as the Growth cards. Hovering an area gives its change, where it sits among the others and its projected line from 2019. Tracts are off in this mode (no projections). Taxable sales per resident: skipped for now (the layer's years and values are undocumented).
   - *Map downloads built:* the Map tab and the commute flow map each have a download button that saves the panel as a 300 dpi PNG: title, figures, the map rendered afresh at print resolution (basemap, shading or routes, centers), legend, scale bar, attribution and source line, plus a line naming the area. Controls and on-screen instructions are left out. PNG only (a map is a picture, so an SVG would only wrap it). The "Across the region" pop-up has the chart cards' download menu: PNG (300 dpi) or SVG of the pop-up as shown (title, the area among its peers, dot strip with the county, region and state lines, key, source), or CSV of every area's value, largest first, with the selected and compared areas and the reference lines marked.

The two kept items (the area map in D7, the source sheet in D9) go in whenever the step that touches them comes up.

Each step is a separate commit on `dev` with screenshots for review.

## Open questions for the discussion

1. Which progress-measure fields are WFRC's official set (D2)?
2. Where do parks, trails and centers go: a new tab, or split across Housing and Commute (D2)?
3. Where both exist, show the progress-measure value, the Census value, or both (D2)?
4. Is a year button enough, or a short slider (D5)?
5. "Persistent basic info": the context bar, the tile row, or both (D7)?
6. Map tab: add growth to 2050 as a mode (D4)?
