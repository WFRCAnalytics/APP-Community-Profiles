# Study 1: WFEED metrics workbook and the EDA reporting process

**What it is:** the Excel workbook one WFRC economic development staff member uses each year to compile data for the **EDA (U.S. Economic Development Administration) report**.
**Files:** `WFEDD Metrics Dashboard.xlsx` (the file and sheets say "WFEDD"; the note says "WFEED"), `WFEED Metrics Info.md`
**How this study was done:** every sheet, chart, pivot table, query and note in the workbook was opened and read, and all 105 rows of the Directions sheet were reviewed. The workbook is not a web app, so there are no screenshots; the process is drawn below instead. Where it is not clear what the EDA report itself requires, that is listed as an open question.

---

## At a glance

| | |
|---|---|
| **Purpose** | Annual EDA report: regional economic indicators and a regional profile |
| **Owner** | One staff member, who wrote the note asking that these metrics be added to Community Profiles |
| **Size** | 34 sheets: 1 directions, 2 data-entry specials, about 30 metric sheets. 34 charts, 60 pivot tables, 29 formatted tables. |
| **Geography** | 5 counties: Davis, Morgan, Salt Lake, Tooele, Weber. A few metrics use the Ogden-Clearfield and Salt Lake metro areas or one regional figure. **Nothing below county. Box Elder is absent.** |
| **Years** | Latest filled values are **2022 or 2023** (the app has ACS through 2024). Each metric holds 2 to 7 years. Business data starts in 2016. Rows for 2024 to 2027 are pre-built and empty. |
| **Update method** | Manual: roughly **100 written steps across 14 source websites** |
| **Origin** | A defined name `Google_Sheet_Link…` shows it was exported from Google Sheets and still carries a web query for BLS data |

**Bottom line:** the workbook is a hand-run reporting pack: data pasted into long tables, pivot tables, and one ready-made chart per metric. Its metrics are county-level and EDA-shaped. About half could come straight from data the app already has. A tool that replaced it would save real staff time, which is one of the framework's own success measures.

---

## The process, as the workbook shows it

```
 14 source websites            Directions sheet               Metric sheet                    Pivot table                 Chart
 ------------------   -->   ---------------------   -->   -----------------------   -->   ------------------   -->   ------------------
 data.census.gov (ACS)       "go to table S2301,            long table: Date,              refresh by hand             one bar or line
 BDS explorer                change the year, copy          Region, County, Label,         (3 pivots per metric)       chart per metric,
 BLS, BEA, FCC, CNT,         value X into the               Value, Source, Table ID        feeds the chart             titled "... by County"
 Gardner, StatsAmerica,      highlighted column"            (typed in; free-text labels)
 USAspending, WFRC maps...                                                                                              |
                                                                                                                        v
                                                                                                          pasted into the EDA report (inference:
                                                                                                          the report layout is not in the workbook)
```

**What the Directions sheet asks for, step by step:**

| Pattern | How many metrics | Example |
|---|---|---|
| **Open data.census.gov, change the year, copy cells** | 11 | S2301 labor force, S0801 commute, S1501 education, S2303 part-time, S2503 housing cost, S2401 occupations, B19083 Gini, B25077 home value |
| **Open an explorer, hover or click county by county** | 6 | BDS explorer (net jobs, establishments); Gardner tourism dashboard ("hover over each county"); StatsAmerica map; FCC area summary; trade.gov export map; BEA interactive tables |
| **Download a file and take the last row** | 2 | Census population estimates workbook; USAspending award download ("can take several hours") |
| **Ask someone** | 3 | Office and industrial square feet ("ask Better City or a commercial broker"); center development status (WFRC staff knowledge); access to opportunities (aggregate TAZs by county from a map) |
| **"Check back regularly"** | 2 | Vehicle miles traveled and housing plus transportation cost (no source is given beyond a website) |
| **Read a report** | 1 | Hachman Index, from the Governor's annual economic report |
| **Do arithmetic by hand** | 5 | Home value over income, STEM share, "unattainable" housing (sum 30%+ rows, divide by 100), tourism per capita, exports over GDP (add three zeros because BEA is in thousands) |
| **Run a Power Query** | 1 | Business survival (BLS text file, a built-in query with cleaning steps) |
| **Do not update** | 1 | Baseline water stress ("old data") |

The first line of the Directions carries a rule worth keeping: use ACS **5-year** estimates, because Morgan County is too small for 1-year.

---

## What each sheet holds

