# Proposal: evolving Community Profiles into a strategic profile

**Discussion draft for supervisor review.** Nothing here is decided or built. It is written to produce decisions, so each section ends in a choice. Evidence is in [case-studies/](../case-studies/) (six short studies built from live use of each tool, focused on metrics and sources). The current app's design is in `docs/DESIGN.md`, untouched.

---

## 1. The idea in one paragraph

Today the app **describes** communities with census data. The Impact Framework asks it to **support decisions** with *better-chosen* strategic information, not more data. We keep the app as the data foundation and add a short, curated **strategic layer**: five WFRC strategic indicators, forecasts, a county economic view that replaces the EDA spreadsheet, and a two-page brief officials can take to a meeting. It stays static, open-data and free of a backend.

## 2. What the studies tell us (metrics and sources)

| Study | What its metrics and sources teach us |
|---|---|
| **WFEED workbook** | ~30 county-level economic metrics, updated by hand from 14 websites. About half are ACS data we nearly have; the rest are business dynamics, GDP, federal awards, WFRC measures, and a few that are stale, proprietary or hand-copied. |
| **Mountainland** | The most planning-oriented metric mix: current conditions beside forecast growth, land use, housing pipeline, transport facts. Its failings are in serving: typed numbers, no dates, a broken feed shown as 0. |
| **Draper** | A handful of headline metrics presented well (definition on hover, comparison on every chart, history then a marked forecast), but built on licensed Esri data we cannot reuse, with labelling and unit errors. |
| **WFRC progress indicators** | The five metrics closest to the framework (access, choice, cost, parks, centers) with excellent "why it matters" text. But their data has problems: "change" defined three ways, a duplicate place name giving a wrong county value, missing data stored as 0, and thin coverage in Tooele, Morgan and Box Elder. |
| **Our current app** | Trustworthy, fast, comparable, exportable. No strategic metrics, no forecasts, no summary, no default benchmark. |

**Common thread:** trust failures in all four references came from **typed numbers, undefined units, missing dates, and gaps shown as zeros**. The design below makes those structurally impossible.

## 3. Proposed shape

**Audience:** public officials first (cities mainly), then the public. WFRC staff, including the EDA reporter, are served by a county economic view.

| Screen | Answers | Status |
|---|---|---|
| **Summary** (opening) | What should I know? 8 headline tiles with definition on hover, 3 key relationships shown as charts, "what's coming" strip, brief button. Numbers and charts only; no generated prose on screen | New |
| **What's changing** | Five- and ten-year change, versus county, region and similar places | New |
| **People** (demographic composition) | Who lives here and how is that changing? Age, race and ethnicity, households, income, education, language, disability, newcomers | Reworked from ACS tabs |
| **Travel and commute** | How do people get around, how long does it take, how is it shifting, and who rides transit? Commute mode and time trends, vehicles, where residents work and workers come from, transit ridership by stop and route | Reworked and new (UTA) |
| **Housing** | What homes exist, what do they cost, and what is being built? Units by type and age, tenure, rent and value, cost burden, recent permits | Reworked and new (inventory, permits) |
| **Economy and workforce** (includes the EDA metric view) | Who works here, what jobs pay, where workers come from, is the business base growing? | Reworked |
| **Looking ahead** | Expected people, homes, jobs, clearly marked as projections | New |
| **Wasatch Choice** (a short companion, not a replacement) | This community's values for the five WFRC indicators, with a link into the existing Progress Indicators dashboard for the full story, definitions and history | New |

The metric list for each screen, with its definition, display type (card, bar, donut, map and so on), source and geography, is in the companion file `screens-v1.md`.

There is no separate "Map" or "Data explorer" tab. Each curated screen carries its own maps and charts for its topic. The full set of ACS tables remains available as a downloadable data pack and CSV on each chart, not as a screen.
| **Reports** | Two-page brief, existing profile and poster, chart images, data pack. The **only** place with auto-written sentences (see rule 8) | Brief new |

### The metric set

Three tiers, about 25 strategic metrics in all:

| Tier | Contents | Where used |
|---|---|---|
| **Core** (about 12) | Population and change; households; median income (real); home value to income; housing cost burden; jobs here and jobs per worker; commute mode and time; where residents work; education; poverty; housing mix and age | Summary, brief |
| **Strategic** (about 13 plus the EDA set) | The five WFRC indicators; transit ridership; housing inventory and permits; projections; business dynamics; county GDP | Topic screens, Wasatch Choice companion, looking ahead |
| **Reference** | The existing ~50 ACS tables, LODES and QCEW detail | Behind each topic's charts and in the data pack; no tab |

**Inclusion test.** A metric earns a place only if it answers a named question for a named user; ties to a Wasatch Choice strategy or an economic development question; is valid at the geographies shown; uses open data we can refresh; is understandable in one line; and is reliable at the size of place shown.

### Metrics and sources by topic

The four Wasatch Choice strategies organise the rows below, but WFRC's Progress Indicators dashboard stays the home of those five indicators. Here they appear as headline values with a link out, alongside the supporting topic metrics.

