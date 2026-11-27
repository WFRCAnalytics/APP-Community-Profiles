# Study 2: Mountainland AOG Community Profiles

**What it is:** a public web app with a profile for every city and county in Mountainland's area (Utah, Summit, Wasatch counties).
**Link:** https://experience.arcgis.com/experience/58a92cbce4b844e38b77bd36618d275f/ (ArcGIS Experience Builder)
**How this study was done:** the app was opened in a real browser (Playwright driving Edge) on 2026-11-14 and used like a visitor. 15 community pages and about 60 tabs were visited (Provo, Lehi, Alpine, Fairfield, Spring Lake, Park City, Heber City, Interlaken and all three counties), at 1600, 1280 and 390 px wide, with about 150 screenshots. Charts were hovered and clicked, maps zoomed, all six outbound links opened, printing and keyboard use tested.
**Focus of this study:** the **metrics** the profile offers and the **sources** behind them. Displayed values are mentioned only where they reveal a source problem.

---

## At a glance

| | |
|---|---|
| **Audience** | City officials and residents in Mountainland's area |
| **Geography** | 3 counties and 39 cities; no unincorporated areas or neighbourhoods |
| **Structure** | Menu of 42 communities; each profile has five tabs (four on Summit and Wasatch) |
| **Metric count** | About 45 distinct metrics or charts per full profile |
| **Sources** | 8 publishers: ACS, MAG (forecast, parcels, housing model, trails), UDOT, UTA, UGRC, Gardner, WFRC, general plans |
| **Looks ahead?** | Yes, and this is its main strength |
| **Compare, export, print, share?** | No |

**Bottom line:** Mountainland's metric choice is the most planning-oriented of the three studies: it pairs current conditions with forecasts, land use and transport facts. Its weakness is how those metrics are served: typed numbers, unvalidated feeds, no dates, and no way to carry the numbers out.

![Landing page](img/mag-1-landing.png)
*The landing page: three terrain squares with typed city names. Every link works and the labels line up at all three screen sizes.*

---

## The metrics

Each profile is arranged as five tabs, each split into a "Current" and a "Future" band where data allow.

### Demographics

| Metric | How it is shown | Source (as labelled) | Compared with |
|---|---|---|---|
| Population, current year | One number, typed by hand | Gardner Policy Institute sub-county estimates | none |
| Population, ACS year | One number | ACS 5-year | none |
| Average household size | One number | ACS 5-year | none |
| Age by sex | Population pyramid, a **static picture** | ACS 5-year (the picture is pre-rendered) | none |
| Race and ethnicity (7 groups) | Stacked bars | ACS 5-year | county, state |
| Population at last census | One number | UGRC boundaries layer (census count) | none |
| Population forecast to 2050 | Number, absolute and percent growth from last census | MAG 2023 socioeconomic forecast | none |
| Forecast and census series, 2000 to 2050 by decade | Line | MAG forecast table | none |
| Population by traffic zone, 2023 and 2050 | Two synced maps with zone numbers | MAG RTP 2023 TAZ data | none |

![Demographics](img/mag-2-demographics.png)
*Provo's first screen. The tooltip shows an internal field name ("Sum of hispanic: 0").*

![Future conditions](img/mag-3-future-maps.png)
*"Future Conditions": the growth numbers, the line, and the two synced zone maps. Each zone prints its number; there is no legend or unit.*

### Transportation

| Metric | How it is shown | Source | Notes |
|---|---|---|---|
| Commute mode (7 categories) | Columns | ACS 5-year | shown as decimals, not percent |
| Vehicles per household | Bars | ACS 5-year | |
| Mean commute time | One number | ACS 5-year | |
| Busiest roads | Ranked list of road segments by traffic | UDOT annual average daily traffic (via a MAG-derived layer) | repeats the same road |
| Transit ridership, bus and rail | Two numbers plus a stop map | **UTA's own live service** | Utah County pages only |
| Miles of paved trails | One number | MAG active transportation inventory | computed from line length |
| Miles of bike lanes | One number | same | computed from line length |

![Transportation](img/mag-4-transport.png)
*Commute mode on a 0 to 1 axis, the vehicles chart, and the traffic list.*

![Roads and transit](img/mag-5-roads-transit.png)
*Selecting a road highlights it on the map. The transit block reads "Rail: 0" for Provo.*

### Land use

| Metric | How it is shown | Source |
|---|---|---|
| Current land use by acres (9 classes) | Pie and parcel map | MAG parcel data derived from county parcels |
| Land developed since 2020 | Map and pie | same |
| Percent developed; acres not developed | Number | same |
| Planned (general plan) land use, 7 generalised classes | Map and pie | Compiled city general plans (MAG, WFRC) with plan year and source per feature |

Present only for Utah County pages. Summit and Wasatch pages show "will be analyzed in a future effort".

![Land use](img/mag-6-landuse.png)
*Land use: a parcel popup (the only popup in the app), a pie re-based after a legend click, "% Developed".*

### Housing (Utah County pages only)

