# Pages, charts and sources

What the app shows, as built. Each tab has key figures and a few panels; most tabs have sub-tabs (`web/src/lib/pages.ts`). Panels
follow the year control and the compared area, have a table view and name their source. A switch in a panel header holds the
alternatives listed after "or" below. The pages themselves are `web/src/tabs/` and `web/src/topics/`.

Source key: **ACS** American Community Survey 5-year; **LODES** LEHD LODES8; **QCEW** BLS; **BEA** total county employment
(2001 to 2022); **GPI** Kem C. Gardner Policy Institute; **WFRC** travel model, progress measures and Housing Unit Inventory.

## Overview

Key figures: residents, households, housing units, jobs, median age, median household income.

| Panel | Source |
|---|---|
| Wasatch Choice progress: every progress measure by theme, over time or among peers | WFRC (ACS stand-in for residents and households) |
| Residents, or households, or jobs, to 2050 (2065 with a GPI projection) | GPI or Census estimates, ACS, BEA or LODES history; GPI or WFRC projection |
| Median household income over time | ACS `B19013` |

## People

| Sub-tab | Panels | Source |
|---|---|---|
| Age | Age and sex pyramid; residents projected, or median age; age groups, or sex, or marital status | ACS, GPI, WFRC |
| Households | Households projected, or household size, or one-person households; household types, or in more detail (from 2019); own or rent | ACS, GPI, WFRC |
| Diversity | Race and Hispanic origin, or race, or Hispanic origin; birthplace, or residence a year ago; foreign-born residents over time | ACS |
| Language and health | Languages; language at home, or English proficiency; disability, health insurance, or veterans, by age | ACS |

## Housing

| Sub-tab | Panels | Source |
|---|---|---|
| Supply | Units by type of building, or year built; occupancy, why vacant, or people per room; housing units over time | WFRC inventory where it covers the area, else ACS |
| Cost | Gross rent, or home value, by band; median rent or home value over time; median household income over time | ACS |
| Affordability | Renters paying 30% or more, 50% or more, or owners 30% or more, over time; cost burden by tenure, or by income; renters or owners by share of income paid | ACS |

## Economy

| Sub-tab | Panels | Source |
|---|---|---|
| Jobs | Jobs over time, projected jobs, or worker population; jobs by age, earnings and other breakdowns; employment status, or unemployment rate | LODES, BEA, GPI, WFRC, ACS |
| Industries | All jobs (BEA), covered jobs (QCEW) or employed residents, by industry; establishments; average pay. Cities and other areas without QCEW: jobs by industry (LODES) and industry of residents | BEA, QCEW, LODES, ACS |
| Workforce | Educational attainment; school enrollment; bachelor's, graduate, no diploma, or in college, over time | ACS |
| Income | Household income by band; median over time; households under $25,000, at $100,000 or more, or on SNAP or assistance | ACS |
| Poverty | Poverty by age; poverty status; poverty rate over time | ACS |
| Business (county, state, WFRC region, Morgan RPO) | Covered jobs, establishments or average pay; for counties and the state also labor force participation, part-time work and the Gini index | QCEW, ACS |

## Getting around

| Sub-tab | Panels | Source |
|---|---|---|
| How people travel | How workers get to work; travel time, or time leaving home; commute time, work at home, transit, walk or bike, or 45+ minutes, over time | ACS |
| Where they go | Commute flow map; commute balance by area; commute mix by group | LODES origin-destination |
| Cars and internet | Vehicles available by tenure; internet access, or subscription type; no vehicle, fewer vehicles than workers, or no internet, over time | ACS |

## Indicators and Map

- **Indicators:** every indicator in `web/src/lib/indicators.ts`, plus jobs, with margins of error, method, year and the compared
  area, and a CSV download.
- **Map:** one variable, or two together (3 by 3), for counties, cities, tracts or WFRC areas, including change to 2050 or 2065.
  Downloads as PNG, SVG or CSV.

## Not built

A chart builder over any variable (Explore), and Decennial Census values for 2010 and 2020.
