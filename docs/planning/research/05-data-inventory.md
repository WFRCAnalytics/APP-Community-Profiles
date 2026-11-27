# Data inventory: WFRC and public sources for city, county and place profiles

**Purpose:** list data the profiles could add beyond what they use now (ACS 5-year, PEP, LODES, QCEW, TIGER, WFRC boundaries), with endpoints, geography and effort. Companion to `docs/planning/case-studies/06-data-sources.md`, which this extends rather than repeats.
**How verified (2026-11-26):** WFRC services were enumerated from the ArcGIS REST directory of org `taguadKoI1XFwivx` (486 services) and the ArcGIS search API (595 public items). For each layer listed, the fields, feature count and last-edit date were read from the live service. Other URLs were fetched. **V** = fetched and contents read. **P** = page or endpoint answers, contents not read (bot block or login). **[unverified]** = not reached.

All WFRC services share the base `https://services1.arcgis.com/taguadKoI1XFwivx/arcgis/rest/services/` (shortened to `…/` below). The hub is `https://data.wfrc.utah.gov/` (`data.wfrc.org` redirects there; the older `data-wfrc.opendata.arcgis.com` also works). Item pages are `https://www.arcgis.com/home/item.html?id=<id>`. Licence: WFRC items point to the "Data Use Disclaimer" (`https://data-wfrc.opendata.arcgis.com/pages/data-disclaimer`). Many items have no licence text at all.

---

## (a) WFRC datasets

Rating = usefulness for planning and economic development: ★★★ high, ★★ medium, ★ low.

### Vision, centers and land use

| Dataset | Endpoint (`…/` = WFRC base) | Format, geography | Vintage, edit | City/county roll-up | Rating |
|---|---|---|---|---|---|
| **WCV Centers and Regional Land Uses (LIVE)** (item `dc75d393658247eeb249fd5a915e1e76`) | `…/WCV_Centers_and_Regional_Land_Uses/FeatureServer/0` | 622 polygons. `CenterType`: Metropolitan 6, Urban 56, City 118, Neighborhood 222, plus Employment 61, Industrial 61, Retail 62, Education 21 and Special 15 districts. Also `City`, `DwellingPerAcre`, `NonResFAR`, `Stories`, `Transit`, `CatchmentPop` | Live; edited 2026-09-28 | Overlay with place or county polygons (see section d); `City` gives the main city only | ★★★ |
| WCV All Centers 2023 | `…/WCV_All_Centers_2023/FeatureServer/0` | 320 polygons with `CenterType2023`, `CenterType2019`, `Phase`, `CityPrimary`/`CityOther` | 2023 refresh; edited 2026-01 | As above; `Phase` gives the timing | ★★ |
| Wasatch Choice 2050 Centers (Vision Map) | `…/Wasatch_Choice_2050_Centers_(Vision_Map)/FeatureServer/0` | 303 polygons with `AreaType` | 2050 vision (older); edited 2025-09 | As above | ★ (historical) |
| Projections by center | `…/CENTER_gdb/FeatureServer/0–7` | 243 center polygons. Annual households, population, all jobs, retail, industrial, other, typical and HJI from 2019 to 2050 (`N_`/`O_` year fields) | RTP 2023 basis; edited 2024-03 | Sum the centers that fall in a city | ★★ |
| **Generalized Future Land Use (MAG and WFRC 2025)** (`8193bd857b544abe91d97e05e9d5c390`) | `…/Generalized_Future_Land_Use_(MAG_and_WFRC_2025)/FeatureServer/0` | 1,634 polygons. `GenLUType` has 27 classes (Residential SF/MF, Mixed Use, Industrial, Office, Open Space, NoBuild and others), plus `MaxDUA`, `City`, `PlanSource`, `AnnexArea` | General plans collected late 2024 to early 2025; zoning stands in where a city has no plan | Acres by class within each city (area overlay); the `City` field allows a direct group-by | ★★★ |
| Combined Zoning (Point of the Mountain) | `…/Combined_Zoning_(PotM)/FeatureServer/0` | 608 zoning polygons, south Salt Lake County only | Edited 2020-08 | Partial coverage | ★ |
| HTRZs 2025 (Housing and Transit Reinvestment Zones, SB 217) | `…/HTRZs_2025/FeatureServer` | Station points with `HTRZ` status (8 stations with approved zones), plus buffers and parcels | Updated April 2026 | Point in polygon | ★★ |
| Major Transit Investment Corridors (SB 34) | `…/MajorTransitInvestmentCorridors_Jan2024/FeatureServer/0–2` | Existing, planned and qualifying local-bus corridors, with `City` | Jan 2024 | Line overlay or the `City` field | ★★ (moderate-income housing plan compliance) |
| Opportunity Zones 2.0 | `…/UI_OpportunityZones_2_0/FeatureServer/0` | 147 tracts using the Urban Institute's 2026 eligibility classification, with ACS context fields | Edited 2026-04 | Tract to place overlay | ★★ (economic development) |
| Housing Site Evaluator scores | `…/HousingSuitability_Centers202512_gdb/FeatureServer/0` | 641,082 H3 cells with access scores (transit, parks, schools, jobs) | Edited 2026-11 | Mean or weighted mean by city | ★ |

