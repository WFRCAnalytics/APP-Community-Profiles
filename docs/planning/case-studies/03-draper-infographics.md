# Study 3: Draper City Infographics dashboard

**What it is:** a three-page infographic dashboard for one city, made with Esri Business Analyst and shown in an ArcGIS Dashboard.
**Link:** https://draper.maps.arcgis.com/apps/dashboards/799958f100194a2f96bd323857dc7d89 ("Esri Data June 2026")
**How this study was done:** the dashboard was opened in a real browser (Playwright driving Edge) on 2026-11-14 at 1600, 1280 and 390 px wide. All three infographics were read in full, **every one of the 54 clickable tiles was clicked (24 open drill-downs, 30 do nothing)**, every chart was hovered, and the comparison dropdowns, "View table", legend toggles, zoom menu, map, keyboard use and printing were tested.
**Focus of this study:** the **metrics** offered and the **sources** behind them. Values are mentioned only where they expose a source or labelling problem.

---

## At a glance

| | |
|---|---|
| **Audience** | Business attraction and residents *(inference: the logo links to the city's economic development page)* |
| **Geography** | One city. Benchmarks: Salt Lake County, Utah County (Draper straddles both), Utah, U.S. |
| **Structure** | A button bar with three infographics; tiles open drill-downs |
| **Metrics** | About 200 variables over three pages; about 30 to 40 numbers visible per page |
| **Source** | Almost entirely **proprietary** (Esri estimates and forecasts, Data Axle, BLS-based spending model, MRI-Simmons survey) |
| **Export** | None. "View table" on a chart is the only way to see the numbers, and it cannot be copied. |
| **Speed** | Usable after 6 to 7 seconds; 411 requests, at least 4.9 MB |

**Bottom line:** the best **communication** of the three studies (a few headline numbers, detail on demand, benchmarks one click away), and the weakest on **sources**: modelled data that cannot be checked, plus labelling and unit errors in plain view.

![Economic Overview](img/draper-1-economic.png)
*Page 1, Economic Overview: a dark frame around a white infographic page. Eight headline numbers at top right.*

---

## The metrics

### Page 1: Economic Overview

| Metric | How shown | Source | Drill-down |
|---|---|---|---|
| Population, households, average household size, median age | Headline tiles | Esri 2026 estimate | Households tile opens household size (not households); population tile opens a growth-rate chart with no stated years |
| Daytime population | Tile | Esri with Data Axle | none |
| Median home value, median household income, per capita income | Tiles | Esri 2026 | none |
| Number of businesses and employees | Tiles (totals only, no industry) | Data Axle | none |
| White-collar, blue-collar, services shares | Tiles, built from 22 occupation groups (formula in template) | Esri 2026 | 22 occupations with a county, state or national comparison |
| Unemployment rate | Tile | Esri 2026 | Employed versus unemployed donut |
| Education, age 25 and over | Bars | Esri 2026 | none |
| Home value distribution | Columns | Esri 2026 | none |
| Household income distribution | Line | Esri 2026 | none |

### Page 2: Community Snapshot (the story over time)

| Metric | Years shown | Source | Compared with |
|---|---|---|---|
| Diversity index | 2010, 2020, 2026, 2031 | Census then Esri | county, state, U.S. (dropdown) |
| Population | 2000 to 2031, including 2021 to 2024 | Census, Esri estimate, Esri forecast | none |
| Median age; average household size | 2010, 2020, 2026, 2031 | Census, Esri | none |
| Owner and renter share | 2000 to 2031 | Census, Esri | none |
| Median home value | ACS 2024, Esri 2026, Esri 2031 | ACS and Esri | county, state, U.S. |
| Generations (6 groups) | 2026 and 2031 | Esri | none |
| Housing units | 2010, 2020, 2026, 2031 | Census, Esri | none (drill-down compares with population and households) |
| Compound annual growth (population, households, housing), 2000 to 2020 | one period | Census | explainer text |

![Community Snapshot](img/draper-2-snapshot.png)
*Page 2. "2020 (Esri)" is attached to a Census value; population years are equally spaced although gaps are 10 years and 1 year.*

### Page 3: Lifestyle Spending

Disposable income by age of householder; wealth index; net worth; household income now and 2031; share of income used for mortgage; pet ownership and pet product indexes; travel, camping, gasoline, video streaming and club-membership spending; apparel, computers, eating out, groceries and health-care spending; vehicle purchase price. Sources: Esri models, the BLS consumer expenditure survey as modelled by Esri, and the MRI-Simmons market survey.

![Lifestyle Spending](img/draper-3-lifestyle.png)
*Page 3. A camping-equipment area total sits among per-household averages.*

---

## Where the data come from

| Source | Metrics | Replicable from open data? |
|---|---|---|
| **Census 2000, 2010, 2020** | Population, households, housing units, tenure, median age, household size, growth rate | **Yes**, fully |
| **ACS 5-year (one variable)** | Median home value | **Yes** |
| **Esri 2026 estimates** (modelled) | Income, education, occupation, home value distribution, unemployment, generations, income by age | **Approximately**, from ACS; different vintage and with margins of error |
| **Esri 2031 forecasts** (proprietary) | Every "2031" value | **No.** Substitute Gardner county projections and WFRC/MAG zone projections. |
| **Data Axle** | Business and employee totals, daytime population | **Partly**: LODES jobs by industry are the closest open source (jobs, not establishments) |
| **BLS spending (modelled by Esri)** | Spending metrics | **No** open place-level equivalent |
| **MRI-Simmons survey** | Pets, vehicle, computer, grocery metrics | **No** |

About 80% of the Community Snapshot page, 60% of Economic Overview and 10% of Lifestyle Spending could be rebuilt from open data. Whether Draper could republish this data is governed by their Esri licence; WFRC should not scrape it.

---

## How the metrics are presented (observed)

**Good practice**
- **Hover definition cards on every headline tile:** variable name, source, vintage, plain definition, link to methodology. The best idea in the study.
- **"Compare to" dropdown on charts**, with groups for counties, state and nation, including both counties Draper straddles, and a plain sentence ("for this area 3.00, which is more than the average for United States").
- **"View table", sort and filter on each chart.**
- **Year and source named on each time point** ("2020 (Census)", "2026 (Esri)", "2031 (Esri)").
- **A story in three parts** and a one-click switch.

![Occupation drill-down](img/draper-4-drill-occupation.png)
*A drill-down: 22 occupations with comparison dots and a dropdown for the benchmark area.*

![View table](img/draper-5-view-table.png)
*"View table" with a "Compare with" column: the best data-access feature, though nothing can be copied or downloaded.*

**Errors a visitor sees**

| Error | Why it matters |
|---|---|
| Drill-down titles still say "2022 Net Worth", "2022 Household Income", "2027 Household Income" | Looks like old data |
| Housing drill-down repeats the 2010 population for 2020 | Contradicts the 2020 figure on page 2 |
| Housing drill-down axis reads "2024 (Esri), 2029 (Esri)" | Stale vintage |
| Camping equipment shown as an area total beside per-household averages | Misread as a household figure |
| Dining-out chart axis says "average per household" over area totals, compared with county totals | Meaningless comparison |
| Mortgage pie counts people but is titled housing units; no year shown | Unit and date wrong or missing |
| Home value bins mislabelled; no bin between $1.5M and $2M; bars sum to about 93% | Cannot read the distribution |
| Housing explainer says top-code $1,000,001; the headline card says $2,000,001 | Contradiction |
| Source footers list sources the page does not use | Provenance not trustworthy |
| "Owner" bars grey, legend swatch teal; hiding a series makes the other fill 100% | Misleading |
| Diversity chart has no legend saying which line is Draper | Unreadable |
| A line chart for income brackets; alternating bar colours with no meaning; neon hover colours | Chart craft |

![Drill-down error](img/draper-6-drill-error.png)
*The housing drill-down: the 2010 and 2020 population bars are identical, and the axis reads 2024 and 2029.*

![Dining error](img/draper-7-dining-error.png)
*The dining-out drill-down: area totals under an "average per household" axis, swamped by county totals.*

**Navigation and access**
- No export anywhere. The pager "< >" and "1 of 1" at the top do nothing.
- At 1280 px the header truncates, the third page button is cut off, and axis text is 5 to 6 px.
- On a phone the panels reflow into one column and map panning is locked behind a toast; changing page takes four taps.
- Accessibility: tiles are announced only as "Explore for more"; 30 inert tiles are focusable; about 60 keyboard stops per page; no title on the frame; Escape does not close drill-downs.

![Phone](img/draper-8-mobile.png)
*On a phone: single column, map-lock notice, selector behind a bottom button.*

---

## Take and avoid

| Take (metrics and presentation) | Avoid |
|---|---|
| About 8 headline numbers with a definition card (variable, source, vintage, definition) | Hand-typed chart titles and years; generate them from data |
| Workforce grouped as white collar, blue collar and services from occupation groups, formula shown | Mixing totals and averages in one set |
| A timeline from Census history to a **marked** projection | Equal spacing of unequal years |
| Generation or age-cohort shares as a friendly age summary | Spending and market-potential metrics (proprietary, weak planning value) |
| A "compare to" choice on each chart, county and state grouped | Modelled data with no margin or note |
| "View table" on each chart (plus a download) | Source footers not generated from the variables used |
| A short explainer next to a derived rate | A line chart for brackets; unlabelled colour meaning |

## What it means for WFRC

1. Draper's value to us is the **way** it presents a handful of numbers, not its data, which is licensed.
2. Its forecasts are proprietary and cannot be replicated; WFRC would use Gardner and WFRC/MAG projections instead.
3. Every visible error was a typed label or a mixed unit. Generating labels, units, years and source lines from one metric definition removes this class of error.

## Not checked

The tooltip drill-down on the diversity chart would not open. No screen reader was run. Load measurements come from one machine.
