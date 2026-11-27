# Community Profiles: plan to make it a planning and economic development tool

**Status:** draft for review · **Date:** 2026-11-26, updated 2026-11-27 · **Branch:** `dev` · **A working prototype exists (`prototype/atlas/`); the Svelte app is being rebuilt to match it.**
**Read this first:** section 1 (one page). Then section 9 (decisions) if you only have ten minutes. Where this plan and the prototype differ, the prototype decisions below win.

### What the prototype settled (2026-11-27)

The prototype was reviewed screen by screen with WFRC staff. These decisions replace the matching parts of sections 4 to 6 and 9.

| Topic | Decision | Replaces |
|---|---|---|
| Layout | One screen, two halves. Left: the selected place in topic tabs that fit without scrolling (Overview, People, Housing, Economy, Getting around, Growth). Right: all 90 places in five views (Compare places, Look inside, Commutes, Growth to 2050, Plot two measures). Six other layouts were drawn and compared; this one was kept. | §4b seven-screen rail (D1) |
| Tiles | A tile shows only the measure, its unit and value, a "low reliability" flag when the CV is over 30%, and an info icon. Clicking it maps all 90 places; comparison, spread and change live on the map. | §3 tile rules |
| Overview | A rank board (each measure's spread across the 90 places, the place marked), places most like this one, and measures where it ranks near the top or bottom. No radar: it mixed unrelated measures. | Snapshot |
| Peers | Up to two compared places, shown on every chart, strip and the map. | D5 (four) |
| Sources | Every figure has an info icon that opens one source panel: table ID and title, universe, variable-level calculation, links to data.census.gov and the Census API, margin of error and a citation to copy. A "Sources" index lists every figure, with CSV and citation copy. | §3 rule on sources |
| Exports | Every chart, the map and each page export as PNG, SVG or CSV from an export panel (preview, size, colours, title and source frame). A page exports as a ZIP of PNGs. | P4 |
| Time | Measures with annual history map year by year with a slider and play, on one colour scale across years; a Level or Change lens on every measure with an earlier period. | §4c year slider |
| Counties | County-only content appears only for counties: QCEW jobs, establishments and pay, and a WFEDD measures card whose CSV uses the WFEDD workbook's columns. | P3 (first part) |
| Growth | WFRC travel-model city-area households and jobs to 2050 (RTP 2023, release 9.0.0) beside the population projection. | §5.2 |
| Charts | Ordered categories use 100% stacked bars (place, county, region, peers); unordered categories use bars with benchmark marks. Charts that answer the same question share a card with a switch. | §5 chart types |
| Not shown | Hover-to-preview on the map (click instead); interpretive sentences (still deferred). | — |

WFEDD coverage: about 10 of the workbook's 27 metrics are in the prototype. Labor force ages 20 to 64, prime-age participation, part-time share and the Gini index come from `profiles atlas-county`. Business Dynamics, BEA, BLS business survival, FCC broadband and Gardner visitor spending are county-level additions for Phase 2. Center development, EDA funding, the Hachman and business dynamics indexes and office space per capita stay out (D10).

| § | Section | What you get |
|---|---|---|
| 1 | [The plan on one page](#1-the-plan-on-one-page) | The problem, the shift, what we build |
| 2 | [Who it serves and what they need to do](#2-who-it-serves-and-what-they-need-to-do) | Users in priority order, the tasks the tool must support |
| 3 | [Rules every screen follows](#3-rules-every-screen-follows) | Ten design and trust rules |
| 4 | [The new structure](#4-the-new-structure) | Screens, what each answers, a sketch |
| 5 | [Metrics by screen](#5-metrics-by-screen) | Every metric, why it is there, source, geography, phase |
| 6 | [Products people take away](#6-products-people-take-away) | Brief, planning data appendix, county economic pack, exports |
| 7 | [Data work](#7-data-work) | Pipeline additions, in build order |
| 8 | [Roadmap](#8-roadmap) | Phases with tasks and "done when" checks |
| 9 | [Decisions needed](#9-decisions-needed) | Ten decisions with a recommendation each |
| 10 | [Questions for other people](#10-questions-for-other-people) | Who to ask, what, and why it matters |
| 11 | [Impact Framework check](#11-impact-framework-check) | The plan against WFRC's diagnostic questions |
| 12 | [Risks](#12-risks) | What could go wrong and how we handle it |
| A | [Evidence](#appendix-a-evidence) | Where each claim comes from |

---

## 1. The plan on one page

**The problem.** The app is accurate and fast, but it is organised like the Census: nine tabs of about 50 charts, all of equal weight, about who lives in a place. It does not say how a place is changing compared with its county and region, where it is headed, what WFRC's own plans say about it, or what a planner needs for the job in front of them. That is why it reads as a data dump.

**What the evidence says** (five research notes plus six case studies, listed in Appendix A):

1. **Planners rebuild the same tables by hand, and they go stale.** Eight Wasatch Front general plans and moderate income housing (MIH) plans all rebuild one core table: AMI tiers, rent and value against affordability, tenure, housing types, with county and peer comparisons. One housing chapter amended in 2022 still uses the 1990 Census. Only one of the eight used WFRC forecasts; only one used LEHD commuting data.
2. **State law tells cities what data their plans need.** The general plan's land use and transportation elements must use population and employment projections and coordinate with WFRC's RTP. The MIH element needs a five-year need analysis. From 2026 (HB 436), the annual MIH report needs a **count of new units and their percent change against the prior year's housing stock**.
3. **WFRC already publishes most of the decision-relevant data, but not in one place.** Its open data portal includes the five Wasatch Choice progress indicators (the "Big 5") by city and county, city-area forecasts to 2050 and beyond, taxable sales by city, the Wasatch Choice centers, the housing unit inventory, RTP, TIP and TLC projects, and access to opportunities (ATO).
4. **Economic development has two levels.** Counties and the economic development district (WFEDD) work from the CEDS metrics, which carry targets, and recommendation F1 asks for a dashboard of them. Cities work from jobs located in the city, commute flows, and taxable sales.
5. **The best peer tools organise around planning tasks and hand over citable data packets.** SCAG's housing data packet was pre-certified by California for every housing element. Met Council shows the adopted forecast on the same chart as the history. CMAP shows place, county and region side by side on every table.

**The shift.** We change from *"describe the people who live here"* to *"answer the questions a planner, an economic developer or a council is asked, with the region's own data, compared with county and region, and exportable for the plan or grant they are writing"*.

**What we build** (details in sections 4 to 8):

| # | Change | Serves |
|---|---|---|
| 1 | **A Snapshot screen:** 8 headline numbers, each shown against its county and the region. It also has a "where it is headed" forecast strip, the Wasatch Choice Big 5, and a "WFRC in this community" panel. | Everyone; framework priority 1 |
| 2 | **Five screens organised by planning question,** not by Census topic: Growth & Land, Housing, Economy & Workforce, Getting Around & Access, People. Each screen is tied to a Wasatch Choice strategy or a CEDS anchor. | Framework priorities 2 and 4 |
| 3 | **A Compare Places screen for WFRC staff:** any metric across every city or county, as a map and a sortable table. It replaces today's Map and Indicators tabs. | WFRC staff (top priority) |
| 4 | **Three take-away products:** a customisable two-page **Community Brief**, a **Planning Data Appendix** (general plan and MIH tables with citations), and a **County Economic Pack** (CEDS and EDA metrics). | Framework priority 3; the WFEDD workbook |
| 5 | **New WFRC data:** Big 5 indicators, city-area forecasts, taxable sales, centers by type, housing inventory, RTP, TIP and TLC projects, ATO. Plus a few public sources (HUD CHAS, permits, county business dynamics). | All of the above |

**What we deliberately do not do:** rank or grade places; write interpretive sentences (you asked to hold them for now); use proprietary data; add a backend; build composite scores; add TAZ or MAG geographies to the picker. Tracts stay only as the building blocks of maps inside a place.

**Size.** Phase 1 uses data the app already has plus three WFRC tables that are already published at city level, so it fits the framework's estimate of 1 to 2 weeks of staff time. Phases 2 and 3 add the packs and the harder data.

---

## 2. Who it serves and what they need to do

**In short:** users in your priority order, and the concrete jobs the tool must make faster. Every screen and product in this plan traces back to a row in table 2b.

### 2a. Users (in priority order when needs conflict)

| Priority | User | What they come for | What wins in a conflict |
|---|---|---|---|
| 1 | **WFRC staff** (planning, community and economic development, analytics, consultants WFRC onboards) | Answer member questions fast, compare all cities, feed the RTP, TLC, station area plans and the CEDS, write the annual EDA report | Completeness, comparability across all places, exports, method detail |
| 2 | **City and county planners and economic development staff** | Existing-conditions data for general plans, MIH plans and reports, station area plans, economic development strategies, grants | Citable, current numbers in the shape their plan needs |
| 3 | **Elected officials** | A short, trustworthy picture to brief a council or support a funding ask | Few numbers, always with a comparison, printable |
| 4 | **Public** | Understand their community during engagement | Plain language, nothing that needs a manual |

### 2b. Jobs to be done, and where the tool serves each

Frequency comes from the planning research (note 02) and the economic development research (note 03).

| # | Job | Who | How often | Served by |
|---|---|---|---|---|
| J1 | Answer an ad hoc question: "How does our income, rent or growth compare with the county and our neighbours?" | WFRC, city | Weekly | Snapshot; Compare Places |
| J2 | Paste a citable chart or table into a staff report, grant or plan | City, WFRC | Monthly | Chart export with source and vintage |
| J3 | Pull the **housing unit count and annual growth** for the MIH report (HB 436) | City | Yearly | Housing screen; Planning Data Appendix |
| J4 | Refresh the **MIH existing conditions** tables (AMI tiers, rent and value against affordability, tenure, cost burden, subsidised units) | City, consultant | Every 1–5 years | Housing screen; Planning Data Appendix |
| J5 | Estimate **five-year housing need** with a consistent method | City | Each MIH update | Housing screen (WFRC forecast-based range); Phase 2 |
| J6 | Get **population, household and job forecasts** for the land use and transportation elements | City, consultant | Each general plan | Growth & Land; Snapshot strip |
| J7 | Build a **jobs and commuting profile** (jobs here, in and out commuters, labor shed) | City, county, WFRC | Each plan or strategy | Economy & Workforce; Getting Around |
| J8 | Track **taxable sales** trend and per-resident value against peers | City | Budget, economic development strategy | Economy & Workforce |
| J9 | Show **what the regional plan means here**: centers, RTP and TIP projects, ATO now and in 2050 | WFRC, city | Each plan; RTP cycle | Snapshot; Growth & Land; Getting Around |
| J10 | Compile the **CEDS / EDA annual report** for five counties | WFRC (WFEDD) | Yearly (today about 100 manual steps) | County Economic Pack |
| J11 | Produce a **one or two page summary** for a council, open house or grant | City, WFRC | Each engagement round | Community Brief |
| J12 | **Station area** existing conditions (½ or ¼ mile around a station) | City, WFRC (certifies these plans) | Each station area plan | Phase 3 (needs a new geography) |
| J13 | Profile **unincorporated county** areas for county plans | County | Each county plan | Phase 3 |

---

## 3. Rules every screen follows

**In short:** these rules turn "trusted data" into something a planner can cite and an official cannot misread. Rules 1 to 6 are carried over from what already works; 7 to 10 are new.

1. **One metric definition file drives everything.** Label, unit, definition, source, table ID, geography, vintage and reliability rule are defined once. Tiles, charts, exports and the PDF all read it. No number or label is typed by hand. This fixes the error class seen in the Mountainland, Draper and Big 5 tools.
2. **Every number has a comparison next to it:** the county and the WFRC region by default, plus up to four peers the user picks. Peers are never assigned by the tool, and there are no ranks by default.
3. **Every number states its source and year,** on screen and burned into every export.
4. **Four kinds of number look different:** observed, survey estimate (with margin of error), modelled, and projected (dashed, labelled with its plan, e.g. "RTP 2023"). They are never blended into one line.
5. **Missing means "Not available", with a reason.** It is never shown as 0. Data suppressed for confidentiality says so.
6. **Small-place reliability is visible.** Survey estimates with a coefficient of variation of 30% or more are greyed, keep their margin of error on hover, and are left out of the brief.
7. **Change has one definition everywhere:** percentage points for shares, percent for counts. Survey (ACS) change is measured only between non-overlapping periods (for example 2015–19 against 2020–24). Annual sources (population estimates, LODES, taxable sales) use annual series.
8. **Neutral language.** "Higher than the county", never "better" or "strong". A threshold appears only when a law or adopted plan sets it, and the rule is cited (for example HB 436's 2.5%, or a CEDS target).
9. **Each screen opens with the question it answers,** and is tagged with the Wasatch Choice strategy or CEDS anchor it supports.
10. **A place is identified by its Census ID, never its name.** WFRC tables keyed by name go through one tested crosswalk, and the build fails on duplicates or misses. This prevents the Weber County duplicate-row error found in the Big 5 dashboard.

---

## 4. The new structure

**In short:** seven screens instead of nine tabs plus Map and Indicators. The first is a snapshot. Five answer planning questions. The last is a staff tool for comparing all places. Products open from the Report button.

### 4a. Geography

| Profile any of these | Shown as benchmarks | Used only inside maps | Removed from the picker |
|---|---|---|---|
| Counties; cities and towns; other Census places (unincorporated communities, metro townships) | County (for a city or place), WFRC region, Utah, user-chosen peers | Tracts (and TAZ for forecast and ATO maps) | MPO, RPO, workshop areas (decision D2) |

**Data coverage.** WFRC-sourced metrics (Big 5, forecasts, centers, projects) exist for cities, counties and a few "small areas". For other places they say "Not available for this kind of place" (rule 5). Forecasts are for WFRC "city areas", which include assigned unincorporated land, and are labelled that way.

### 4b. Screens

| # | Screen | The question on the screen | Strategy or anchor tag | Replaces today's |
|---|---|---|---|---|
| 1 | **Snapshot** | What should I know about this place, and how does it compare? | All four strategies | Overview |
| 2 | **Growth & Land** | How fast is it growing, where is it headed, and where is growth planned? | City and town centers | Parts of Population |
| 3 | **Housing** | Is there housing for the people who live and work here, at prices they can pay? | Housing options | Housing; parts of Households and Income |
| 4 | **Economy & Workforce** | What is the economic base, who works here, and is it growing? | CEDS anchors | Jobs; parts of Income and Education |
| 5 | **Getting Around & Access** | How connected is it to jobs, transit and parks, and what is planned? | Transportation choices; parks and public spaces | Commute |
| 6 | **People** | Who lives here and how is that changing? | (context) | Population, Households, Income, Education |
| 7 | **Compare Places** (staff) | How does every city or county look on one measure? | (tool) | Map; Indicators |

**Screen layout** (every topic screen, 2 to 6, follows it):

```
┌ Header: place name · county · data as of · [Compare: County ✓ Region ✓ + Add peer] · [Report ▾] ┐
│ Rail │  QUESTION THIS SCREEN ANSWERS                          [Strategy tag]                      │
│      │  ┌ 3–4 key figures, each with county and region values beside it ┐                        │
│  1   │  └──────────────────────────────────────────────────────────────┘                        │
│  2   │  ┌ Main relationship chart ───────────┐  ┌ Map inside the place (tracts) ─┐               │
│  3   │  │ e.g. history + forecast, one series │  │ or flows / centers / projects  │               │
│  4   │  └────────────────────────────────────┘  └────────────────────────────────┘               │
│  5   │  ┌ Supporting charts (2–4) ┐  ┌ "What WFRC offers here" links: programs, tools, plans ┐     │
│  6   │  └─────────────────────────┘  └───────────────────────────────────────────────────────┘    │
│  7   │  Sources and notes for this screen (generated from the metric file)                        │
└──────┴─────────────────────────────────────────────────────────────────────────────────────────────┘
```

**Snapshot layout:**

```
┌ 8 headline tiles: value · 5-yr and 10-yr change · county and region values · source/year · reliability ┐
├ Where it is headed (RTP 2023 city area): population · households · jobs in 2030 · 2040 · 2050         ┤
├ Wasatch Choice progress (Big 5): this place vs region, link to WFRC's indicators dashboard            ┤
├ WFRC in this community: centers by type · TLC awards · certified station area plans · RTP/TIP projects┤
└ Locator map                                                                       [Build a brief →]  ┘
```

### 4c. What changes in the interface

| Keep | Change | Remove or move |
|---|---|---|
| Visual design system, colours, fonts, rail, dark mode | Tabs become the seven screens above | Per-card analyst toggles (donut / bars / 100% / line) on public screens. Each chart gets its one best form; the table view stays. |
| Area search and shareable URLs | Compare becomes "county + region by default, add peers" instead of one free pairing | The global year slider with Play on topic screens. Screens show the latest data, and trend charts show the history. The slider moves to Compare Places. |
| Margins of error, method chips, source lines | Charts get one consistent title pattern: question, then metric | The 60-row "Indicators" table moves to a full data download (it also clashed with WFRC's "progress indicators" name) |
| Commute flow map (the most decision-relevant piece today) | The PDF report becomes the Brief and the Appendix (section 6) | Bivariate map moves to Compare Places (staff) |
| Guided tour | Tour is rewritten for the new screens | Rarely used ACS tables (veterans, marital status, group quarters, residence one year ago) stay in the data download only |

---

## 5. Metrics by screen

**In short:** about 60 metrics, each tied to a job from section 2. Status **✓** means already in the app or derivable from tables it has. **+W** means a new WFRC source, **+P** a new public source.

**Legend.** Geography: **Co** county · **Ci** city or town · **P** other Census place. Phase: **1**, **2** or **3** (section 8).

### 5.1 Snapshot

| Tile or panel | Metric | Job | Source | Geo | Status | Ph |
|---|---|---|---|---|---|---|
| Tile 1 | Population, with 5- and 10-year change | J1, J6 | Census population estimates | Co Ci P | ✓ | 1 |
| Tile 2 | Housing units, with units added last year and in 5 years | J3 | WFRC housing unit inventory; ACS B25001 where it has none | Co Ci P | +W | 1 |
| Tile 3 | Jobs located here, with 5-year change | J7 | LEHD LODES (workplace) | Co Ci P | ✓ | 1 |
| Tile 4 | Jobs per household (jobs-housing balance) | J7 | LODES ÷ ACS households | Co Ci P | ✓ | 1 |
| Tile 5 | Median household income, inflation-adjusted, 10-year change | J1 | ACS B19013 | Co Ci P | ✓ | 1 |
| Tile 6 | Households paying 30%+ of income for housing | J4 | ACS B25070 + B25091 | Co Ci P | ✓ | 1 |
| Tile 7 | Jobs reachable within a typical commute (auto; transit) | J9 | WFRC Access to Opportunities | Co Ci | +W | 1 |
| Tile 8 | Taxable sales per resident | J8 | Tax Commission via WFRC `Taxable_Sales` | Co Ci | +W | 1 |
| Strip | Population, households, jobs in 2030, 2040, 2050 | J6 | WFRC city-area projections (RTP 2023, adopted) | Co Ci | +W | 1 |
| Strip | Big 5: ATO, transportation choices, H+T cost, park availability, strength of centers; place vs region | J9 | WFRC progress measures (`a7274c`, BIG5 layers) | Co Ci | +W | 1 |
| Panel | Centers in this place, by type | J9 | WCV Centers and Regional Land Uses | Co Ci | +W | 1 |
| Panel | TLC awards (count, dollars, plan types); certified station area plans; RTP and TIP projects (count, by phase) | J9 | WFRC TLC, SAP, RTP, TIP layers | Co Ci | +W | 2 |

### 5.2 Growth & Land

| Metric | Job | Source | Geo | Status | Ph |
|---|---|---|---|---|---|
| Population, households and jobs: history, then the adopted forecast on the same chart (dashed after the base year) | J6 | Estimates, ACS, LODES + WFRC city area | Co Ci (P: history only) | ✓ / +W | 1 |
| Average household size, trend | J6 | ACS | Co Ci P | ✓ | 1 |
| Age structure shift: pyramid now against 10 years earlier; share under 18 and 65+ | J6 | ACS B01001 | Co Ci P | ✓ | 1 |
| **Share of homes, jobs and land in each center type** (metropolitan, urban, city, neighborhood; districts reported separately) | J9 | WCV centers + housing inventory (homes) + LODES (jobs) | Co Ci | +W | 1 |
| Share of homes and jobs in centers, trend 2019–2025 | J9 | WFRC BIG5 centers layer | Co Ci | +W | 1 |
| Forecast growth by center (households, jobs to 2050) | J6, J9 | WFRC `CENTER_gdb` | Co Ci | +W | 2 |
| Future land use mix: acres by generalised class, maximum dwelling units per acre | J6 | WFRC Generalized Future Land Use 2025 | Co Ci | +W | 2 |
| Map: forecast household and job growth by TAZ inside the place | J6 | WFRC TAZ projections | Co Ci | +W | 2 |

### 5.3 Housing (shaped like the MIH element and report)

| Metric | Job | Source | Geo | Status | Ph |
|---|---|---|---|---|---|
| Housing units by type (single-family detached, townhome, 2–4 units, 5+ units, mobile) and by decade built | J4 | WFRC housing unit inventory (parcel-based); ACS B25024/B25034 for places | Co Ci P | +W / ✓ | 1 |
| Units added per year and % change against prior-year stock, with the HB 436 2.5% reference cited | J3 | Housing unit inventory; Census building permits as a cross-check | Co Ci | +W +P | 1–2 |
| Building permits by type, 10 years | J3 | Census Building Permits Survey (place files) | Co Ci | +P | 2 |
| Tenure (own / rent) and trend | J4 | ACS B25003 | Co Ci P | ✓ | 1 |
| Home value, rent and income indexed to a base period (do costs outpace incomes?) | J4 | ACS B25077, B25064, B19013 | Co Ci P | ✓ | 1 |
| Cost burden by tenure | J4 | ACS B25070, B25091 | Co Ci P | ✓ | 1 |
| Households by income tier (≤30, 30–50, 50–80, 80–100% AMI) and tenure, with cost burden in each tier | J4, J5 | HUD CHAS | Co Ci P | +P | 2 |
| HUD income limits and the affordable rent and price at 50% and 80% AMI, against the rent and value distribution | J4 | HUD income limits; ACS B25063, B25075 | Co Ci P | +P / ✓ | 2 |
| Subsidised (LIHTC) units | J4 | HUD LIHTC database | Co Ci | +P | 2 |
| Housing + transportation cost as % of income | J4, J9 | WFRC BIG5 affordability | Co Ci | +W | 1 |
| Five-year household growth range (low / WFRC forecast / high) as an input to need | J5 | WFRC city-area forecast | Co Ci | +W | 2 |
| Homes in centers and near frequent transit | J9 | Housing unit inventory (center and transit-distance fields) | Co Ci | +W | 2 |

### 5.4 Economy & Workforce (two tiers)

**City and place tier**

| Metric | Job | Source | Geo | Status | Ph |
|---|---|---|---|---|---|
| Jobs located here by sector, 10-year change | J7 | LODES | Co Ci P | ✓ | 1 |
| Jobs by earnings band | J7 | LODES | Co Ci P | ✓ | 1 |
| Jobs here against employed residents; in-commuters, out-commuters, live-and-work | J7 | LODES | Co Ci P | ✓ | 1 |
| Taxable sales, inflation-adjusted trend, per resident, by supersector; compared with county | J8 | WFRC `Taxable_Sales` | Co Ci | +W | 1 |
| Labor force participation, including prime age (25–54) | J10 | ACS B23001 (new table) | Co Ci P | +P | 1 |
| Educational attainment, including associate's degree | J10 | ACS B15003 | Co Ci P | ✓ | 1 |
| Resident occupation mix | J7 | ACS C24010 (new table) | Co Ci P | +P | 2 |
| Unemployment rate, county only when a place is small (rule 6) | J10 | ACS B23025 | Co Ci (P greyed) | ✓ | 1 |

**County tier** (labelled "County-level data", also shown on city pages as county context)

| Metric | Job | Source | Status | Ph |
|---|---|---|---|---|
| Employment, establishments, average wage by sector; location quotient against Utah | J7, J10 | BLS QCEW | ✓ (LQ derived) | 1 |
| CEDS metrics against targets: prime-age participation, mean commute time held at the 2021 level, establishment and job growth (2%/yr) | J10 | ACS, QCEW, CEDS 2023–2028 | ✓ / derived | 1 |
| Business applications per 1,000 residents | J10 | Census Business Formation Statistics | +P | 2 |
| Establishment entry and exit, job creation | J10 | Census Business Dynamics Statistics | +P | 2 |
| GDP and per-capita personal income | J10 | BEA | +P | 2 |
| Federal (EDA) awards list and total | J10 | USAspending API | +P | 2 |
| Utah's five targeted industries: jobs, LQ, wage (with a note that they overlap) | J10 | QCEW + GO Utah definitions | +P | 3 |

### 5.5 Getting Around & Access

| Metric | Job | Source | Geo | Status | Ph |
|---|---|---|---|---|---|
| Commute flow map: where residents work, where workers live (top 10 + other) | J7 | LODES | Co Ci P | ✓ | 1 |
| Commute mode share and mean travel time, trend | J7, J10 | ACS B08301, B08303 | Co Ci P | ✓ | 1 |
| Households with no vehicle | J9 | ACS B25044 | Co Ci P | ✓ | 1 |
| Jobs reachable by auto and transit, now and 2050 | J9 | WFRC ATO (city table; TAZ map) | Co Ci | +W | 1 (map: 2) |
| % of residents within a 10-minute walk of frequent transit; of daily transit | J9 | WFRC Big 5 | Co Ci | +W | 1 |
| % of residents within a 10-minute walk of a park or trail | J9 | WFRC Big 5 | Co Ci | +W | 1 |
| RTP projects in the place: map, list, miles and cost by mode and phase | J9 | WFRC RTP 2023 projects | Co Ci | +W | 2 |
| TIP-funded projects (2027–2032) | J9 | WFRC TIP | Co Ci | +W | 2 |
| Fatal and serious-injury crashes, 5-year trend; pedestrian and bicycle share | J9 | UDOT crash locations | Co Ci | +P | 3 |

### 5.6 People (context, kept compact)

| Metric | Source | Status | Ph |
|---|---|---|---|
| Age and sex (pyramid), median age | ACS | ✓ | 1 |
| Household types | ACS | ✓ | 1 |
| Race and Hispanic or Latino origin | ACS | ✓ | 1 |
| Language spoken at home; limited English | ACS | ✓ | 1 |
| Disability; health insurance; internet subscription | ACS | ✓ | 1 |
| Household income distribution; poverty | ACS | ✓ | 1 |
| Share of residents in WFRC Community Focus Areas | WFRC (decision D8) | +W | 3 |

### 5.7 Compare Places (staff)

Any metric from 5.1–5.6, for all counties, all cities, or all places: a map with a sortable table (alphabetical by default) and CSV/XLSX download. The year slider with Play and the bivariate map live here.

### 5.8 Considered and left out (and why)

| Left out | Why |
|---|---|
| City GDP, city occupational wages, detailed-industry LQs | No reliable public source below county; any figure would be modelled |
| Retail "leakage" in dollars | Misleading for cities with regional retail centers; shown as per-resident taxable sales instead |
| Gini, subgroup gaps, unemployment for small places | Margins of error larger than the estimate; county tier only |
| Hachman index, tourism spending, broadband | Hand-copied, irregular sources. Link out unless an owner commits to yearly updates (decision D10). |
| Office and industrial square feet; Esri lifestyle spending | Proprietary |
| EJScreen, HUD AFFH | Removed or rescinded federally |
| Composite scores or ranks | No peer MPO grades its members; it would conflict with WFRC's convener role |

---

## 6. Products people take away

**In short:** the framework says success is use in plans, grants and meetings. These four products are how the profile leaves the screen.

| Product | What it is | For job | Built from | Ph |
|---|---|---|---|---|
| **P1 Community Brief** | Two printable pages. The user turns sections on or off and reorders them (framework priority 3): snapshot tiles, forecast, Big 5, housing, economy, commute map, WFRC in this community. Facts and comparisons only, no generated sentences. Also comes in a poster size. | J11, J1 | The existing PDF engine (`web/src/report`), re-planned | 1 |
| **P2 Planning Data Appendix** | Numbered tables and figures with a citation line each, as PDF and XLSX. Mirrors the state General Plan Writing Guide's "data point → source" list and the MIH element tables (AMI tiers, rent and value against affordability, tenure, housing type, units added, forecasts, jobs and commute). | J3–J7 | Metric file + new HUD and permits data | 2 |
| **P3 County Economic Pack** | For any WFEDD county or the district: the CEDS and EDA metric set in the workbook's own names and order, each with trend, target (where the CEDS sets one), source and year. Exports as chart images and a long-format table (Date, County, Label, Value, Source, Table ID) so the existing report steps still work. | J10 | Metric file; QCEW, ACS, BDS, BFS, BEA, USAspending | 1 (ACS/QCEW part), 2 (rest) |
| **P4 Exports everywhere** | Every chart: PNG/SVG with title, source and year burned in, and CSV. Every screen: XLSX. A full data download replaces the Indicators tab. Stable deep links. | J2 | Metric file | 1 |

---

## 7. Data work

**In short:** foundations first, then the cheapest high-value sources. Every new source enters through the metric file (rule 1) and the crosswalk (rule 10).

| # | Work package | Output | Effort | Ph |
|---|---|---|---|---|
| D-1 | **Metric definition file** (`config/metrics.yml`): id, label, unit, definition, source, table, geography, kind (observed / estimate / modelled / projected), reliability rule, screen | One file read by the app, the PDF and the exports | M | 0 |
| D-2 | **Place crosswalk**: WFRC names (`GEONAME`, `CITY_NAME`, `City`, `Community`) → Census GEOID, with a test that fails on duplicates and misses | `config/crosswalk_wfrc.csv` + test | S | 0 |
| D-3 | **WFRC progress measures + Big 5 layers** (`a7274c`, BIG5 centers, H+T, transit, parks). Recompute change from levels with rule 7; treat known false zeros as missing. | Parquet by place and year | S | 1 |
| D-4 | **City-area forecasts, RTP 2023 adopted** (population, households, jobs by type, 2019–2050). RTP 2027 is a later swap (decision D4). | Parquet | S | 1 |
| D-5 | **Taxable sales** (WFRC service, 2014–15 to 2024–25, by sector), inflation-adjusted | Parquet | S | 1 |
| D-6 | **Centers**: dated snapshot of the WCV layer; share of homes (housing inventory points by `CENTERTYPE`), jobs (LODES block centroids) and land by type | Parquet | M | 1 |
| D-7 | **Housing unit inventory** by place: units by type, decade built, center, distance to transit | Parquet | M | 1 |
| D-8 | **ACS additions**: B23001 (labor force by age), C24010 (occupation), B25106 (cost burden by income), B19083 (Gini, county only) | Config entries | S | 1 |
| D-9 | **QCEW location quotients** and CEDS target table | Derived | S | 1 |
| D-10 | **ATO by TAZ** rolled up to place (household-weighted), 2023 and 2050 | Parquet + TAZ geometry | M | 2 |
| D-11 | **RTP 2023, TIP 2027–32 and TLC projects** clipped to places | Parquet + geometry | M | 2 |
| D-12 | **HUD CHAS, income limits, LIHTC; Census building permits** | Parquet | M | 2 |
| D-13 | **County business dynamics**: BFS, BDS, BEA, USAspending | Parquet | M | 2 |
| D-14 | **Future land use mix** | Parquet | M | 2 |
| D-15 | **Station-area geography** (½ / ¼ mile buffers built from blocks); **unincorporated county remainder** | New geographies | L | 3 |
| D-16 | **UDOT crashes**; property tax base (source location to confirm) | Parquet | M | 3 |

Refresh schedule (documented in METHODOLOGY.md): ACS each December; population estimates each May (counties) and July (places); LODES and QCEW when released; WFRC layers on each build, with a dated snapshot so profiles do not change silently.

---

## 8. Roadmap

**In short:** four phases, each ending with something reviewable on GitHub Pages. Phases follow the framework's phasing. Only Phase 0 has no visible change.

### Phase 0: Foundations (no visible change)
- [x] Atlas data in the pipeline: `profiles wfrc` (WFRC open data) and `profiles atlas` (data/web/atlas/), matching the prototype's data
- [ ] `profiles atlas-county` run with a Census key (S2301, S2303, B19083 for the WFEDD card)
- [ ] Atlas page in the Svelte app (`web/atlas.html`), first running the prototype's code on pipeline data, then rebuilt as components
- [ ] D-1 metric definition file covering every metric already shown (the prototype's `X` and `PROV` registries are the starting point)
- [ ] D-2 WFRC place crosswalk with test
- [ ] Geography scope change per decision D2
- [ ] Reliability rule (rule 6) and change rule (rule 7) implemented in the data layer, with unit tests

**Done when:** every existing tile and chart reads its label, source and year from the metric file; the crosswalk test passes; all existing tests pass.

### Phase 1: Decision-ready profile (framework near-term priorities 1–4)
- [ ] New rail: Snapshot, Growth & Land, Housing, Economy & Workforce, Getting Around & Access, People, Compare Places
- [ ] Snapshot with 8 tiles, forecast strip, Big 5 strip, centers panel
- [ ] Default benchmarks (county + region) on every tile and chart; "Add peer" up to four
- [ ] Data D-3 to D-9
- [ ] Economy county tier with QCEW, LQ and CEDS targets
- [ ] P1 Community Brief (toggle and reorder sections) and P4 exports
- [ ] P3 County Economic Pack, ACS and QCEW part
- [ ] Rewritten tour; METHODOLOGY.md updated
- [ ] **Test with 3–5 city planners, one economic developer and the WFEDD workbook owner** (framework Phase 1 asks for this)

**Done when:** a planner can answer J1, J2, J6, J7, J8, J9 and J11 without leaving the app; the WFEDD owner confirms which workbook metrics the pack covers; axe, unit and end-to-end tests pass.

### Phase 2: Planning and economic development packs
- [ ] P2 Planning Data Appendix (MIH and general plan)
- [ ] Data D-10 to D-14
- [ ] Housing screen: CHAS income tiers, AMI thresholds, permits, LIHTC, five-year growth range
- [ ] Getting Around: RTP and TIP projects, ATO TAZ map
- [ ] P3 full (BDS, BFS, BEA, USAspending)
- [ ] "WFRC in this community" panel complete (TLC, SAP, projects)
- [ ] "What WFRC offers here" links per screen (programs, tools, plans)
- [ ] Share the metric file with Mountainland AOG (framework Phase 2 coordination)

**Done when:** a city can build its MIH existing-conditions chapter and the annual unit count from the Appendix alone; the EDA report can be produced from P3.

### Phase 3: Advanced (only where demand is shown)
- [ ] Station-area and unincorporated-county geographies (D-15)
- [ ] Swap forecasts to RTP 2027 on adoption (expected May 2027)
- [ ] Safety, property tax base, targeted industries, Community Focus Areas (per decision D8)
- [ ] Reconsider factual comparison sentences (you deferred these)
- [ ] Move to the WFRC server

### How we will know it worked (framework: "measure use, not traffic")
- Hours the WFEDD owner spends on the EDA report, before (baseline at the Phase 1 test) and after.
- Number of general plans, MIH plans or reports, station area plans and grants that cite the profiles (ask at the MIH report cycle; WFRC receives these reports).
- Feedback from the Phase 1 test sessions, plus a feedback link on every brief and appendix.
- Exports per month, if WFRC's server allows privacy-respecting analytics.

---

## 9. Decisions needed

◆ = blocks the phase shown.

| # | Decision | Options | Recommendation | Blocks |
|---|---|---|---|---|
| **D1** ◆ | Restructure into the seven screens of section 4 | Yes / adjust | **Yes.** Reuses most components; the change is organisation, not a rewrite. | Phase 1 |
| **D2** ◆ | Picker scope | (a) WFRC's six counties and their cities and places; (b) all of Utah | **(a) by default, with Utah kept as a benchmark.** WFRC-only metrics would be empty for most of the state, and statewide adds noise for WFRC staff. Drop MPO, RPO and workshop areas from the picker. | Phase 0 |
| **D3** ◆ | Wasatch Choice progress indicators (the framework's key question) | (A) link only; (B) show the Big 5 values in the profile, plus a link to the dashboard; (C) fully rebuild them here (history, maps, "learn more") | **(B), see below** | Phase 1 |
| **D4** | Forecast vintage | RTP 2023 adopted; RTP 2027 draft; both | **RTP 2023 adopted until RTP 2027 is adopted (May 2027).** Public profiles should not show a draft that may change; WFRC staff have the draft layers directly. | Phase 1 |
| **D5** | Benchmarks and peers | County + region default, up to 4 user peers, no ranks; or suggested peers | **Settled by the prototype: county + region default, up to 2 user peers** (only two peer colours stay distinct for colour-blind readers). "Places most like this one" is shown as a starting point, with its 18-measure method stated. | Phase 1 |
| **D6** | Reliability cut-off | CV 20% (NYC), 30% (Census guidance), 40% | **30%** for greying; hide from the brief above it | Phase 0 |
| **D7** | HB 436 housing-unit figure | Publish as a baseline; show as a reference estimate; leave out | **A reference estimate, clearly labelled, until WFRC housing staff and the state housing office (HCD) agree on the method.** A number cities file with the state needs an agreed source. | Phase 1 |
| **D8** | Community Focus Areas on the People screen | Phase 1 / Phase 3 / not at all | **Phase 3, after WFRC confirms the definition and naming.** The RTP and the open data layer currently define it differently. | Phase 3 |
| **D9** | Who reviews the brief and appendix layouts before release | A named WFRC reviewer | **One planner and one CED staff member** | Phase 1 release |
| **D10** | Hand-copied WFEDD items (Hachman, tourism, broadband, center development status) | Keep with an owner / link out / drop | **Link out unless the WFEDD owner commits to yearly updates** | Phase 2 |

### D3 in detail: how to treat the Wasatch Choice progress indicators

| | (A) Link only | **(B) Topline + link** | (C) Full integration |
|---|---|---|---|
| What the user sees | A button to the dashboard | The five values for this place against the region, with trend and source, in the Snapshot and on the matching screens; "Learn more" opens WFRC's dashboard | The indicators rebuilt here with history, maps and explanation |
| Effort | None | Small (D-3) | Large, and repeated each time the indicators change |
| Planning value | Low: users leave the profile for a slow, separate tool | **High: WFRC's strategic measures sit next to the context that explains them** | High |
| Trust | Inherits the dashboard's known issues on screen | **We apply our own checks** (crosswalk, missing ≠ 0, one change definition) and report issues back to the owners | Same as B |
| Impact Framework "Strategic position" Q4 (duplication) | No duplication | **Little: the dashboard keeps the full story** | Duplicates the dashboard |
| Brand | Weak | **Strengthens Wasatch Choice** (the framework asks for this) | Strong, but blurs which tool is official |
| Risk | Low | The dashboard is still DRAFT, so values may change. Label "draft" until it is final. | Two tools can drift apart |

**Recommendation: (B) now.** Revisit (C) only if WFRC decides the profiles should become the main home for the indicators. The FY27 work program plans "supportive indicators", so coordinate with that team before Phase 2.

---

## 10. Questions for other people

| Ask | Who | Questions | Why it matters |
|---|---|---|---|
| Q1 | **WFEDD workbook owner** (1-hour session) | Which metrics does the EDA require, and which are your own? Can we see last year's report? How many hours does it take? Are the center development rows real? Where do the 78% and 20,000 goals come from? | Scope and success baseline for P3 |
| Q2 | **WFRC analytics (Big 5 owners)** | Can the progress tables carry a Census GEOID? Fixes for the Weber County duplicate and the zeros that mean "missing"? One definition of change? When does the dashboard leave DRAFT? What "supportive indicators" are planned for FY27? | D3; avoids duplication |
| Q3 | **WFRC community and economic development staff** | Which center count is right (the reports differ)? Is there an agreed method for the HB 436 housing-unit count? Can the profile link each city's MIH report (WFRC receives them)? | Snapshot panel; D7 |
| Q4 | **WFRC data owners** | Licence and reuse terms for the housing unit inventory, the Big 5 layers and the TLC, SAP and RTP layers; any UTA ridership plans | Publishing rights |
| Q5 | **3–5 city planners** (one large, one mid, one small or rural city, one county) | Test the Phase 1 build against their current task | Framework Phase 1 test |

---

## 11. Impact Framework check

WFRC's framework (Sept 2026, `framework/wfrc-impact-framework-2026-09.md`) asks every activity to name its **primary driver**. For this tool it is **Effective Implementation**: helping cities do their plans, reports and grants with regional data. Better Plans and Stronger Support follow from that.

| Diagnostic question | Answer in this plan |
|---|---|
| **Better Plans** — What need does it address? | Cities rebuild the same existing-conditions tables by hand and they go stale (§1, note 02). |
| Is it anchored in the Wasatch Choice strategies? | Each screen is tagged to a strategy; the Big 5 and centers lead the Snapshot (§4, §5). |
| How will we measure impact? | Plans and reports citing the tool; EDA report hours (§8). |
| **Stronger Support** — Who are the primary users and why is it relevant to them? | Section 2: users in priority order and 13 jobs. |
| How will they easily understand and explain it? | Question-led screens, default comparisons, a two-page brief, plain labels (rules 2, 8, 9). |
| Who should be engaged before milestones? | WFEDD owner, Big 5 team, CED staff, 3–5 planners (§10). |
| **Effective Implementation** — How does the product advance the plan? | It puts RTP forecasts, centers, ATO and projects into city plans, as statute already requires them to coordinate with the RTP (§5.2, §5.5). |
| What concrete supportive actions can WFRC take? | "What WFRC offers here" links to TLC, station area planning assistance and tools (§8 Phase 2). |
| **Resource efficiency** — Can we automate an existing workflow? | Yes: the ~100-step EDA workbook becomes P3, and city data tables become P2. |
| **Strategic position** — Are we duplicating someone else? | No city-level, current, comparable profile exists in Utah (Gardner and GO Utah stop at county). Option B in D3 avoids duplicating the dashboard. |
| **Maintaining trust** | Rules 1–10: generated labels, visible reliability, neutral language, no grades, sources on every export. |

---

## 12. Risks

| Risk | Handling |
|---|---|
| Scope creep into a data warehouse | Every metric must trace to a job in §2b; §5.8 records what we left out |
| WFRC source data errors reach officials | Crosswalk test; missing ≠ 0; recompute change; report issues to owners (Q2) |
| Draft data read as final (Big 5 dashboard, RTP 2027) | "Draft" label on the source line; adopted forecasts only (D4) |
| A quasi-official number (HB 436 count) is filed with the state and challenged | Reference label until the method is agreed (D7) |
| Forecasts read as targets or facts | Dashed, labelled with plan and vintage, "city area" caveat |
| Live WFRC layers change under a published profile | Dated snapshot each build; the source line shows the snapshot date |
| A source disappears (has already happened with BEA CAEMP25, EJScreen and AFFH) | Prefer stable programs; the metric file records a substitute |
| Too much for 1–2 weeks of staff time | Phase 1 is limited to existing data and three city-level WFRC tables |

---

## Appendix A: Evidence

| Note | What it covers | Path |
|---|---|---|
| Framework | WFRC Impact Framework (Sept 2026), plus the Community Profiles application drafts (Nov 2026) | `framework/` |
| Case studies 01–06 | WFEDD workbook, Mountainland, Draper, Big 5 dashboard, current prototype, data sources | `case-studies/` |
| Research 01 | WFRC's plans and measures 2021–2026 (RTP, Wasatch Choice, CEDS, TLC, SAP, forecasts, ATO) | `research/01-wfrc-plans.md` |
| Research 02 | Utah planning law (recodified 2025, HB 436 of 2026) and eight Wasatch Front plans | `research/02-local-planning-process.md` |
| Research 03 | Economic development: EDA and CEDS rules, practice, Utah fiscal data, metrics to avoid | `research/03-economic-development.md` |
| Research 04 | Nine peer profile tools and the patterns that make them decision tools | `research/04-peer-tools.md` |
| Research 05 | Data inventory: 486 WFRC services checked, state and federal sources, top 15 additions | `research/05-data-inventory.md` |
| Archive | Last round's proposal and screen list (superseded by this plan) | `archive/` |

Claims marked **[unverified]** in the research notes are not relied on for any decision here without a matching question in §10.