### Forecasts (households, population, jobs)

| Dataset | Endpoint | Format, geography | Years | Roll-up | Rating |
|---|---|---|---|---|---|
| **RTP 2027 projections by city area** (`3e612693fd49492f837bd8b846fee54e`) | `…/CITYAREA_RTP27_gdb/FeatureServer/0–7` | 109 city-area polygons (`CITY_NAME`, `CO_NAME`). Layers: households, population, all jobs, retail, industrial, other, typical, HJI | Annual 2023–2064; edited 2026-09-21. **Draft until the RTP is adopted** | Name join to Census place (needs a crosswalk). A city area is the city plus its share of unincorporated land, so it is not the Census place boundary | ★★★ |
| RTP 2027 projections by TAZ, medium district and small district | `…/TAZ_RTP27_gdb` (3,562 TAZ), `…/DISTMED_RTP27_gdb`, `…/DISTSML_RTP27_gdb`, `…/COUNTY_RTP27_gdb` | Same eight layers | 2023–2064 | TAZ to place: assign each TAZ by centroid or split by area, weighted by developable acres (`DEVACRES`); the county layer joins directly | ★★★ |
| RTP 2023 projections by city area | `…/Population_Projections_City_Area_RTP_2023`, `…/Household_…`, `…/All_Jobs_…`, plus Office, Retail, Industrial, Typical and NonTypical | 316 rows, adopted plan | 2019–2050, with precomputed changes (`CH19TO50` and others) | Name join | ★★ (adopted; superseded when RTP 2027 is adopted) |
| Regional Progress Measures table (`WFRC_PerformanceMetrics`, item `04f7776469aa4307bda180d65c8042a0`) | `…/a7274c/FeatureServer/0` | 127 rows: City 108, County 5, Small Area 11, Region 3. Fields: weighted job access by auto and transit (current year plus three future years), population and household projections, % of homes and jobs in centers, households within a 5/10-minute walk of parks or trails and a 20-minute walk of transit, H+T costs, commute modes, median income, poverty, bachelor's degrees | Edited 2026-04 | **Already city and county.** Join by `GeoName` | ★★★ |
| TAZ geography lookup | `…/TAZ_GeographyLookup_082025/FeatureServer/0` | 128 summary geographies (`GEONAME`, `GEOTYPE`) | 2025 | Lookup | ★★ (crosswalk aid) |

### Accessibility and progress metrics ("Big 5")

| Dataset | Endpoint | Content | Years | Roll-up | Rating |
|---|---|---|---|---|---|
| **Access to Opportunities, TAZ** (`AccessToOpportunities_gdb`) | `…/AccessToOpportunities_gdb/FeatureServer/0` | 3,546 TAZ. Jobs reachable by auto and transit, households reaching workplaces, composite scores (`JOBAUTO_23`, `JOBTRANSIT_23`, `COMPAUTO_*`) | 2023 base; 2032, 2042, 2050 modelled; edited 2026-07 | TAZ to place, weighted by households (`HH_23`) | ★★★ |
| ATO, older vintages | `…/ATO_gdb`, `…/ATO_RTP2023_gdb`, `…/Taz_CityArea` | 2019 base with 2030, 2040, 2050 | 2019 | Same | ★ |
| BIG5 Homes and Jobs Within Centers | `…/BIG5_Housing_Jobs_Within_Centers_gdb/FeatureServer/0` | Homes, jobs and both combined, in centers and the share in centers, by year | Annual 2019–2025 | City or county by `GEONAME` | ★★★ |
| BIG5 Access to Jobs | `…/BIG5_AccessToJobs_Metric_gdb/FeatureServer/0` | `HHToJobByAuto_2019`, `_2023` by `GEONAME`/`GEOTYPE` | 2019, 2023 | Name | ★★ |
| BIG5 Affordability H+T | `…/BIG5_Affordability_HT_3/FeatureServer/0` | Housing cost, transport cost, and H+T as a share of income | 2019–2024 | Name (duplicate City and County rows) | ★★★ |
| BIG5 Daily transit walk access | `…/Walk_Access_To_Public_Daily_Transit_10min_Metric_gdb/FeatureServer/0` | Population within a 10-minute walk of daily transit | 2019–2025 | Name (zeros in rural counties) | ★★ |
| BIG5 Parks / trails access | `…/BIG5_AccessToParks_Metric_gdb`, `…/AccessToParks_082026`, `…/AccessToTrails_082026` | Population or households within a walk of parks and trails | 2024, 2026 | Name | ★★ |
| Average TAZ commute times | `…/AverageTAZCommuteTimes` | Model commute times by TAZ [fields not read] | [unverified] | Household-weighted | ★ |

