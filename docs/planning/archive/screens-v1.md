# Screen-by-screen metric structure (companion to PROPOSAL.md)

**Purpose:** for each screen, the metrics (with a one-line definition), the display for each, the source, and the geographies where it is shown. This is the working list to cut, add and agree with your supervisor before anything is built.
**Status:** draft for review. Items marked **?** need a decision or a source check.

## How to read this

**Display types**

| Code | Display | Use it for |
|---|---|---|
| **KPI** | Key indicator card: one number, change vs earlier year, compared-area value, small trend line, definition on hover | A headline measure |
| **LINE** | Line chart over years, chosen year ringed, margin-of-error band for ACS; projections dashed | Change over time |
| **BAR** | Bar chart (horizontal when labels are long) | Categories, any number of parts |
| **STACK** | Stacked bar (100%) | A share split compared across groups or years |
| **DONUT** | Donut | One whole split into **4 or fewer** parts that add to 100% |
| **PYR** | Population pyramid | Age by sex |
| **MAP** | Choropleth (areas shaded by a rate or share) | Where it is high or low |
| **PTMAP** | Point or line map | Stops, parks, centers, awards, commute flows |
| **TABLE** | Sortable table with CSV | Lists of items (centers, awards) |
| **TEXT** | A short fixed text block written by staff (not generated) | "Why it matters", method notes |

**Rules for choosing a display**
1. A single headline number gets a **KPI**; everything else sits beneath it.
2. **DONUT** only for four or fewer parts that sum to a whole; otherwise **BAR**.
3. Changes over time are always **LINE**. Projections are dashed and labelled.
4. **MAP** only for rates and shares (never raw counts that track population).
5. Every chart has a table view and CSV. Every value names its source and year.
6. Places are listed alphabetically, never ranked.

**Geography codes:** **S** state, **C** county, **P** city or town, **T** tract (latest year), **W** WFRC areas (region, MPO, RPO, workshop areas), **Z** traffic zone, aggregated to places.
**Phase:** **1** from data already in the app, **2** needs new sources, **3** later.

---

## 1. Summary (opening screen)

Goal: in one screen, what should a councilmember know.

| Panel | Metric and definition | Display | Source | Geog. | Phase |
|---|---|---|---|---|---|
| Headline 1 | **Population**: total residents; change over five years | KPI | Census estimates | S, C, P, W | 1 |
| Headline 2 | **Median household income**, in constant dollars | KPI | ACS | S, C, P, W | 1 |
| Headline 3 | **Renters paying 30%+ of income** on housing | KPI | ACS B25070 | S, C, P, W | 1 |
| Headline 4 | **Home value to income**: median home value divided by median household income | KPI | ACS | S, C, P, W | 1 |
| Headline 5 | **Jobs located here** | KPI | LODES | S, C, P, W | 1 |
| Headline 6 | **Mean commute time** of workers | KPI | ACS B08013 | S, C, P, W | 1 |
| Headline 7 | **Residents near frequent transit** (within a 10-minute walk) | KPI | WFRC | C, P, W | 2 |
| Headline 8 | **Projected population in 2050** | KPI | WFRC/MAG zones | C, P, W | 2 |
| Key relationship A **?** | **Jobs and workers**: jobs located here vs employed residents, with jobs per worker | LINE (two lines) | LODES WAC and RAC | S, C, P, W | 1 |
| Key relationship B **?** | **Income and housing cost**: median income, median rent and median home value, each indexed to a base year | LINE (three lines) | ACS | S, C, P, W | 1 |
| Key relationship C **?** | **Growth in people and homes**: population and housing units, indexed to a base year | LINE (two lines) | Census estimates, inventory | C, P | 1 to 2 |
| What's coming | A strip showing 2030 and 2050 population and jobs, labelled as projections | KPI (compact) | Gardner, WFRC/MAG | C, P, W | 2 |
| Brief button | Opens the two-page brief | Button | | | 1 |

The three relationships are candidates, not decided.

---

## 2. People (demographic composition)