| Topic | Headline metric (source) | Supporting metrics (source) |
|---|---|---|
| **People** | Population and five-year change (ACS, Census estimates) | Age groups; race and ethnicity; household types; median income (real); education; poverty; language; disability; newcomers (ACS) |
| **Travel and commute** (Transportation choices) | Residents near frequent transit (WFRC Big 5) | Residents near any transit (WFRC); weekday boardings and trend by stop and route (UTA); mode share, commute time and trend, zero-vehicle households, where residents work and where workers live (ACS, LODES); jobs reachable by auto and transit (WFRC model; later phase) |
| **Housing** (Housing options) | Housing plus transport cost (WFRC Big 5, where available) | Units by type and age, units built recently (Housing Unit Inventory, permits); cost-burdened renters and owners, home value to income (ACS); homes in centers (WFRC) |
| **Parks and public spaces** | Residents near a park, trail or public space (WFRC Big 5) | Trail miles, trailheads (UGRC; later phase) |
| **Centers** | Homes and jobs in centers (WFRC Big 5) | Center list with type and walkability (WFRC) |
| **Economy and workforce** | See section 5 | |
| **Looking ahead** | County population, households, employment 2025 to 2065 (Gardner) | City and area population, households, jobs to 2050 (WFRC/MAG zone projections) |

### Trust rules (from the framework and the studies)

1. **Every number is generated from one metric definition file**: label, unit, year, source line, plain definition. Nothing is typed by hand. (Fixes the Mountainland and Draper error classes.)
2. **Hover definition card on every headline metric** (variable, source, vintage, definition), borrowed from Draper.
3. **Four kinds of number, styled differently:** observed, estimate (with margin of error), modelled, projected (dashed, labelled, with source and scenario). Never blended in one line.
4. **Missing data says "Not available" and why.** Never 0.
5. **One definition of "change" everywhere:** percentage points for shares, percent for counts.
6. **Small places get reliability flags;** unreliable values are greyed on screen and left out of the brief's sentences.
7. **Neutral language.** "Higher than 80 percent of Davis County cities", never "poor" or "strong".
8. **Auto-written sentences stay in the PDF report and two-page brief, not the dashboard.** They come from fixed, reviewed templates and are omitted when inputs are missing; a fixed set of test communities guards against silent changes.
9. **Place identity is a Census ID, never a name.**

## 4. What reusing WFRC's own indicators requires

The five WFRC indicators are the strategic core, but the live review found problems that we must design around rather than copy. Our app reads their data for a companion view and links to the Progress Indicators dashboard; it does not replace it.

| Finding | Design consequence |
|---|---|
| "Change" is defined three ways | Recompute all changes from the underlying levels with one definition |
| A duplicate place name returns a wrong county value (verified for Weber County) | Join on a Census-ID crosswalk; fail the build on duplicates |
| Missing data stored as 0 (parks in Tooele, Morgan, Box Elder) | Treat 0 from those layers as "not available" until WFRC confirms |
| No "not available" state | Our own empty-state design |
| Access to opportunities has two observed years | Show the two points honestly; no trend line |
| Thin coverage in 3 of our 6 counties | Say so on the page; ask WFRC what is planned |
| Sources are "draft", terms unstated | Decision D6 below |

**Worth telling the WFRC analytics team:** the Weber duplicate, the zero-as-missing parks values and the change definition. It also protects our reuse.

## 5. The EDA / WFEED workstream

The workbook owner should find "most if not all" of what they need in the app. What the studies show about the **process**:

| Today | Proposed |
|---|---|
| ~100 manual steps across 14 websites each year | A pipeline that refreshes automatically; manual steps only for the few items with no feed |
| Values pasted into long tables, 60 pivot tables refreshed by hand | One county page and one data pack, regenerated by the pipeline |
| One chart per metric, "X by County", pasted into the report | The same charts exported as images from the app, with source and year built in |
| Latest data is 2022 or 2023 | Latest ACS (2024) as soon as it is out |
| 5 counties, county only | 6 counties (with Box Elder), county pages, plus city views where data allow |
| Free-text labels, undocumented goals | One definition file; goals only where an adopted plan sets one |

**Proposed deliverable: an "EDA pack"** for any county or the region: the full workbook metric set in the workbook's own names and order, each with trend, source and year; exportable as chart images and as a long-format table (Date, County, Label, Value, Source, Table ID) so the owner's existing report steps still work.

### Route for each workbook metric

