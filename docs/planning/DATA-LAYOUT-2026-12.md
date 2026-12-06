# Data layout: strategic charts, one screen per sub-tab

**Status:** draft for review · **Date:** 2026-12-05 · **Branch:** `dev`
**Builds on:** Version 1 as the base (`FEEDBACK-2026-12.md`, D1), the earlier plan (`f5f02de:docs/planning/PLAN.md`, sections 2 and 5), the WFEDD workbook study (`f5f02de:docs/planning/case-studies/01-wfeed-metrics.md`), and the WFEDD CEDS 2023–2028 (its evaluation framework and Appendix III metric list).
**Scope:** which charts and figures go on which page, and the rules that size them. Not the app chrome (rail, plate, colours), which stays as built.

| § | Section | What you get |
|---|---|---|
| 1 | [One-page summary](#1-one-page-summary) | The problem, the fix, the new rail |
| 2 | [Layout rules](#2-layout-rules) | Seven rules that end the uneven cards and the scrolling |
| 3 | [The rail](#3-the-rail) | Nine tabs become five topics plus Map |
| 4 | [Page by page](#4-page-by-page) | Every sub-tab: its question, figures and three chart slots |
| 5 | [New data](#5-new-data) | Sources to add, what each feeds, effort |
| 6 | [What leaves the screen](#6-what-leaves-the-screen) | Charts dropped or moved to downloads |
| 7 | [Decisions](#7-decisions) | Eight decisions, a recommendation each |
| 8 | [Plan and checklist](#8-plan-and-checklist) | Passes with "done when" checks |
| A | [Sources](#appendix-sources) | Links behind every claim |

---

## 1. One-page summary

**The problem.** Pages were built tab by tab around Census tables, so:

- A card's height comes from its chart. When a switch puts a 100% bar and a trend line in one card, the card jumps in height, and the lead chart beside it leaves white space.
- Some sub-tabs have five or six cards and scroll; others have two.
- Figures planners use every week are hidden behind switches (average household size, units added per year) or missing (jobs–housing balance, access to jobs, homes in centers, cost burden by income tier).
- Nine topic tabs plus Indicators repeat each other: income appears in Overview, Housing and Income; education and labour force are split from jobs.

**The fix, in three parts.**

1. **One page template.** Every sub-tab is one screen: up to four figures, then exactly three chart slots (a lead and two companions of equal height). Charts fill their slot; slots never size to their chart. A switch may only group charts of the same form.
2. **Five topics, organised by planning question.** People, Housing, Economy, Getting around, plus Overview and Map. Income, education and labour force move into Economy (as the CEDS treats them); households move into People; Indicators goes to the Sources download.
3. **Strategic content only.** Each sub-tab answers one question a planner, an economic developer or the WFEDD report asks. WFRC data already in the pipeline but barely shown (access to jobs, walk access, centers, housing plus transportation cost) moves to the front. New sources fill the remaining gaps: HUD CHAS, Census building permits, Business Dynamics and Business Formation, county GDP, EDA awards.

**The new rail.**

```
 Overview        one screen, no sub-tabs
 People          Growth · Age · Households · Diversity
 Housing         Supply · Cost · Affordability
 Economy         Jobs · Industries · Workforce · Income · Business (counties)
 Getting around  Commute · Access and centers
 Map
```

17 sub-tabs, each three chart slots: 51 slots, each with one chart or a same-form switch.

---

## 2. Layout rules

**In short:** fixed slots, same-form switches, no scrolling at desktop size.

| # | Rule | Fixes |
|---|---|---|
| L1 | **One screen per sub-tab.** At 1440 × 900 everything fits below the compact bar without scrolling. Below 1000 px wide, slots stack and the page scrolls. | Pages that scroll |
| L2 | **One template.** Up to 4 figures, then a lead slot (two-thirds wide, full height) and two companion slots (one-third wide, half height each). Overview and the county Business page may use three equal slots instead. | Pages of 2 to 6 cards |
| L3 | **Slots set the height; charts fill them.** A chart never sets its card's height. Long category lists (industries, languages) show the top 10 with "Show all" in the card, which scrolls inside the card. | Uneven cards, white space |
| L4 | **A switch groups charts of one form.** Trend with trend, 100% bars with 100% bars, ranked bars with ranked bars. Charts of different forms go in different slots. | Card height jumping on switch |
| L5 | **The lead is the page's answer.** The lead is the one chart that answers the sub-tab's question, with history and, where one exists, the projection. | Equal weight for everything |
| L6 | **Figures are the measures the page is about,** each clicking through to its chart (already built). Average household size, units added and the other weekly-use numbers become figures. | Key numbers hidden in switches |
| L7 | **At most 5 sub-tabs per topic, 3 slots each.** Anything that does not fit goes to the downloads (section 6). | Growth of the chart count |

**Page template:**

```
┌ figure ┬ figure ┬ figure ┬ figure ┐
├────────┴────────┴──────┬─┴────────┤
│                        │ companion│
│  lead                  │ (half)   │
│  (two-thirds, full)    ├──────────┤
│                        │ companion│
│                        │ (half)   │
└────────────────────────┴──────────┘
```

---

## 3. The rail

**In short:** merge into five topics rather than adding group headers to nine tabs.

| Today (9 + Map) | Proposed | Why |
|---|---|---|
| Overview | **Overview** | Unchanged role |
| People, Households | **People** | Households are the unit of growth planning; household size belongs beside growth |
| Housing | **Housing** | Shaped like the moderate income housing (MIH) element: supply, cost, need |
| Jobs and economy, Income and poverty, Education | **Economy** | The CEDS groups workforce, skills and income under one economic strategy (Human Capital Development) |
| Commute | **Getting around** | Adds the Wasatch Choice access and centers measures, which have no home today (FEEDBACK D2, open question 2) |
| Indicators | (removed) | Duplicates the charts; becomes the full CSV in Sources |
| Map | **Map** | Unchanged |

Grouping headers over the nine tabs (for example "Community", "Economy", "Place") was considered. Merging is cleaner: the headers would still leave three tabs that repeat income and households, and the rail would get longer, not shorter.

---

## 4. Page by page

**In short:** each row is one slot. **Status:** ✓ built · **D** derivable from data in the pipeline · **+** new source (section 5). **Geo:** Co county · Ci city or town · P other place.

### 4.0 Overview (one screen, three equal slots)

Question: *What should I know about this place, and where is it headed?*
Figures (on the plate): Population (GPI) · Housing units (HUI) · Jobs located here (LODES; BEA for counties) · Median household income.

| Slot | Chart | Source | Geo | Status |
|---|---|---|---|---|
| 1 | Residents, households and jobs: history and projection (switch) | GPI, ACS, LODES, WFRC RTP | Co Ci | ✓ |
| 2 | Wasatch Choice measures: jobs reachable by car and transit, homes near transit, parks and trails, households and jobs in centers, each as a dot among its peers | WFRC progress layer | Co Ci | D (in `progress.parquet`) |
| 3 | Jobs per household, over time, with county and region | LODES WAC ÷ ACS households | Co Ci P | D |

### 4.1 People

**Growth** · *How fast is it growing, and why?*
Figures: Population · Annual growth rate · Households · Average household size

| Slot | Chart | Source | Status |
|---|---|---|---|
| Lead | Residents: estimates, then GPI projection with its low/high band | GPI, PEP | ✓ |
| Companion | Annual change in residents, bars | GPI, PEP | D |
| Companion | Natural increase and net migration (counties) | GPI county estimates | + check that the GPI workbook carries components |

**Age** · *Is the population ageing, and how fast?*
Figures: Median age · Under 18 · 65 and over

| Slot | Chart | Source | Status |
|---|---|---|---|
| Lead | Age pyramid, now against 10 years earlier (outline) | ACS B01001 | ✓ (add the outline) |
| Companion | Median age, trend | ACS B01002 | ✓ |
| Companion | Age groups, 100% bars: place, county, region, compared area | ACS B01001 | ✓ |

**Households** · *How many households, and what size?*
Figures: Households · Average household size · One-person households · Renter households

| Slot | Chart | Source | Status |
|---|---|---|---|
| Lead | Households: history and projection | ACS, WFRC RTP | ✓ |
| Companion | Average household size, trend with county and region | ACS B25008 ÷ B25003 | ✓ (today hidden in a switch) |
| Companion | Household types, 100% bars | ACS B11012 | ✓ |

**Diversity** · *Who lives here, and what languages do they speak?*
Figures: Hispanic or Latino · Foreign-born · Speak English less than very well

| Slot | Chart | Source | Status |
|---|---|---|---|
| Lead | Race and Hispanic origin, bars with county and region marks | ACS B03002 | ✓ |
| Companion | Languages spoken at home, top 10 | ACS C16001 | ✓ |
| Companion | Disability · no health insurance · veterans, by age (switch, one form) | ACS B18101, B27001, B21001 | ✓ |

### 4.2 Housing

**Supply** · *How much housing is being added, and of what kind?* (MIH annual report)
Figures: Housing units · Units added last year · Added as % of prior-year stock · Vacant

| Slot | Chart | Source | Geo | Status |
|---|---|---|---|---|
| Lead | Units added per year by type, stacked bars, 2000 onward | WFRC/UGRC housing unit inventory (year built); Census building permits as the place fallback | Co Ci | + (HUI year field; pipeline keeps only decade today) / + BPS |
| Companion | Homes by type | HUI; ACS B25024 fallback | Co Ci P | ✓ |
| Companion | Share of homes inside Wasatch Choice centers, by center type | HUI points × WCV centers | Co Ci | D (both layers in the pipeline) |

**Cost** · *Are housing costs rising faster than incomes?*
Figures: Median rent · Median home value · Value-to-income ratio (CEDS)

| Slot | Chart | Source | Status |
|---|---|---|---|
| Lead | Rent, home value and household income indexed to 2015 = 100, one chart | ACS B25064, B25077, B19013 | D |
| Companion | Rent bands · value bands (switch, both 100% bars) | ACS B25063, B25075 | ✓ |
| Companion | Housing and transportation cost as a share of income | WFRC progress (`h_cost`, `t_cost`, `ht_share`) | D |

**Affordability** · *Who cannot afford their housing?* (MIH need analysis)
Figures: Households paying 30%+ · Renters paying 30%+ · Owners paying 30%+ · Households at or below 80% AMI

| Slot | Chart | Source | Status |
|---|---|---|---|
| Lead | Households by income tier (≤30, 30–50, 50–80, 80–100, >100% HAMFI) and tenure, with the cost-burdened part of each bar | HUD CHAS 2018–2022 | + |
| Companion | Cost burden, renters and owners, two lines | ACS B25070, B25091 | ✓ |
| Companion | Tax-credit (LIHTC) homes placed in service, by year | HUD LIHTC database | + |

### 4.3 Economy

**Jobs** · *How many jobs are here, and who fills them?*
Figures: Jobs located here · Jobs per resident worker · Residents who work here (share) · Average annual pay (counties)

| Slot | Chart | Source | Status |
|---|---|---|---|
| Lead | Jobs: history and projection | LODES; BEA (counties); GPI/WFRC projection | ✓ |
| Companion | Inflow, outflow and live-and-work, one bar | LODES OD | D |
| Companion | Jobs by monthly earnings · age · education (switch, one form) | LODES WAC | ✓ |

**Industries** · *What is the economic base, and what is it specialised in?*
Figures: Largest industry · Fastest-growing industry (10 years)

| Slot | Chart | Source | Status |
|---|---|---|---|
| Lead | Jobs by industry with 10-year change, top 10 and "Show all" | LODES (places); BEA (counties) | ✓ |
| Companion | Location quotient against Utah, by industry | QCEW (counties); LODES (places) | D |
| Companion | Average pay by industry (counties) | QCEW | D |

**Workforce** · *Is the workforce growing and prepared?* (CEDS Human Capital)
Figures: Labour force participation, 20–64 · Unemployment rate · Bachelor's or more · Associate's degree

| Slot | Chart | Source | Status |
|---|---|---|---|
| Lead | Educational attainment, 100% bars: place, county, region, compared area | ACS B15003 | ✓ |
| Companion | Participation by group (all; mothers of children under 18; below poverty; with a disability), the CEDS "underperforming groups" | ACS S2301 | + (new rows of a table already read) |
| Companion | Residents by occupation, incl. STEM share | ACS C24010 / S2401 | + |

**Income** · *How are incomes changing, and who is left behind?*
Figures: Median household income (inflation-adjusted) · Poverty rate · Gini index (counties)

| Slot | Chart | Source | Status |
|---|---|---|---|
| Lead | Household income distribution against county and region | ACS B19001 | ✓ |
| Companion | Median household income, inflation-adjusted trend | ACS B19013, CPI-U-RS | D |
| Companion | Poverty by age | ACS B17001 | ✓ |

**Business** (counties, the WFEDD region and the state only) · *Are businesses forming, growing and surviving?*
Figures: Establishments · Net job creation · Business applications per 1,000 residents · Real GDP

| Slot | Chart | Source | Status |
|---|---|---|---|
| 1 | Establishment openings and closings per year | Census Business Dynamics Statistics | + |
| 2 | Business applications per 1,000 residents | Census Business Formation Statistics (county, annual) | + |
| 3 | Real GDP by industry; EDA awards list as a table toggle | BEA CAGDP; USAspending | + |

This page is the CEDS dashboard the plan asks for (recommendation F1) and replaces most of the WFEDD workbook's manual steps.

### 4.4 Getting around

**Commute** · *Where do people work, and how do they get there?*
Figures: Mean travel time (CEDS target: hold at the 2021 level) · Drive alone · Transit · Work from home

| Slot | Chart | Source | Status |
|---|---|---|---|
| Lead | Commute flow map | LODES OD | ✓ |
| Companion | Mode share, 100% bars over time | ACS B08301 | ✓ |
| Companion | Mean travel time · 45 minutes or more (switch, both trends) | ACS B08303, B08013 | ✓ |

**Access and centers** · *How well connected is it, now and in 2050?* (Wasatch Choice)
Figures: Jobs reachable by car · by transit · Homes within a walk of frequent transit · of a park

| Slot | Chart | Source | Status |
|---|---|---|---|
| Lead | Jobs reachable by car and by transit, 2023 against 2050, with the region | WFRC progress (`jobs_auto`, `jobs_transit`) | D |
| Companion | Walk access to transit, parks, trails, dots among peers | WFRC progress (`walk_*`) | D |
| Companion | Households and jobs in centers, and residents in centers, trend to 2050 | WFRC progress (`hhjob_centers`, `pop_centers`) | D |

A third sub-tab, **Safety** (fatal and serious-injury crashes per 1,000 residents, five years, with the pedestrian and bicycle share), is possible from UDOT's crash layer; see decision D6.

---

## 5. New data

**In short:** five WFRC measures are already in the pipeline; eight public sources fill the rest. Ordered by value.

| # | Source | Feeds | Geo | Access | Effort |
|---|---|---|---|---|---|
| 1 | WFRC progress layer (already loaded: access to jobs, walk access, centers, H+T) | Overview, Housing › Cost, Access and centers | Co Ci | In `data/wfrc/progress.parquet` | Small: charts only |
| 2 | Housing unit inventory, year built | Housing › Supply (units added per year) | Co Ci | UGRC SGID `planning.housing_unit_inventory` (UGRC, WFRC, MAG stewards) | Small: keep the year, not the decade |
| 3 | HUD CHAS 2018–2022 | Housing › Affordability | Co Ci P | HUD CHAS download, summary level 160 (place) and 050 (county), CSV | Medium |
| 4 | ACS S2301 subgroups, C24010 occupations | Economy › Workforce | Co Ci P | Census API (key from the environment) | Small |
| 5 | Census Business Dynamics Statistics | Economy › Business | Co | Census API `timeseries/bds` (confirm county support) | Medium |
| 6 | Census Business Formation Statistics, county annual | Economy › Business | Co | Excel download with data dictionary | Small |
| 7 | BEA CAGDP county GDP | Economy › Business | Co | BEA regional download (same route as CAEMP25N) | Small |
| 8 | USAspending EDA awards | Economy › Business | Co | USAspending API, filtered to EDA | Medium |
| 9 | Census Building Permits Survey, place annual | Housing › Supply (fallback, cross-check) | Ci | census.gov/permits place files | Small |
| 10 | HUD LIHTC database | Housing › Affordability | Co Ci | LIHTCPUB.ZIP (CSV) | Small |
| 11 | UDOT crash locations, 2018 onward | Getting around › Safety (if D6) | Co Ci | UDOT `TrafficAndSafety/Crash_Locations` MapServer, per-year layers | Medium |

**Considered and not proposed now:**

| Source | Why not |
|---|---|
| Taxable sales (Tax Commission, WFRC dashboard) | The WFRC layer's years and values are undocumented (decision already made); Tax Commission city files would need a data request |
| Gardner Housing Affordability Dashboard | Blocks automated access; CHAS gives the same tiers from the primary source |
| Governor's housing metrics dashboard | County-level, no download confirmed |
| UTA stop ridership | Stop-level, operational; access to transit is already covered by WFRC's walk measure |
| FCC broadband (CEDS metric) | Coverage is near-universal in four of five counties (CEDS profile); low value per chart slot. Possible as a Business figure later |
| UDOT AADT | Road-segment data, not a community measure |
| Office and industrial square feet | Proprietary (CoStar), as before |
| Hachman and Business Dynamics indexes, tourism spending | Hand-copied from reports and dashboards, as before |

---

## 6. What leaves the screen

**In short:** these stay in the CSV download and the Sources panel, not in a chart slot.

| Chart today | Where it goes | Why |
|---|---|---|
| Sex; marital status | Download (the pyramid shows sex) | Not a planning question |
| Where people were born; where they lived a year ago | Download | Low use; foreign-born stays as a figure |
| English proficiency (separate card) | Figure on Diversity | One number is enough |
| School enrollment | Download | Belongs to school districts |
| Internet access and subscription type; no vehicle | Download; no-vehicle as a figure on Commute | Low use as charts |
| Why homes are vacant; people per room | Download; vacancy as a figure | Detail for specialists |
| Households under $25,000, at $100,000+, on SNAP (trend switch) | Download | The income distribution answers it |
| Part-time share, Gini (charts) | Gini as a figure; part-time to the download | Kept as county figures for WFEDD |
| Indicators tab | Sources › Download all | Duplicates the charts |

---

## 7. Decisions

| # | Decision | Options | Recommendation |
|---|---|---|---|
| D1 | Rail | (a) merge to five topics + Map; (b) group headers over today's nine; (c) keep | **(a)**: fewer, clearer topics, no repeated income or household charts |
| D2 | Page template | (a) lead + two companions, fixed slots; (b) free grid per page | **(a)** for every sub-tab; three equal slots only on Overview and Business |
| D3 | Indicators tab | (a) remove, full table in Sources download; (b) keep | **(a)** |
| D4 | County Business page (BDS, BFS, GDP, EDA awards) | (a) build as the CEDS dashboard; (b) leave in the workbook | **(a)**: it is the CEDS's own recommendation F1 |
| D5 | HUD CHAS for the affordability lead | (a) add; (b) ACS cost burden only | **(a)**: it is what MIH plans use, by AMI tier |
| D6 | Safety sub-tab from UDOT crashes | (a) add later; (b) not at all | **(a) later**, after the core pages; the layer is refreshed nightly but carries a field-verification caveat |
| D7 | Units added as % of stock: reference line | (a) show a line only where a statute or adopted plan sets one, cited; (b) none | **(a)**, after confirming the statute's wording |
| D8 | Base year for the indexed cost chart | (a) 2015; (b) 2010 | **(a) 2015**: the first vintage with today's top rent bands, so the rent bands and the index share one base |

---

## 8. Plan and checklist

### Pass 1: template and rail (no new data)
- [ ] Fixed-slot page template (L1–L4); CardSwitch limited to one form
- [ ] Rail regrouped (D1); Indicators to the download (D3)
- [ ] Pages rebuilt from charts already built, section 4 rows marked ✓
- **Done when:** every sub-tab fits 1440 × 900 without scrolling; switching never changes a card's height; all 30 end-to-end tests pass with updated routes.

### Pass 2: derivable charts
- [ ] Jobs per household; Wasatch Choice dots; indexed costs; H+T share; access 2023 vs 2050; walk access; centers trend; homes in centers; inflow/outflow; location quotients; real income
- **Done when:** every **D** row in section 4 is on screen with its source in the Sources panel.

### Pass 3: new sources
- [ ] HUI year built → units added per year (+ BPS fallback)
- [ ] ACS S2301 groups, C24010
- [ ] HUD CHAS, LIHTC
- [ ] BDS, BFS, CAGDP, USAspending → Business page
- **Done when:** each source has a pipeline step, a `config/sources.yml` entry with its URL, a local copy under `data/source/` where it is a file, and the WFEDD workbook's county metrics can be read off the Business and Workforce pages.

### Pass 4 (optional)
- [ ] Safety sub-tab (D6)

---

## Appendix: Sources

- WFEDD CEDS 2023–2028, evaluation framework (p. 48–52) and Appendix III metric sources: https://wfrc.utah.gov/VisionPlans/CEDS/CEDS%202023-2028%20Final.pdf
- WFRC Access to Opportunities: https://wfrc.utah.gov/access-to-opportunities/ ; TAZ data: https://data.wfrc.org/datasets/access-to-opportunities-work-related-taz-based/data
- Housing unit inventory (UGRC SGID): https://gis.utah.gov/products/sgid/planning/housing-unit-inventory
- HUD CHAS: https://www.huduser.gov/portal/datasets/cp.html ; place file catalog: https://catalog.data.gov/dataset/acs-5yr-chas-estimate-data-by-place
- HUD LIHTC database: https://www.huduser.gov/lihtc
- Census Building Permits Survey: https://www.census.gov/construction/bps/
- Census Business Dynamics Statistics API: https://www.census.gov/programs-surveys/bds/data.API.html
- Census Business Formation Statistics, county: https://www.census.gov/econ/bfs/data/county.html
- County Business Patterns API: https://www.census.gov/data/developers/data-sets/cbp-zbp.html
- UDOT crash locations: https://maps.udot.utah.gov/central/rest/services/TrafficAndSafety/Crash_Locations/MapServer
- UDOT traffic data: https://connect.udot.utah.gov/business/traffic-data/
- Utah crash data portal (DPS Highway Safety Office): https://highwaysafety.utah.gov/crash-data/
- UTA stops and ridership: https://maps.rideuta.com/server/rest/services/Hosted/UTA_Stops_and_Most_Recent_Ridership/FeatureServer
- DWS moderate income housing reporting: https://jobs.utah.gov/housing/affordable/moderate/reporting
- Utah Tax Commission taxable sales: https://tax.utah.gov/econstats/sales
- Governor's housing dashboard: https://governor.utah.gov/housing/
- FCC broadband data downloads: https://broadbandmap.fcc.gov