| Panel | Metric and definition | Display | Source | Geog. | Phase |
|---|---|---|---|---|---|
| Population | Total residents and change | KPI + LINE | Estimates, ACS | S, C, P, W | 1 |
| Age and sex | Residents by five-year age group and sex, chosen year | PYR | ACS B01001 | S, C, P, T, W | 1 |
| Age groups | Share under 18, 18 to 64, 65 and over, over time | STACK + LINE | ACS B01001 | same | 1 |
| Median age | Median age of residents | KPI | ACS B01002 | same | 1 |
| Race and ethnicity | Share of residents by race, and Hispanic or Latino origin | BAR + MAP | ACS B02001, B03003 | same | 1 |
| Households | Share by type: married couple, other family, living alone, other | BAR | ACS B11012 | same | 1 |
| Average household size | Residents per household | KPI + LINE | ACS B25010 | same | 2 |
| Language | Share speaking English only, Spanish, other at home | DONUT (3 parts) | ACS B16001 | same | 1 |
| Foreign born | Share of residents born outside the U.S. | KPI + MAP | ACS B05002 | same | 2 |
| New residents | Share who lived in a different county or state a year ago | KPI | ACS B07003 | same | 2 |
| Disability | Share of residents with a disability | KPI | ACS B18101 | same | 1 |
| Income | Median household income over time, and households by income bracket | LINE + BAR | ACS B19013, B19001 | same | 1 |
| Poverty | Share of residents below the poverty line | KPI + MAP | ACS B17001 | same | 1 |
| Education | Share of adults 25+ by highest attainment | BAR | ACS B15003 | same | 1 |

About a dozen panels; "More" holds language, foreign born and disability if the screen is crowded.

---

## 3. Travel and commute

| Panel | Metric and definition | Display | Source | Geog. | Phase |
|---|---|---|---|---|---|
| How people get to work | Share of workers by mode: drive alone, carpool, transit, walk or bike, work from home, other | STACK (over time) + BAR | ACS B08301 | S, C, P, T, W | 1 |
| Commute time | Mean travel time to work; share over 45 minutes | KPI + LINE | ACS B08013, B08303 | same | 1 |
| Vehicles | Share of households with no vehicle | KPI + MAP | ACS B25044 | same | 1 |
| Live and work here | Counts and shares: live and work here, commute in, commute out, net | KPI (four) | LODES OD | S, C, P, W | 1 |
| Where workers come from, where residents work | Top places for each, and a flow map | PTMAP (flows) + BAR | LODES OD | S, C, P, W | 1 |
| Frequent transit access | % of residents within a 10-minute walk of frequent transit | KPI + LINE | WFRC Big 5 | C, P, W | 2 |
| Transit ridership | Average weekday boardings, by stop and total for the area; trend since 2017 (rail) and 2020 (bus) | PTMAP (stops) + LINE | UTA | stop, aggregated to P, C **?** | 2 |
| Transit stops and routes | Stops and routes in the area | PTMAP | UTA | P, C | 2 |
| Jobs reachable | Jobs reachable in a typical commute by auto and transit | KPI + MAP (zones) | WFRC travel model | Z, P, C | 3 |

Note: UTA's ridership page reported the feed unavailable since May 2026; confirm status before committing to the ridership panels.

---

## 4. Housing

| Panel | Metric and definition | Display | Source | Geog. | Phase |
|---|---|---|---|---|---|
| Housing units | Total housing units and change | KPI + LINE | ACS, Census estimates, inventory | S, C, P, T, W | 1 |
| Own or rent | Share of occupied homes owned and rented | DONUT (2 parts) + LINE | ACS B25003 | same | 1 |
| Vacancy | Share of homes vacant | KPI | ACS B25002 | same | 1 |
| Type of home | Share of units by type: single family detached, attached, small multifamily, large multifamily, mobile home | BAR | ACS B25024; inventory | same | 1 |
| Age of homes | Share of units by decade built | BAR | ACS B25034; inventory | same | 1 |
| Rent | Median gross rent; rent by bracket | KPI + LINE + BAR | ACS B25064, B25063 | same | 1 |
| Home value | Median home value; homes by value bracket | KPI + LINE + BAR | ACS B25077, B25075 | same | 1 |
| Cost burden | Share of renters and of owners paying 30%+ of income | KPI (two) + LINE | ACS B25070, B25091 | same | 1 |
| Home value to income | Median home value ÷ median household income | KPI + LINE | ACS | same | 1 |
| Recently built | Units permitted per year; share of homes built in the last ten years | BAR (by year) | Census permits; inventory | P, C | 2 |
| Homes in centers | Share of homes inside city and town centers | KPI | WFRC Big 5 | C, P, W | 2 |
| Housing plus transportation cost | Housing and transport spending as a share of income, for young families | KPI | WFRC Big 5 | where available **?** | 2 |