| Metric | How it is shown | Source |
|---|---|---|
| Housing units, single-family, multi-family, total | Numbers and donuts for city and county | MAG parcel analysis |
| Housing units 1990 to 2050 (history, then projection) | Area chart | MAG REMM land-use model, base year 2019 |
| Units expected between today and 2050 | One number | same |

### Economics

| Metric | How it is shown | Source | Compared with |
|---|---|---|---|
| Median household income | Number | ACS 5-year | county, state (state typed in) |
| Poverty rate | Number | ACS 5-year | county, state (state typed in) |
| Household income in 5 bands | Stacked bars | ACS 5-year | county, state |
| Educational attainment (5 levels) | Bars | ACS 5-year | none |
| Employment by industry (13 groups) | Bars | ACS 5-year | none |
| Employment by occupation (5 groups) | Bars | ACS 5-year | none |
| Number employed | One number | ACS 5-year | none |
| Jobs by traffic zone, 2023 and 2050 | Two synced maps | MAG RTP 2023 | none |

### In the data but not shown

The underlying table also holds housing cost burden, school enrollment, unemployment rate, population density and single-year age by sex. These are not used.

---

## Where the data come from

| Source | What it supplies | How it reaches the page | Reliability issue seen |
|---|---|---|---|
| **ACS 5-year** (MAG-prepared table of 127 fields for 42 places) | Most demographic and economic metrics | Static MAG-hosted layer | Labelled "2023" on some blocks and "2024" on others for the same layer; no margin of error; state-level values typed in by hand |
| **Gardner Policy Institute** sub-county estimates | Current population | **Typed by hand into every page** | Differs from ACS population shown beside it |
| **MAG 2023 socioeconomic forecast** (zone level) | Forecast, 2023 and 2050 maps | MAG-hosted layers | Labelled 2023 while the housing model is 2019 |
| **MAG parcels and REMM model** | Land use, housing units, housing projection | MAG-hosted summaries | Utah County only |
| **UDOT traffic counts** | Busiest roads | Derived layer | Segments repeat |
| **UTA ridership** | Bus and rail ridership | **Live from UTA's own service** | UTA says ridership has been unavailable since May 2026; the profile shows 0 |
| **MAG active transportation inventory** | Trail and bike-lane miles | Hosted layers | Computed length disagrees with the layer's own mileage field |
| **UGRC** | Boundaries, census population | Statewide services | Name mismatch (e.g. Heber vs Heber City) forced a hand-typed value |
| **City general plans** | Planned land use | Compiled by MAG | Carries plan year and source per feature (good) |

**Pattern:** the strongest sources are the planning ones (forecast, parcels, general plans, transit, traffic). The weakest practices are hand-typed numbers and live feeds shown without checking.

---

## How well the metrics are served

| Test | Result |
|---|---|
| Is every number tied to a date? | No. No "as of" anywhere; labels mix 2023 and 2024 |
| Is uncertainty shown? | No. Towns of about 150 residents show ACS values with no warning (0% poverty, 23% poverty) |
| Are missing data labelled? | Sometimes ("released in Spring 2027"), but a broken feed shows as 0 |
| Do charts use correct units? | No. Shares appear as decimals; tooltips show field names; maps have no legend |
| Can a user compare places or bring numbers out? | No compare, search or export. Printing gives one cut-off page. |
| Is coverage consistent? | No. Four of the five tabs are missing for part of the area |
| Is it fast and accessible? | 7 to 12 seconds per profile; no alt text; 20 or more keyboard stops per tab |

![Link hijack](img/mag-8-link-hijack.png)
*The UDOT link opens inside the profile and replaces it.*

![Phone layout](img/mag-7-mobile.png)
*On a phone the layout reflows to one column, but pie labels run off the edge.*

## Time to key facts

Answering "how big, how fast-growing, how rich, how dense" takes four tab loads, about 30 to 40 seconds. There is no headline strip.

---

## Take and avoid

| Take (metrics) | Avoid (practice) |
|---|---|
| Forecast growth to the target year as plain numbers | One copy of the app per place |
| Synced "today and future" zone maps, with a legend and unit | Any hand-typed number |
| Percent developed and acres left; land developed since a base year | Showing a missing feed as 0 |
| Busiest roads, deduplicated by route | ACS values for small places with no warning |
| Planned land use with plan year and source per feature | Percentages as decimals; raw field names; maps without legends |
| Housing history plus projection, with the break marked | Links that replace the page |
| Source line and "learn more" link on every block | No export or print; no dates |

## What it means for WFRC

1. Its metric mix confirms the framework: **forecasts, land use, housing pipeline and transit** are what turn a demographic profile into a planning profile.
2. The data are the same family WFRC and MAG share (forecast, parcels, transit, traffic), so the six WFRC counties can get equivalents.
3. The sharpest lesson is about trust, not content: generate every number, state its date, and say "not available" rather than 0.

## Not checked

Chart tooltips on a few charts, screen reader use, and 27 of 42 pages in full (15 were opened in full or at first screen).