### Transportation projects and network

| Dataset | Endpoint | Content | Vintage | Roll-up | Rating |
|---|---|---|---|---|---|
| **Final 2023 RTP projects** (`670e70aa088e435b98a617eb5a7101c6`) | `…/Final_2023_RTP_Projects/FeatureServer/0` (254 points), `/1` (1,194 lines) | `mode` (Active Transportation 731, Highway 394, Transit 69 lines), `phase` (1–4), `cost`, `cost_phased`, `jurisdiction`, `improvement_type`, `current_lanes`/`future_lanes`, `factsheet` | Adopted 2023; edited 2026-10 | Clip lines to the place (miles and cost by phase and mode); `jurisdiction` text as a fallback | ★★★ |
| RTP 2027 draft preferred scenario (`bd30b5e2826947b8ade8fe30e6d7e047`) | `…/RTP2027_DRAFT_112026_(PUBLIC)/FeatureServer/0–8` | Transit, road and active transportation points and lines, combined and search layers, change flags (new, modified, removed) | Edited 2026-11-25; **draft** | Same | ★★ (label as draft) |
| TIP 2027–2032 | `…/TIP_2027_2032/FeatureServer/0` (242 points), `/1` (472 lines) | `proj_typ_nm`, `pin_stat_nm`, `forecast_st_yr`, `project_value`, funding sources, county | Edited 2026-07 | Clip | ★★★ (funded, near term) |
| **TLC projects** (Transportation and Land Use Connection) (`1667f90c342644a69d26c84755205306`) | `…/Projects_gdb/FeatureServer/0` (points), `/1` (areas) | 180 awards, 2014–2026: `Community`, `ProjType` (general plan update 29, station area plan 55, active transportation plan 33, ordinance 22, study 25, and others), `ProjCost`, `TLCFunding`, `LocalMatch`, links to the plans | Edited 2026-10 | `Community` field or point in polygon | ★★★ (WFRC's own investment in each city) |
| Fixed guideway transit | `…/Fixed_Guideway_Transit_022025/FeatureServer/0` | 36 lines | Feb 2025 | Clip | ★★ |
| Traffic volume, historic and forecast | `…/Traffic_Volume_Historic_and_Forecast/FeatureServer/0` | 8,937 segments: AADT 2010–2022 and forecasts for 2023, 2028, 2032, 2042, 2050 | Edited 2025-11 | Segment in place; vehicle-miles = AADT × length | ★★ |
| usRAP road safety (2024 Comprehensive Safety Action Plan) | `…/Complete_Network/FeatureServer/0` | 195,279 segments with `TotalCrash`, pedestrian, bicyclist and composite risk | 2024 | Clip; sum crashes and miles by risk class | ★★ |
| Bikeways (existing and planned) | `…/wfrc_bike_map_features_gdb`, `…/wfrc_bike_map_planned_features_gdb` [fields not read] | Lines | [unverified] | Clip, miles | ★★ |

### Housing, equity, economy and other

| Dataset | Endpoint | Content | Vintage | Roll-up | Rating |
|---|---|---|---|---|---|
| **Taxable Sales by city** (`62ad0a04d5a4416eadea00c8a82ba46c`) | `…/Taxable_Sales/FeatureServer/0` | 34,320 rows: `City`, `Time_Frame` (2014-15 to 2024-25), `Sector`, `Supersector`, start and end values, change. Source: Utah State Tax Commission. Code: `github.com/WFRCAnalytics/DATA-UT-Sales-Tax-Analysis` | Edited 2026-07 | Already by city; sum to county | ★★★ |
| **Housing Unit Inventory, web version** (`hui_for_web2_gdb`) | `…/hui_for_web2_gdb/FeatureServer/0` (polygons), `/1` (696,367 points) | Per parcel: `TYPE`/`SUBTYPE`, `UNIT_COUNT`, `DUA`, `TOT_VALUE`, `APX_BLT_YR`, `CITY`, `COUNTY`, `CENTER`, `CENTERTYPE`, distances to FrontRunner, light rail, BRT, freeways, parks and trails | Vintage 2024 for most counties (Box Elder MPO 2020) | Group by `CITY` or point in polygon; **includes a center-type tag per unit** | ★★★ |
| Community (Equity) Focus Areas, RTP 2027 (`06d4544021254ac3b5d1b57634593b8d`) | `…/Community_Focus_Areas_2027_RTP/FeatureServer/0` | 112 block groups where more than 20% are below poverty (ACS 2023, table C17002) | Edited 2025-05 | Block group to place (the app already builds block groups) | ★★ |
| Equity Focus Areas 2023 | `…/Equity_Focus_Areas_2023/FeatureServer/0` | 372 block groups: poverty and minority shares | 2023 RTP | Same | ★ |
| Utah child care centers | `…/Utah_Child_Care_Centers/FeatureServer/0` | 1,137 points (HIFLD-style fields: capacity, NAICS) | Edited 2024-06 | Point in polygon | ★ |
| WFRC GitHub (`github.com/WFRCAnalytics`) | Repositories for sales tax, the ATO Impact Tool, REMM v3 (the land-use model), K-12 and college enrollment by TAZ, the regional metrics dashboard, opportunity zone sheets, UTA passenger counts | Code and methods, some CSVs | Active Nov 2026 | Reuse methods | ★★ |

**Not found on the WFRC services:** general-plan or zoning compilations beyond the future land use layer and the Point of the Mountain zoning; a crash point layer (UDOT holds it, see b); travel model link outputs beyond the volume and v/c layers (`VC_RTP*`). Progress-measure dashboards (26 public dashboard items, e.g. "5. Big 5 (Tier 0): Strength of our Centers") are views over the layers above.

---

## (b) State and public sources

| Source | What it offers | Finest geography | Cadence | Access | Licence | Reliability | V |
|---|---|---|---|---|---|---|---|
| **Utah State Tax Commission, taxable sales** | Taxable sales by NAICS sector and supersector; the annual workbook has tables by city, city × supersector, county, grocery food sales by city, and fixed-location sales by ZIP | City, ZIP | Monthly, quarterly, annual; history to 1998 | xlsx: `https://files.tax.utah.gov/tax/esu/sales-year/2025-annual-sales.xlsx` (pattern `YYYY-annual-sales.xlsx`, `sales-quarter/`, `sales-month/`); page `tax.utah.gov/econstats/sales` | Public record | Point of sale, not residence; adjustments and refunds; WFRC already processes it | V |
| Tax Commission, sales tax distributions to local governments | Local option revenue by jurisdiction | City | Monthly | `tax.utah.gov/sales/distributions` | Public | Page blocked automated checks | P |
| Property Tax Division, values by entity | Taxable value by taxing entity | City, county | Annual | Old PDF paths (`propertytax.utah.gov/tax-rates/final-value/2023yevaluebyentity.pdf`) now redirect to `tax.utah.gov/propertytax/`; current location [unverified] | Public | PDF tables; laborious to parse | [unverified] |
| Utah DWS labor market data | QCEW industry employment by county, Major Employers by County, FirmFind, firm size, industry projections | County | Quarterly, annual | `jobs.utah.gov/wi/data/library/firm/index.html` (web tools); the occupational wages page now redirects to a login | Public | County only, as QCEW is | V (index) |
| Kem C. Gardner Policy Institute | Sub-county population estimates with Census place IDs; state and county projections to 2065 | Place (estimates), county (projections) | Annual | CSV and Excel on `gardner.utah.edu/demographics/data-downloads/` (blocked automated checks today; verified 2026-11-14 per doc 06) | Attribution | Official state estimates; better than PEP for fast-growing small cities | V (prior) |
| Ivory-Boyer Construction Database (Gardner) | Residential and nonresidential permits, units and value | City | Monthly or quarterly; from 1994 [per search] | Web query tool at `gardner.utah.edu/public-policy/housing-construction-real-estate/ivory-boyer-construction-database/` (page answers; contents not read) | [unverified] | Bulk export [unverified] | P |
| Census Building Permits Survey | Units permitted by structure size | Place, county | Monthly, annual | Text files at `www2.census.gov/econ/bps/Place/` | Public domain | Some small places are imputed | V |
| UGRC Utah Parcels (with LIR) | Parcel polygons with land information records (value, building sq ft, year built, property type) for some counties | Parcel | Varies by county | `gis.utah.gov/products/sgid/cadastre/parcels/` | Varies by county | Which counties carry LIR is [unverified]; schemas differ | V (page) |
| UGRC Housing Unit Inventory | Statewide version of the WFRC/MAG inventory | Parcel | Annual | `gis.utah.gov/products/sgid/planning/housing-unit-inventory/` | None stated | "Best effort" | V |
| UGRC municipal boundaries, address points | Official city limits; address points (a residential and commercial unit proxy) | Polygon, point | Monthly | `gis.utah.gov/products/sgid/boundaries/municipal/`, `/location/address-points/` | Open SGID | More current than TIGER places | V |
| UDOT crash locations | Crash points: severity, pedestrian, bicycle, DUI, speed, distraction, road jurisdiction | Point | 2018–2025 layers; nightly refresh | `https://maps.udot.utah.gov/central/rest/services/TrafficAndSafety/Crash_Locations/MapServer/14` (2025, 33,847 rows); layers 6–13 hold earlier years | Terms [unverified] | 2,000 rows per page | V |
| UDOT open data (AADT, roads) | Traffic counts and road assets | Segment | Annual | `data-uplan.opendata.arcgis.com` | Open | | V (page) |
| UTA stops and ridership | Average boardings and alightings by stop, with `city` | Stop | Was live (see note) | `maps.rideuta.com/server/rest/services/Hosted/UTA_Stops_and_Most_Recent_Ridership/FeatureServer/0`; hub `data-rideuta.opendata.arcgis.com` | Not stated | Doc 06 notes ridership unavailable since May 2026 | V |
| USBE school enrollment | Fall enrollment by school, grade and demographics | School (geocode it) | Annual (October) | `schools.utah.gov/datastatistics/reports` (xlsx) | Public | Schools draw beyond city limits; WFRC repo `TDM-INP-K-12-Enrollment` already aggregates to TAZ | V (page) |
| HUD CHAS | Cost burden by AMI band, tenure, household type | Place, county, tract | Annual (5-year ACS basis, about 3 years behind) | `huduser.gov/portal/datasets/cp.html` (CSV) | Public | Lags; reliable at county and large place | V (page) |
| HUD FMR / Income Limits / QCT and DDA | Fair market rents, AMI limits, LIHTC qualified tracts | County/HMFA, tract | Annual | `huduser.gov/portal/datasets/fmr.html`, `/il.html`, `/qct.html` | Public | Metro-area based | V |
| HUD LIHTC database | LIHTC projects with units and year placed in service | Project (point) | Annual | `huduser.gov/portal/datasets/lihtc.html` | Public | Lags about 2 years; Utah Housing Corp is the allocator (`utahhousingcorp.org`) | P |
| HUD AFFH data | Opportunity indices, segregation | Tract | Frozen (about 2020) | [unverified]; the hudexchange AFFH page returns 404 | Public | Program rescinded; do not build on it | [unverified] |
| Census County Business Patterns / ZIP Business Patterns | Establishments, employment and payroll by NAICS; size class | County, ZIP | Annual (2023 latest) | API `api.census.gov/data/<yr>/cbp` (free key); CSV at `census.gov/programs-surveys/cbp/data/datasets.html` | Public domain | Suppression; ZIP is not a city | V |
| Nonemployer Statistics | Self-employed establishments and receipts | County | Annual | `census.gov/programs-surveys/nonemployer-statistics.html` | Public domain | | V (page) |
| Census Business Formation Statistics | Business applications (all, and likely employers) | County | Annual | `https://www.census.gov/econ/bfs/xlsx/bfs_county_apps_annual.xlsx` | Public domain | County only; applications are not openings | V |
| Census BDS | Firm entry, exit, job creation | County | Annual | API (key) | Public | | V (doc 06) |
| BEA Regional | GDP by industry, personal income, per-capita income | County | Annual (about 1-year lag) | `apps.bea.gov/regional/downloadzip.htm`; API (key) | Public | | V |
| FHFA House Price Index | Repeat-sales index | County, ZIP, tract (annual) | Annual, quarterly | `fhfa.gov/data/hpi/datasets` | Public domain | Thin in small ZIPs | V (page) |
| Zillow ZHVI / ZORI | Home value and rent indices | City, ZIP | Monthly | `zillow.com/research/data/` (blocked automated checks) | Zillow terms require attribution and restrict some uses | Model-based; ZORI has gaps in small cities | [unverified] |
| EPA Smart Location Database | Density, diversity, design, transit access | Block group | 2021, frozen | `epa.gov/smartgrowth/smart-location-mapping` | Public | Ageing | V (page) |
| EPA EJScreen | Environmental burden indicators | Block group | Removed from EPA site 5 Feb 2025; an unofficial v2.3 rebuild sits at `screening-tools.com/epa-ejscreen` | Archive | Not maintained; avoid | V (status) |
| CDC PLACES | 40 or so model-based health measures | Place, tract | Annual (2025 release, BRFSS 2022) | Socrata API `data.cdc.gov/resource/eav7-hnsx.json` (place) | Public | Modelled small-area estimates | V |
| FEMA National Risk Index | Expected annual loss, social vulnerability, resilience | County, tract | Irregular | `hazards.fema.gov/nri` now redirects to fema.gov, which blocked automated checks | Public | Tract roll-up needs weights | [unverified] |
| FCC National Broadband Map | Served, underserved and unserved locations | Location, H3 hex | Semiannual | `broadbandmap.fcc.gov` (blocked automated checks); UGRC broadband layers as the alternative | Public | | P |
| USDA ERS Food Access Atlas; RUCA codes | Low-access tracts; rural-urban classes | Tract | 2019 atlas, 2020 RUCA | `ers.usda.gov/data-products/food-access-research-atlas` | Public | Dated | V (page) |

---

## (c) Top 15 additions, ranked

| # | Addition | Decision it serves | Source | Effort | Risk |
|---|---|---|---|---|---|
| 1 | **Household, population and job projections by city to 2050 (by sector)** | Capital planning, general plan updates, water and school demand | WFRC `CITYAREA_RTP27_gdb` (draft) or adopted RTP 2023 city-area layers; TAZ layers for intra-city maps | Low | City area ≠ Census place (state it); RTP 2027 is draft until adopted |
| 2 | **Taxable sales by city and supersector, 2014–2025** | Retail health, sales tax base, economic development recruiting | WFRC `Taxable_Sales` service (already by city) or the Tax Commission xlsx | Low | Point-of-sale effects; WFRC sector codes need a key |
| 3 | **Share of homes and jobs in centers, and the trend** | Wasatch Choice implementation, a Big 5 measure | `BIG5_Housing_Jobs_Within_Centers_gdb` / `a7274c` | Low | Needs a name-to-GEOID crosswalk |
| 4 | **Wasatch Choice center inventory and % of area by center type** | Where growth is planned; station-area and center planning | `WCV_Centers_and_Regional_Land_Uses` + HUI | Medium | Live layer changes; snapshot by date |
| 5 | **Access to Opportunities (jobs by auto and transit), current and 2050** | Transportation and housing siting, a Big 5 measure | `AccessToOpportunities_gdb` (TAZ) or `a7274c` (city) | Low (city table) / Medium (TAZ maps) | Modelled; gaps in rural counties |
| 6 | **Housing stock by type, density and year built (parcel based)** | Moderate-income housing plans, missing-middle tracking | `hui_for_web2_gdb` | Medium | Large layer (696k points); best effort; vintages differ by county |
| 7 | **RTP projects in or touching the city (miles and cost by mode and phase)** | Coordinating city capital plans with the region | `Final_2023_RTP_Projects` (+ RTP 2027 draft flag) | Medium | Lines cross city limits; apportion by clipped length |
| 8 | **TIP-funded projects (2027–2032)** | Near-term construction and funding | `TIP_2027_2032` | Low | Point projects need a buffer |
| 9 | **TLC awards to the city (plans funded, dollars)** | WFRC relationship; plan inventory | `Projects_gdb` | Low | `Community` names need matching |
| 10 | **H+T costs as a share of income** | Affordability messaging | `BIG5_Affordability_HT_3` | Low | Duplicate City/County names; small markets missing |
| 11 | **Housing permits by city (units, single-family vs multifamily)** | Housing supply pace vs projections | Census BPS place files (Ivory-Boyer as a cross-check) | Low | BPS imputes some small places |
| 12 | **Future land use mix (acres by generalized class, max DUA)** | Capacity and zoning reform conversations | `Generalized_Future_Land_Use_(MAG_and_WFRC_2025)` | Medium | Each city's categories were interpreted to the shared set; zoning stands in where no plan exists |
| 13 | **Traffic safety: KSI crashes, pedestrian and bicycle crashes, 5-year trend** | Safe Streets for All / Comprehensive Safety Action Plan priorities | UDOT `Crash_Locations` MapServer | Medium | Paging; terms unstated; location precision |
| 14 | **County business dynamics: GDP, business applications, firm entry and exit** | Economic development benchmarking | BEA, BFS county xlsx, BDS | Low | County only; API keys |
| 15 | **Cost burden by AMI (CHAS) + HUD income limits / FMR** | Moderate-income housing plan reporting (required by state law) | HUD CHAS place CSV, FMR/IL | Medium | CHAS lags ACS about 3 years |

Next tier: transit-walk and park access (Big 5), Community Focus Areas share, HTRZ and MTIC status, CDC PLACES, Opportunity Zones, USBE enrollment.

---

## (d) "% of a city or county in each Wasatch Choice center type"

**Layer:** `…/WCV_Centers_and_Regional_Land_Uses/FeatureServer/0` (622 polygons, field `CenterType`, live, last edited 2026-09-28). It is the layer the Big 5 "Strength of our Centers" measure uses. For phasing or the 2023 snapshot, use `WCV_All_Centers_2023` (`CenterType2023`, `Phase`).

**Method (area share):**
1. Download all features as GeoJSON (`query?where=1=1&outFields=CenterType,CenterName,City&f=geojson`, paged) and save the edit date with the snapshot.
2. Project to EPSG:26912 (the pipeline's `metric_crs`). Fix invalid geometries (`make_valid`).
3. Check for overlaps between centers. If they overlap, dissolve by `CenterType` in a fixed order (Metropolitan > Urban > City > Neighborhood > districts) so that no area is counted twice.
4. Intersect with the profile polygons (TIGER place and county, or WFRC custom areas). Report the area of each type divided by the land area of the place. Use land area: subtract water with TIGER `AWATER` or the area water file.
5. Report "% of land area" and, more meaningfully, the **share of homes in each center type**: count `UNIT_COUNT` from `hui_for_web2_gdb` points by `CENTERTYPE` (already tagged per unit) within the place. For jobs, use LODES WAC blocks (block centroid in center polygon) or the BIG5 center jobs fields. Weighting by homes and jobs avoids large industrial or special districts dominating the result by acreage.
6. Small slivers: drop intersections under about 1,000 m² so edge mismatches between the WFRC and TIGER boundaries do not show up as centers.

**Caveats:** centers cover the WFRC MPO, Tooele Valley RPO and Morgan/Ogden Valley RPO (per the layer description); MAG areas are present but outside scope. Districts (employment, industrial, retail, education, special) are land uses, not "centers" in the Big 5 sense, so report the two groups separately. The layer is live, so freeze a dated copy each build.

---

## Cross-cutting notes

1. **Crosswalk first.** WFRC tables join by name (`GEONAME`, `CityArea`, `CITY_NAME`, `City`, `Community`), not by GEOID. Build one name-to-GEOID table under `config/` and test it on every build.
2. **City area ≠ place.** WFRC "city areas" include assigned unincorporated land. Label projections "city area" or apportion TAZ to TIGER places by developable acres.
3. **Draft vs adopted.** RTP 2027 layers (projections and projects) were edited in Sept–Nov 2026 and are drafts; ship the adopted RTP 2023 values, or label the draft clearly.
4. **Licences.** Most WFRC items cite only the Data Use Disclaimer, and some have no licence text. UTA, UDOT crash and HUI terms are unstated. Zillow restricts reuse.
5. **Sources the brief named that are gone or frozen:** EJScreen (removed Feb 2025), HUD AFFH (rescinded), EPA SLD (2021), HUD LAI (2016). Do not build on them.