| Group | Metrics | Source | Years filled | In the app today |
|---|---|---|---|---|
| **Labor force** | Size (age 20 to 64); participation overall and for mothers of children under 18, people below poverty, people with disabilities; part-time share by hours | ACS S2301, S2303 | 2020 to 2023 / 2019 to 2022 | Overall: ready. Subgroups and part-time need new ACS tables. |
| **Education and skills** | High school and bachelor's by race and ethnicity; associate-degree share; STEM occupation share | ACS S1501, S2401 | 2019 to 2023 | Totals ready. By race and STEM: new tables. |
| **Commute** | Mean travel time; share using transit | ACS S0801 | 2020 to 2023 / 2021 to 2022 | Ready or derivable |
| **Housing cost** | Home value to income ratio; share of homes with costs of 30% of income or more | ACS B25077, S2503 | 2020 to 2022 / 2021 to 2022 | Derivable; the "unattainable" definition is a custom sum |
| **Inequality** | Gini index | ACS B19083 | 2019 to 2022 | New table, easy |
| **Population** | Total and year-over-year growth | Census estimates | 2019 to 2023 | Ready |
| **Business dynamics** | Net job creation; establishment counts; survival of new businesses | Census BDS; BLS | 2016 to 2022; survival 1994 to 2022 (Utah) | New. BDS is county-level; survival is state-only. |
| **Output and jobs** | Jobs; GDP and arts, entertainment and recreation share; exports over GDP | BEA; trade.gov | 2019 to 2022 | New. BEA jobs series (CAEMP25) is **cancelled**. Exports are metro-only. |
| **Tourism, diversity** | Visitor spending per capita; Hachman Index; Business Dynamics Index | Gardner; StatsAmerica | 2019 to 2022 / 2021 / 2021 to 2023 | Hand-copied from dashboards and PDFs |
| **Place** | Jobs and households reachable by auto and transit; vehicle miles per household; housing plus transportation cost; broadband; center projects | WFRC; CNT H+T; FCC; WFRC staff | 2019 to 2023 | WFRC now publishes its own current versions of the first three (study 4) |
| **Real estate** | Office and industrial square feet per capita | CoStar (cited); Better City (directions) | 2019 to 2024 | **Proprietary**, no open source seen |
| **Federal funding** | EDA grants by county, last five fiscal years | USAspending | n/a | See below |
| **Dropped** | Baseline water stress | WRI | 2014 | "Do not update" |

**Charts in the workbook.** Almost every metric has one: a bar chart "X by County", plus a line chart for labor force, net jobs and attainment, a stacked bar for attainment by race, a survival-by-cohort bar, and a center-development status bar. Three have **goal charts** (labor force participation, net job creation, mean commute time) that plot the latest value against a goal line (participation goal 78%, net job creation goal 20,000). Nothing says where the goals come from.

---

## What works

- **A real, repeated need.** Someone does this every year and the work is measurable.
- **The question set is sensible:** is the workforce growing and prepared, are businesses forming and surviving, is housing within reach, is travel reasonable, where is federal money going?
- **Sources are written next to the numbers,** with table IDs, so most values can be traced.
- **One chart per metric, same style,** gives a consistent report look. The pivot-and-chart pattern is the real deliverable; the app could replace it.
- **Honest maintainer notes** in the cells ("unable to find updated data", "changed to 2017 chained dollars for YoY comparison") record why choices were made.

## What does not work

- **Everything is manual.** About 100 steps across 14 sites, with the pivots refreshed by hand. The saved links point at old vintages (2020, 2021, 2022).
- **The data lag.** Latest values are 2022 or 2023 while ACS 2024 is out.
- **County-only,** so nothing helps a city, and most business and GDP data cannot be produced for one.
- **Sources are gone, frozen or proprietary:** BEA CAEMP25 (cancelled), CNT H+T (registration, vintage unclear), water stress (2014), CoStar square feet.
- **Mixed geography and year labels:** the Hachman chart is titled "(2023)" while its data are 2021; the Business Dynamics Index is labelled by "release" not year.
- **Free-text labels** let the same metric appear under different names.
- **Unexplained goals.**
- **The Grant Funding sheet holds only a link** to a USAspending download. The award rows themselves are not in the workbook, so the report evidently needs a fresh multi-hour download each year.
- **Center Development has 15 rows with codename-style projects** (Charriot, Apollo, Tuscany) "as of 2021", with stray annotations ("Go home", "WFRC?"). They look like placeholders.

---

## What to take for the new app

| Take | Adapt | Leave |
|---|---|---|
| ACS labor, education, commute and housing-cost metrics | BDS and county GDP as a county-only "regional economy" section | Water stress |
| One place that shows the full EDA metric set, same names and order | EDA awards through the USAspending API, as a list of awards with a county map | Square feet per capita (proprietary) |
| Source and table ID beside every value | WFRC's own current H+T, vehicle miles and access to opportunities instead of CNT | Hachman and Business Dynamics Index unless an owner commits to annual updates |
| One consistent chart per metric, exportable | Goals only where an adopted plan sets one and is cited | BLS survivability (state only) |
| The rule "ACS 5-year, always" | "Net job creation" as BDS, with QCEW as a cross-check | BEA jobs series (use QCEW or LODES) |

## Open questions for the workbook's owner

1. Which metrics does the EDA actually require each year, and which did you add yourself?
2. What does the EDA report look like (charts only, a table, narrative)? Can we see last year's?
3. How many hours does the update take now?
4. Are the Center Development rows real projects?
5. Who set the 0.78 and 20,000 goals?
6. Does the EDA region now include Box Elder?
