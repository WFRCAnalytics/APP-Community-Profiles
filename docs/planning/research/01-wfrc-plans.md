# Research 1: What WFRC itself measures (plans, reports, programs, 2021 to 2026)

**Purpose:** list the metrics, definitions and vocabulary WFRC already uses, so Community Profiles can line up with them instead of reading as a Census data dump.
**Method:** primary WFRC documents and live WFRC services, read November 2026. PDFs were downloaded and text-extracted, and ArcGIS item metadata was read from the WFRC open data hub API. Anything not confirmed in a primary source is marked **[unverified]**.
**Note on URLs:** `wfrc.org` now 301-redirects to `wfrc.utah.gov`. Both are cited as found.

## Sources reviewed

1. *2023-2050 RTP, Appendix J: System Performance Report* (May 2023). https://wfrc.utah.gov/VisionPlans/RegionalTransportationPlan/2023_2050Plan/2023RTP_AppendixJ_SystemPerformanceReport.pdf
2. *In-Progress 2027-2055 Regional Transportation Plan* (web page). https://old.wfrc.org/vision-plans/regional-transportation-plan/2027rtp/
3. *Performance Measures* page. https://wfrc.utah.gov/resources/performance-measures/ (also https://wfrc.utah.gov/maps-data/regional-performance-measures/)
4. *Wasatch Choice Goals & Strategies*. https://wasatchchoice.org/goals/ ; *Centers*: https://wasatchchoice.org/centers/ ; *Progress Indicators*: https://wasatchchoice.org/resources/progress-indicators/
5. *WFRC FY25 Activities and Accomplishments Report* (Aug 2025). https://wfrc.utah.gov/Committees/Council/2025/04_Aug28/Item2a_AAR_Memo_Report-combined.pdf
6. *FY2026 WFRC UPWP Completion Report* (Aug 2026). https://wfrc.utah.gov/About/ActivitiesAndAccomplishments/FY2026_CompletionReport.pdf
7. *FY2027 UPWP, draft* (Jan/Mar 2026). https://wfrc.utah.gov/About/UnifiedPlanningWorkProgram/FY27UPWP_draft%2003302026.pdf
8. *WFEDD 2023-2028 CEDS*. https://wfrc.utah.gov/VisionPlans/CEDS/CEDS%202023-2028%20Final.pdf ; *Economic Development* page: https://wfrc.utah.gov/?p=22527
9. *Access to Opportunities* page. https://wfrc.utah.gov/access-to-opportunities/
10. *TLC program* page. https://wfrc.utah.gov/programs/transportation-land-use-connection/
11. *Station Area Planning (HB 462)* page. https://wfrc.utah.gov/funding/station-area-planning/
12. *WFRC Open Data* hub, 50 items, with ArcGIS item metadata. https://data.wfrc.utah.gov/
13. *Wasatch Choice Implementation Stories: Midvale City* (2023, one of a per-city series). https://wfrc.org/wasatchchoice/MidvaleCity_2023.pdf
14. *Utah's Unified Transportation Plan* site. https://unifiedplan.org/ ; *UDOT LRP performance-based approach*: https://sites.google.com/utah.gov/lrp-2023/home/performance-based-approach
15. In-repo study of the live Progress Indicators dashboard: `docs/planning/case-studies/04-wfrc-progress-indicators.md` (dashboard: https://experience.arcgis.com/experience/00a0b55a87814e98be2ff6106743a4c3/)

---

## 1. Regional Transportation Plan

### 1a. 2023-2050 RTP, Appendix J: System Performance Report (2023)

URL: source 1. Regional measures are modelled with the Travel Demand Model (TDM) and the Real Estate Market Model (REMM). Each measure is reported as **Today / 2050 without RTP / 2050 with RTP**, for the **Region** and for **Equity Focus Areas (EFAs)**. All are regional aggregates; none are published by city in the report.

| Group (as named) | Measure (exact name) | Region today | 2050 with RTP | EFA today |
|---|---|---|---|---|
| Access to Opportunities | Number of job and households accessible within a typical commute - Auto | 224,000 | 293,000 | 303,000 |
| | ... - Transit | 14,000 | 24,000 | 28,000 |
| | Auto:Transit Access to Opportunities Ratio | 16.1 | 12.5 | 10.7 |
| Freight Mobility | Hours of total truck delay per day | 94,000 | 124,000 | – |
| | Average truck speed on freight corridors in the PM peak hour | 41 mph | 39 mph | – |
| Auto Travel Time | Total time per day the average person spends in a vehicle | 55 min | 62 min | 46 min |
| Transportation Choices | Percent of people nearby frequent bus or rail | 16% | 33% | 30% |
| | Percent of people nearby frequent dedicated bike facility | 58% | 83% | 58% |
| | Walk and bike mode split | 8.1% | 8.6% | 8.0% |
| | Transit mode split | 1.5% | 3.0% | 3.0% |
| Air Quality | VMT per day per household | 65.2 | 59.8 | 49.8 |

- **Federal measures** (safety, pavement and bridge condition, PHED, non-SOV travel, reliability, TTTR, transit asset and safety) are reported with UDOT and UTA targets. Some WFRC-region values are given, e.g. 2021 good-condition pavement: 55.2% interstate NHS and 46.3% non-interstate NHS (source 1, p. 16).
- **Equity definition used in the RTP:** "WFRC defines EFA communities as Census tracts with greater than 25 percent low-income and/or greater than 40 percent minority populations" (source 1, p. 40). This differs from the open-data layer definition in section 4.
- **Questions asked of communities:** How many jobs and households can residents reach? How close are people to frequent transit and to bike facilities? How much do households drive?
- **Implication for Community Profiles:** the profile can show the same measures at place level (ATO auto and transit, % near frequent transit, VMT per household) with the RTP's "today vs 2050" framing and a regional reference value.

### 1b. 2027-2055 RTP (in progress)

URLs: sources 2, 6 and 7. The FY25 goals call it the "2027-2050 RTP" (source 5); later documents use **2027-2055**.

- **Schedule:** aspirational brainstorming (2024), preferred scenario (2025), project prioritization (2026), **adoption expected May 2027**. Phases are 2027-2036, 2037-2046 and 2047-2055 (source 6, p. 18).
- **Process goals** include "Coordinate transportation with city and town centers, housing options, parks and public spaces, and economic opportunities" and "Forecast and measure impacts on quality of life to inform decision-making" (source 6).
- **New in this cycle:** an "exploratory" project category with preliminary screening criteria; a custom GIS **ATO Impact Tool** for project ideas; and **usRAP star ratings** adopted as a safety performance measure for project evaluation. The UPWP adds that WFRC "was selected for an FHWA Transportation Accessibility Pilot Program" (sources 2, 5 and 7).
- **Forecast:** a TAZ-level household and job forecast is being reviewed with cities (300+ comments received), will be "finalized in early fall 2026", and will be adopted with the RTP in May 2027 (source 6, pp. 18, 32).
- **Performance measures** for the 2027 RTP are not yet published [unverified beyond the framework description].
- **Implication:** time the forecast refresh for May 2027. Label the current projections "RTP 2023" and plan the swap.

---

## 2. Wasatch Choice Vision

### 2a. Goals, strategies, centers

URL: source 4.

- **Ten goals** (exact names): Livable & Healthy Communities; Access to Economic & Educational Opportunities; Manageable & Reliable Traffic Conditions; Quality Transportation Choices; Safe, User Friendly Streets; Clean Air; Housing Choices & Affordable Living Expenses; Fiscally-Responsible Communities & Infrastructure; Sustainable Environment; Ample Parks & Public Spaces. Adopted October 2016 (source 2).
- **Four key strategies:** Transportation choices; Housing options; Parks and public spaces; City and town centers (source 4). The FY27 UPWP once says "five key strategies" (source 7, p. 30) [unverified: likely an editing slip].
- **Center and land-use types** (open-data layer *WCV Centers and Regional Land Uses (LIVE)*): "four levels of centers (metropolitan, urban, city, neighborhood), employment districts, education districts, industrial districts, and special districts (airports, mining, military, etc.)" (source 12, item dc75d393658247eeb249fd5a915e1e76). The centers page also shows **Small Town Center** and **Mixed-use Corridor** (source 4/centers). It lists no density or household/job thresholds ("Comparative Metrics: coming soon").
- **Center counts:** "a 58% increase in total centers, up from 199 total centers in 2023 to 315 in 2025" (source 6, p. 18). The FY25 report's headline instead says "172 increase in planned city and town centers (2023 to 2025, WFRC & MAG)" and "78% increase" (source 5, pp. 1, 7). The CEDS update cites "a 57% increase in new centers" (source 5, p. 35). These figures are inconsistent and should be confirmed with WFRC before quoting.
- **Implication:** the profile should list each place's **centers by type** (from the LIVE layer) and use the four strategies as section headings.

### 2b. Progress indicators ("Big 5")

URLs: sources 4, 5, 6, 7 and 15.

- **The five, as named in the FY25 report** (source 5, p. 34): 1. Access to Opportunities; 2. Transportation Choices; 3. Affordability: Home + Transportation; 4. Park Availability; 5. Strength of Our Centers. They are measured "across the Region and at city and county levels".
- **The same five as described in the completion reports:** "workplace accessibility (access to opportunities), transportation choices, household expenses (housing plus transportation costs), park availability, and strength of centers" (source 6, p. 17).
- **Underlying datasets** (source 6, p. 32): "auto and transit workplace accessibility, housing and transportation costs, centers population, park and trail access, and access to frequent and basic transit service". This is "the first major effort to build and sustain consistent temporal datasets of existing conditions for the region."
- **Published definitions** (from the dashboard, source 15):

| Indicator | Definition | Source | Years | Geography |
|---|---|---|---|---|
| Access to opportunities | jobs reachable in a typical commute, distance-decayed | TDM | 2019, 2023 | 117 places, counties |
| Transportation choices | % of residents within a 10-minute walk (half mile) of frequent transit (15-minute peak service) | UTA, UGRC | 2019-2025 | same |
| Parks | % within a 10-minute walk of a park, trail or public space | UGRC | 2021-2025 | same |
| Strength of centers | % of homes and jobs inside centers | HUI, DWS, REMM | 2019-2025 | same |
| H+T cost | % of income | Gardner, TDM, ACS | 2019-2024 | not available for small markets |

- **Status:** WFRC said the dashboard would launch September 2025 (source 5). In FY26 it "was expanded to include mapping capabilities, refine data, and obtain broader buy-in" (source 6). It is still labelled DRAFT (source 15). In FY27 WFRC will "expand this framework to include additional supportive indicators and tools for communities to improve metrics" (source 7, p. 23) and "update the State of the Centers, first published in FY 2020" (source 7, p. 30).
- **Implication:** this is the strategic core the profile should mirror. Show the five at city, county and place level, with the regional value as reference. Reuse the services, but correct the data problems documented in source 15 (missing values stored as zero, duplicate place names, three different definitions of "change").

---

## 3. Community and economic development

### 3a. WFEDD 2023-2028 CEDS

URL: source 8. Covers Davis, Morgan, Salt Lake, Tooele and Weber counties. The **four anchors** are: Promoting City and Town Centers; Facilitating Economic Development Capacity; Supporting Human Capital Development; Leveraging a Diverse Business Environment.

| Anchor | Key metric (exact) | Target |
|---|---|---|
| City & Town Centers | Develop new City and Town Centers | "3 new centers scheduled for development within the region by 2028" |
| | Maintain or reduce the average commute time per resident | "Keep current average commute times (as of 2021 census estimates)" |
| | Host best practice workshops / Provide Technical Assistance | 1 per year / report annually |
| ED Capacity | Number of grants awarded within the Region | "10 EDA grant awards ... by 2028" |
| | Amount of funding/total dollars awarded | "$5 Million in EDA grant funding ... by the end of 2028" |
| Human Capital | Prime-age labor force participation rate | increase; also for low-participation groups (mothers with children under 18, persons below poverty, persons with a disability) |
| | Reduce Completion and Attainment Gaps | educational attainment for minority populations |
| Business Environment | Unemployed persons per job opening | "1 unemployed person per job opening" |
| | Business survivability after 5 years | "+10 percent by 2028" |
| | Net establishment and job growth | "2 percent growth in each category per year" |

- **County "Regional Profile" metrics with sources** (CEDS metric-sources table): Access to Opportunities (WFRC 2019); Arts, Culture and Recreation as % of GDP (BEA); Attainable Housing (ACS S2503); Business Survivability (BLS BED); Educational Attainment (ACS S1501); Exports as % of GDP (BEA CAGDP1); Grant Awards/Funding (USASpending); Housing and Transportation Costs as % of Income (H+T Index 2019); Labor Force Participation Rate (ACS S2301); Leisure and Hospitality Spending per Capita (Gardner Tourism Dashboard); Mean Travel Time to Work (ACS S0801); % with Associate's Degree; Population Growth; Total Part-Time Workers (ACS S2303); plus the Hachman Index, Business Dynamics Index, median home value to income ratio, % of housing "Unattainable" (30% of income), and average VMT per household.
- **Recommendation F1:** "Create a baseline data dashboard to track progress on each of the CEDS metrics."
- **Progress reported:** labor force participation "approximately 82%, well over the goal of 78%"; 40+ funding opportunities shared; 21 county projects supported (source 5, p. 35).
- **Implication:** the profile can *be* the CEDS F1 dashboard at county and city level. Most of these metrics are ACS tables the app already uses; add the commute-time baseline (2021) and labor force participation for the low-participation groups.

### 3b. TLC, Station Area Planning (HB 462), housing, local planning

| Program | What WFRC measures or uses | Source |
|---|---|---|
| **TLC** | Goals: "Maximize the value of investment in public infrastructure", "Enhance access to opportunities", "Increase travel options to optimize mobility", "Create communities with opportunities to live, work, and play". Lifetime: $15,546,939 awarded, 62 communities, 180 projects. Scoring includes Wasatch Choice Vision / TLC Mission, Regional Collaboration, Implementation / Impact, Program Access. Projects are tracked in the TLC Interactive Map (https://experience.arcgis.com/experience/c1a00213598d4237988a4e69a5f0c771/). | source 10 |
| **Station Area Plans** | SAP principles: increase housing availability and affordability (incl. moderate income); promote sustainable environmental conditions or livability; enhance access to opportunities; increase transportation choices and connections. 49 SAPs certified by FY25; "50,000+ new homes in certified station area plans"; 39 plans certified in FY26. SAP map: https://experience.arcgis.com/experience/0ad945340d36457c9ba4bf82b2f5f241/ | sources 5, 6, 7, 11 |
| **Housing** | Housing Unit Inventory and Housing Inventory Explorer ("What types of housing choices are available ... in the city and town centers ...?"); Housing Site Evaluator; Housing ATO Calculator; housing-in-centers data supplied to GOPB; HTRZ map; SB 34 Moderate Income Housing Plan reporting (cities report annually to DWS and WFRC). | sources 6, 7, 9, 12 |
| **Implementation Stories** (2023, one per city) | Population, ten-year growth rate, date of last General Plan, date of Moderate-Income Housing Element, centers, and lessons learned. | source 13 |
| **FY25 headline outputs** | "$52M value of WFRC capital funding and technical assistance awarded"; "45 communities directly assisted" | source 5 |

- **Implication:** add a "WFRC investment and planning in this community" panel: TLC projects, SAP certification status and planned homes, MIHP status, General Plan date. That is the "Effective Implementation" content no Census profile has. The 2023 Implementation Stories show WFRC already summarises a city this way.

---

## 4. Forecasts, ATO and focus-area definitions

### Socioeconomic forecasts (RTP 2023)

URL: source 12.

- **Layers:** "Population / Household / All Jobs / Typical / Retail / Office / Industrial / NonTypical Jobs Projections", each at **(TAZ)** and **(City Area)** level, "RTP 2023".
- **Method:** REMM (UrbanSim) with Gardner county controls, 2019 base year, annual projections, 3,546 TAZs.
- **City areas:** "sum the projections for the TAZ geographies that roughly align with each city's current boundary ... not projections specific to a current or future city boundary."
- **Implication:** show the forecasts only for cities, labelled "city area (approximate)". There are none for CDPs.

### Access to Opportunities

URLs: sources 9 and 12.

- **Layer:** "Access To Opportunities (Workplace ATO, TAZ Based)", created January 2024.
- **Fields:** `JOBAUTO_yy`, `HHAUTO_yy`, `COMPAUTO_yy`, `JOBTRANSIT_yy`, `HHTRANSIT_yy`, `COMPTRANSIT_yy` for 2023, 2032, 2042 and 2050. Jobs are non-home-based jobs, distance-decayed using the 2012 Utah Travel Study.
- **UPWP framing:** "WFRC employs an Access to Opportunities framework as a primary lens to evaluate transportation, land use, and economic development initiatives." Destinations include "jobs, schools, healthcare, childcare, parks, places of worship, and grocery stores" (source 7, p. 24).
- **Implication:** ATO is the single most WFRC-specific metric. Put it near the top of the profile, by auto and transit, with the 2050 value.

### Community Focus Areas (formerly Equity Focus Areas)

URLs: source 12, item c6274e182190403186438981ee64f2d1; source 1.

- **Layer:** "Community Focus Areas 2023 RTP" (service name still `Equity_Focus_Areas_2023`).
- **Definition:** **block groups** where more than **20%** of households are at or below the poverty level (ACS C17002), or more than **40%** of the population is not "White alone" (ACS B03002). Block groups under 500 persons/sq mi may be trimmed. Context layers cover disability, limited English, zero-vehicle households, age 65+ and age 0-17.
- **Inconsistency:** RTP Appendix J says **tracts** with more than **25%** low-income (source 1).
- **Policy context:** the old equity-planning page now returns 404 on wfrc.utah.gov. The FY27 UPWP certifies compliance with EO 14173 on DEI programs (source 7, p. 4).
- **Implication:** use WFRC's current term, "Community Focus Areas", and its block-group definition, and avoid "equity" labels in the UI. Confirm with WFRC before display.

---

## 5. WFRC goals, strategic framework, "Impact Framework"

URLs: sources 5 and 7.

- **Mission:** "builds consensus and enhances quality of life by developing and implementing visions and plans for a well-functioning multi-modal transportation system, livable communities, a strong economy, and a healthy environment."
- **FY25 goals (four):** (1) Collaboratively advance the Wasatch Choice Vision as a framework for integrating transportation, land use, and economic development ...; (2) Effectively administer ongoing plans and programs; (3) Provide subject-matter expertise to federal, state, and local officials and policymakers; (4) Strive for organizational excellence.
- **Goal 1a:** support communities to "update and enhance their general and station area plans; implement their envisioned Wasatch Choice Vision centers; integrate ... transportation, housing, land use, economic development, and open space; satisfy statutory requirements ...".
- **Goal 1b:** "Provide high-quality regional and local data, tools, analysis ...".
- **FY27 goals** are reported as similar to FY26 [unverified: draft read via secondary summary].
- **Impact Framework** ("Better Plans + Stronger Support + Effective Implementation"): **not found in any public WFRC source**. It exists only in internal drafts in this repo (`docs/planning/framework/`). Treat it as internal framing.
- **Implication:** Goal 1b (local data and tools) is the profile's mandate. The four strategies plus ATO are the content spine.

---

## 6. Utah's Unified Transportation Plan

URLs: source 14.

- **Four Quality of Life outcomes:** Good Health; Better Mobility; Strong Economy; Connected and Livable Communities.
- **Statewide figures** (Strong Economy page): 271,500 new jobs and $247.2B GDP by 2050; "access to job opportunities" chart by region (no values).
- **WFRC's role:** its RTP is merged into the Unified Plan; the 2027-2055 Unified Plan (6th edition) is being developed jointly (source 6). No city-level measures are published [unverified beyond the site pages].
- **Implication:** a light link only. Use "quality of life" language and point to the statewide map.

---

## Synthesis A: metrics WFRC already uses that the app should show at city, county and place level

| Metric | WFRC source doc | Data source | Geography available | Published where |
|---|---|---|---|---|
| Access to Opportunities, auto and transit (jobs reachable; composite) | RTP App. J; Big 5; CEDS | WF TDM / REMM | TAZ, so aggregate to city or county; 2019 and 2023 by place in dashboard | Open data: "Access To Opportunities (Workplace ATO, TAZ Based)" (item d485928e...); https://wfrc.utah.gov/ato-map/ |
| % of residents within a 10-minute walk of frequent transit (plus any transit) | Big 5; RTP "Percent of people nearby frequent bus or rail" | UTA GTFS, UGRC network | Place, county, region | Progress Indicators dashboard (source 15) |
| Housing + transportation cost as % of income | Big 5; CEDS | Gardner, TDM, ACS (CEDS: H+T Index) | Place and county, except small markets | Dashboard (source 15) |
| % within a 10-minute walk of parks or trails | Big 5 ("Park Availability") | UGRC parks and trails | Place and county; gaps in Tooele, Morgan, Box Elder | Open data: "AccessToParks_082024_gdb", "AccessToTrails_082024_gdb"; dashboard |
| Strength of centers: % of homes and jobs in centers; list of centers by type | Big 5; Vision; CEDS | HUI, DWS, REMM; WCV LIVE layer | Center, place, county | Open data: "WCV Centers and Regional Land Uses (LIVE)" |
| Household, population and job projections (by job type) | RTP 2023 forecasts | REMM, Gardner controls | TAZ and "City Area" (not CDPs) | Open data: "Population / Household / All Jobs ... Projections (City Area) - RTP 2023" |
| VMT per household | RTP App. J; CEDS | TDM / H+T Index | Region (CEDS: county) | App. J; CEDS [no open layer found] |
| Mean travel time to work | CEDS (commute-time target) | ACS S0801 | Place, county | ACS |
| Labor force participation, incl. prime-age and low-participation groups | CEDS | ACS S2301 | Place, county | ACS |
| Educational attainment, % associate's degree | CEDS | ACS S1501 | Place, county | ACS |
| Housing attainability (% paying 30%+), home value to income | CEDS | ACS S2503 | Place, county | ACS |
| Unemployed per job opening; business survivability; establishment and job growth | CEDS | BLS JOLTS/BED, DWS | State, county | CEDS [no WFRC layer] |
| EDA grants and dollars | CEDS | USASpending | County | CEDS |
| Housing stock by type and age; homes in centers | Housing Inventory Explorer | County assessors (HUI) | Parcel, so aggregate to any area | Open data: "hui_for_web2_gdb" |
| Commute flows (in, out, internal) | Map of the Month | Census LEHD LODES | City | Open data: "LEHDCommutePatterns2022v2_gdb" |
| Community Focus Areas (share of population in CFAs) | 2023 RTP | ACS block group | Block group, so share per place | Open data: "Community Focus Areas 2023 RTP" |
| Safety: fatalities and serious injuries; usRAP star rating | Federal PMs; CSAP; 2027 RTP | UDOT | Segment, so place | Open data: "usRAP_062026" |
| Planned RTP projects in or near the place (road, transit, active transportation, by phase) | RTP 2023 | WFRC | Project, so place | Open data: "2023-2050 RTP Roadway/Transit/Active Transportation Projects" |
| WFRC investments: TLC projects, SAP status and planned homes, MIHP status, General Plan date | TLC, SAP, SB 34, Implementation Stories | WFRC programs | Place | TLC map; SAP map; no single open layer |
| Supportive context: walkability, intersection density, bike LTS, taxable sales, Opportunity Zones | Open-data portfolio | EPA, WFRC, Tax Commission | Block group or segment | Open data: "EPA Walkability Index", "Street Intersection Density 2025", "Bike Network Quality: Level of Traffic Stress", "Taxable Sales", "Utah Qualified Opportunity Zones" |

---

## Synthesis B: language and framing WFRC uses

| Use | Avoid or translate | Why or where |
|---|---|---|
| **Wasatch Choice Vision**, "the Vision", "our region's shared blueprint for how we grow" | generic "regional plan" | sources 3, 4 |
| **Four key strategies:** transportation choices, housing options, parks and public spaces, **city and town centers** | "downtowns", "nodes" | source 4 |
| **Centers**: Metropolitan, Urban, City, Neighborhood (plus Small Town, Mixed-use Corridor); **employment, education, industrial, special districts** | "activity centers" (UPWP uses it, but rarely) | source 12 |
| **Access to opportunities (ATO)**, "workplace accessibility", "jobs reachable within a typical commute" | "job accessibility score" | sources 1, 9 |
| **Progress indicators**, "Big 5", "Strength of Our Centers", "Park Availability", "Affordability: Home + Transportation" | "KPIs", "scores" | source 5 |
| **Housing choices & affordable living expenses**; "housing options"; "moderate income housing" | "affordable housing crisis" | sources 4, 7 |
| **Quality of life** (mission, Unified Plan) | – | sources 5, 14 |
| **Community Focus Areas** | "equity", "disadvantaged", "underserved" (EFA naming is retired in data; EO 14173 context) | sources 7, 12 |
| **City area** (for forecasts), "TAZ" | "city projection" | source 12 |
| "Implement the Vision", "technical assistance", "local planning", "station area plans", "TLC" | – | sources 10, 11 |
| CEDS anchors: **City and Town Centers, Economic Development Capacity, Human Capital, Business Environment**; "regional resilience" | – | source 8 |
| "Performance-based planning", "monitor and share progress towards the adopted Wasatch Choice Vision goals" | – | source 5 |
| "Region" (capitalised), "WFRC Region", "Wasatch Front" | – | throughout |

**Overall implication:** organise each profile around the four strategies plus ATO, leading with the five progress indicators against a regional reference. Then show the forecast to 2050, the CEDS economic metrics, and WFRC's planning activity in that community. Census demographics become supporting context, not the headline.
