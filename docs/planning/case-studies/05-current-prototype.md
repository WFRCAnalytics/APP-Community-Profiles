# Study 5 (baseline): the current Community Profiles prototype

**Why this is here:** to compare the three studies and the WFRC indicators against what the app already offers, so the proposal builds on what exists.
**Link:** https://wfrcanalytics.github.io/APP-Community-Profiles/
**How this study was done:** opened in a real browser (Playwright driving Edge) at 1600, 1280 and 390 px; the 9-step tour stepped through; Salt Lake City selected and all nine tabs captured; compare (against Davis County), the tract switch, colour and bivariate menus, Play and dark mode tried; the PDF report generated (18 pages) and every page viewed. Cross-checked with `docs/CHARTS.md` and `config/config.yml`.
**Focus:** the metrics and sources it carries, and what it lacks for strategic use.

---

## The metrics it carries

| Group | Metrics (about 50 ACS tables plus others) | Source | Geographies | Years |
|---|---|---|---|---|
| **People** | Age and sex, race, ethnicity, nativity, language, disability, veterans, marital status, group quarters, residence one year ago | ACS 5-year | state, county, city, tract, WFRC areas | 2009 to 2024 |
| **Households** | Type, tenure, vehicles, internet, health insurance | ACS 5-year | same | same |
| **Housing** | Units in structure, year built, vacancy, rent, home value, rent and owner cost burden, crowding | ACS 5-year | same | same |
| **Income and poverty** | Income brackets, median income, poverty, public assistance | ACS 5-year | same | same |
| **Education** | Attainment, school enrollment | ACS 5-year | same | same |
| **Jobs and economy** | Employment status; jobs and workers (by industry, earnings, age, education, race); employment, establishments, wages by industry | ACS; LEHD LODES; BLS QCEW | LODES to block; QCEW county only | LODES to 2023; QCEW 2014 to 2025 |
| **Commute** | Mode, travel time, flows between places | ACS; LODES origin-destination | same | same |
| **Annual population** | Population estimates | Census estimates | state, county, city | 2010 to 2024 |

Every value carries a method label (published, aggregate, estimate) and, for ACS values, a margin of error.

![Overview with compare](img/proto-1-overview-compare.png)
*Overview for a city compared with a county: KPI tiles with sparklines, a map of any variable, trends with margin-of-error bands.*

## What is not there

No Wasatch Choice framing; none of the five progress indicators; no forecasts; no transit ridership, parks, centers or housing inventory; no land use; no business dynamics, GDP or federal awards; no short strategic summary in the brief; no regional or peer benchmark by default; no resource links; no "why it matters".

## Observed strengths

- **Fast, honest and verifiable:** margins of error, method badges, source lines, shareable URLs, a table and CSV for every chart.
- **Compare** works everywhere: every KPI, chart, map and the PDF.
- **Year slider with Play** animates 2009 to 2024.
- **Maps:** any variable, tracts, a second variable (bivariate).
- **The PDF report** is polished (18 pages: cover, charts, tract maps, commute flows, indicator table), and the commute-flows page is the most decision-relevant page in it.
- **A good tour** (9 steps).

![PDF commute flows](img/proto-2-pdf-flows.png)
*A page of the PDF: commute flow map, balance chart and mix table.*

## Observed weaknesses

| Problem | Evidence |
|---|---|
| **A data dump without hierarchy** | Nine tabs and about 50 charts of equal weight; nothing says what is notable |
| **No default benchmark** | A city is shown alone until the user sets compare; compare gives no difference or ratio and allows any pairing without warning |
| **Name clash** | The "Indicators" tab is a 60-row ACS table, easily confused with WFRC's Progress Indicators |
| **Analyst controls on every card** | Donut, Bars, 100%, line and Table toggles on each chart |
| **Mobile** | Header buttons overlap the area name; the map is about 150 px tall and mostly covered by its own controls |
| **Dark mode** | The map ramp reverses (dark means low) and basemap labels smear |
| **Small items** | City map legend minimum is an implausible outlier; hover tooltips on the rail linger over card titles; one PDF count differs from the on-screen figure for resident workers |

![Indicators table](img/proto-3-indicators-table.png)
*The "Indicators" tab: a 60-row ACS table with CSV download. No strategic indicators.*

![Dark mode](img/proto-4-dark-mode.png)
*Dark mode: the map ramp runs the other way and labels are illegible.*

![Mobile map](img/proto-5-mobile-map.png)
*Mobile: the map is nearly covered by its controls.*

## Honest judgement for a city councilmember

It **informs** on facts about their city (trusted, sourced, with trends) and its PDF is presentation-ready. It **does not guide**: nothing says what has changed most, how the city sits against its region, what is coming, or what the Wasatch Choice strategies mean for it. That gap is what the proposal addresses.

## Not checked

Cost-burden compare view; screen reader use.