| Route | Metrics | Phase |
|---|---|---|
| **Already in the app or derived from tables we already have** | Total population and growth; labor force size and participation (overall); mean commute time; transit share; attainment (total) and associate share; home value to income; "unattainable" housing (as a clean B25106-style definition); jobs (from LODES and QCEW, replacing the cancelled BEA series); establishments (QCEW) | 1 |
| **New ACS tables** (small pipeline addition) | Participation for mothers of young children, people in poverty, people with disabilities; part-time share; Gini; STEM occupation share; attainment by race and ethnicity | 1 to 2 |
| **New open API (county level)** | Net job creation and establishment entry and exit (Census BDS, free key); county GDP and arts share (BEA, free key); EDA and other federal awards (USAspending, no key) | 2 |
| **WFRC data replaces an older source** | Access to opportunities, vehicle miles per household, housing plus transport cost (WFRC model and Big 5, instead of the CNT download) | 2 to 3 |
| **Manual, but only if an owner commits to an annual update** | Hachman Index, Business Dynamics Index, visitor spending (Gardner dashboard), center development status, broadband | Decide (D8) |
| **Context only or dropped** | Exports over GDP (metro only), business survival (state only), office and industrial square feet (proprietary), water stress (2014) | Dropped or "context" card |

**Federal awards need more than a county total** (the owner's own note). Show the award list (recipient, amount, year, project) with a county summary and a map where locations exist; flag awards that span counties.

**Before building:** a 1-hour walkthrough with the workbook owner to confirm which metrics the EDA actually requires, see last year's report, and measure hours spent today. That baseline is the framework's "reduced staff time" measure.

## 6. Phasing

Phase 1 needs no new data collection (framework priorities 1 to 4).

| Phase | What | Waits on |
|---|---|---|
| **1** | Summary screen (tiles and charts); change and comparison; reliability flags; two-page brief; economy view; **EDA pack v1** from existing and ACS-derived metrics (about 15 of the workbook's metrics); metric definition file; test with a few city planners | D1 to D4 |
| **2** | Wasatch Choice companion (WFRC indicators); UTA ridership on the Travel screen; housing inventory and permits; projections; EDA pack v2 (BDS, BEA, awards, WFRC measures); resources page | Place-ID crosswalk; D5 to D8 |
| **3** | Jobs-reachable accessibility with future years; zone-level maps; parks, trails, broadband, land use; center status; statewide pilot | Model methods review |

## 7. Risks

| Risk | Handling |
|---|---|
| Scope creep into a data warehouse | The inclusion test; capped metric count; every metric has an owner |
| Auto text in the brief states something wrong | Fixed templates, margin-of-error thresholds, test communities, omit when unsure |
| WFRC indicator data errors reach officials | Recompute from levels; treat zeros as missing until confirmed |
| Projections read as facts | Distinct styling and labels; two sources shown, not blended |
| Unclear data terms | Ask WFRC, UTA, Gardner before Phase 2 |
| A source disappears (the BEA jobs series already did) | Prefer stable programs; document substitutes |
| Manual inputs rot | Few, each with an owner and review date |

## 8. Decisions needed

◆ marks decisions that block a phase.

| # | Decision | My recommendation |
|---|---|---|
| **D1** ◆ | **Restructure:** Summary opening screen and curated topic screens (People, Travel and commute, Housing, Economy, Looking ahead) plus a Wasatch Choice companion, replacing today's nine tabs, Map and Indicators table? The Progress Indicators dashboard stays as is. | Yes; it keeps existing work |
| **D2** | **Box Elder:** outside the five-county WFRC region the app uses and absent from the EDA workbook. How does it roll up? | A normal county in the EDA pack; no six-county total unless WFRC defines one |
| **D3** ◆ | **Who approves** the brief's sentence templates and layout? | A named WFRC reviewer |
| **D4** | **Peer groups and small-place cut-off** for comparisons | County peers plus a similar-size band; start with 30% coefficient of variation as the suppress threshold *(my starting value)* |
| **D5** ◆ | **Projections:** Gardner for counties, WFRC/MAG zone data for cities, shown side by side? | Yes; RTP 2023 now, RTP 2027 when final |
| **D6** ◆ | **Data terms** for WFRC indicators, Housing Unit Inventory, UTA data | Ask each owner early |
| **D7** | **Targets:** comparisons only, or goals? | Comparisons only; an optional "adopted goal" field only where a plan sets one and is cited |
| **D8** | **Manual EDA items** (Hachman, Business Dynamics Index, visitor spending, center status, broadband): keep or drop? | Keep only those with an owner committed to annual updates |
| **D9** | **Resource links** (Wasatch Choice materials, grants, assistance): who owns them? | Needs a named owner; with none, defer |
| **D10** | **Measuring success** without a backend | Interviews after Phase 1, a feedback link on the brief, and the owner's baseline hours for the EDA update |

## 9. Questions the sources could not answer

1. Which metrics does the EDA require, and how does last year's report use the charts?
2. How many hours does the EDA update take today?
3. Are the Center Development projects real? Who set the participation and net-job goals?
4. Is the WFRC indicator dashboard final, and will it fix the issues above?
5. Are the RTP 2027 projections final? How should a zone that crosses a city boundary be summed?
6. Is city-level projection from Gardner planned? (None found.)
7. Does the access-to-opportunities model cover outlying Tooele, Morgan and Box Elder, and can it add more years?
8. Which county counts for an EDA award that spans several?

---

*Not covered on purpose:* indicator-by-indicator definitions, chart specifications and pipeline design. They follow once the decisions above are made. A fuller source catalog is in [references/06-data-sources.md](../case-studies/06-data-sources.md).