---

## 5. Economy and workforce (includes the EDA view)

County-only items are marked; they do not appear for cities.

| Panel | Metric and definition | Display | Source | Geog. | Phase |
|---|---|---|---|---|---|
| Jobs | Jobs located here; jobs per worker | KPI + LINE | LODES; QCEW | S, C, P, W | 1 |
| Industry mix | Share of jobs by industry (20 sectors) | BAR | LODES WAC | S, C, P, W | 1 |
| Pay by industry | Average annual pay by industry | BAR | QCEW | **C only** | 1 |
| Establishments | Number of establishments, over time | LINE | QCEW | **C only** | 1 |
| Who holds the jobs | Share of jobs by worker age, earnings, education | STACK | LODES WAC | S, C, P, W | 1 |
| Unemployment | Unemployment rate | KPI + LINE | ACS B23025 | S, C, P, T, W | 1 |
| Labor force | Participation rate overall and by sex | KPI + LINE | ACS B23001 | S, C, P, W | 1 |
| Workforce mix | Share of residents in white-collar, blue-collar and services occupations | DONUT (3 parts) | ACS C24010 | S, C, P, W | 2 |
| Education | Share of adults with an associate degree or higher | KPI | ACS B15003 | S, C, P, W | 1 |
| Business dynamics | Net job creation, business openings and closings, share of jobs in young firms | LINE | Census BDS | **C only** | 2 |
| County output | County GDP and industry share | LINE + DONUT (top four + other) **?** | BEA | **C only** | 2 |
| Federal awards | EDA and related awards: recipient, amount, year, project | TABLE + PTMAP | USAspending | **C only**; multi-county flagged | 2 |
| WFRC measures | Access to opportunities, vehicle miles per household, housing plus transport cost | KPI + LINE | WFRC | C, P | 3 |
| Manual items | Visitor spending, office and industrial space | Decision D8 | | | |

---

## 6. Looking ahead

All values dashed and labelled "projection", with source and vintage.

| Panel | Metric and definition | Display | Source | Geog. | Phase |
|---|---|---|---|---|---|
| County population | Projected residents 2025 to 2065 | LINE (observed solid, projected dashed) | Gardner | C | 2 |
| County households and jobs | Projected households and employment | LINE | Gardner | C | 2 |
| City and area population | Projected residents, households and jobs to 2050 | LINE + KPI | WFRC/MAG zones, RTP 2023 | P, W **?** | 2 |
| Growth rate | Projected annual growth, now to 2050 | KPI | same | C, P | 2 |
| Age in the future | Projected shares by age group | STACK **?** | Gardner | C | 3 |
| Method note | Which projection, vintage, what it does and does not assume | TEXT | | | 2 |

---

## 7. Wasatch Choice (companion, not a replacement)

Reads from WFRC's published data; links to the Progress Indicators dashboard for definitions and history.

| Panel | Metric and definition | Display | Source | Geog. | Phase |
|---|---|---|---|---|---|
| Transportation choices | % within a 10-minute walk of frequent transit; change in percentage points | KPI | WFRC Big 5 | C, P, W | 2 |
| Access to opportunities | Average jobs reachable in a typical commute | KPI | WFRC | where modelled | 2 |
| Parks and public spaces | % within a 10-minute walk of a park, trail or public space | KPI | WFRC | where available | 2 |
| Strength of centers | % of homes and jobs in centers | KPI | WFRC | C, P, W | 2 |
| Housing plus transportation cost | Share of income, young families | KPI | WFRC | where available | 2 |
| Link | "Open in the Progress Indicators dashboard" | Link | | | 2 |

Each card says "Not available" with a reason where WFRC has no value, never 0.

---

## Cross-cutting rules

- **Year control** and **Compare** apply to every panel where sensible.
- **Reliability:** small-place values with wide margins are greyed.
- **Margins of error** as bands or ±.
- **No generated prose on screen.** Labels, units and source lines come from the metric definition file; sentences appear only in the brief and report.

## Counts

| | Count |
|---|---|
| Screens | 7 |
| Panels (rows above) | 74 |
| Panels that include a KPI card | 41 |

Per screen: Summary 13, People 14, Travel 9, Housing 12, Economy 14, Looking ahead 6, Wasatch Choice 6. If that is too many, the first cuts are in People (language, foreign born, disability) and Economy (WFRC measures, manual items).
