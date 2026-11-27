# Source catalog: open data for the strategic layer

**Why this is here:** the proposal depends on sources outside the current app. This lists each one, what metric it supports, and what to watch for. It names sources and metrics; it does not quote values.
**How verified:** endpoints were queried or pages read on 2026-11-14. **V** = verified, **U** = unverified (site blocked automated checks or contents not opened).

---

## 1. Sources by metric need

| Metric need | Source | Finest geography | Latest | Access | Issue | Conf. |
|---|---|---|---|---|---|---|
| **Frequent transit access, daily transit access** | WFRC Big 5 services (`BIG5_AccessToTransit_Metric_gdb`, `Walk_Access_To_Public_Daily_Transit_10min_Metric_gdb`) | City, county, workshop area, MPO | 2025 | Public feature service, no key | Place-name key; definition of "change" must be recomputed; draft | V |
| **Park and trail access** | `BIG5_AccessToParks_Metric_gdb` | same | 2025 | same | Missing data stored as 0 for Tooele, Morgan, Box Elder areas | V |
| **Homes and jobs in centers** | `BIG5_Housing_Jobs_Within_Centers_gdb`; centers: `WCV_Centers_and_Regional_Land_Uses` (622 centers) | same; center polygon | 2025 | same | | V |
| **Housing plus transport cost** | `BIG5_Affordability_HT_3` | same | 2024 | same | Duplicate place names (a "City" row and a "County" row); not available for small markets | V |
| **Jobs reachable by auto and transit** | `AccessToOpportunities_gdb` (traffic zones) and `BIG5_AccessToJobs_Metric_gdb` | Traffic zone; summary by place | 2019, 2023 observed; 2032, 2042, 2050 modelled | Feature service | Two observed years only; gaps in Tooele and Morgan | V |
| **Transit ridership** | UTA Stops and Most Recent Ridership (`maps.rideuta.com/server/rest/services/Hosted/UTA_Stops_and_Most_Recent_Ridership/FeatureServer/0`) plus bus (since 2020) and rail (since 2017) history tables | Stop | Live | Feature service | **UTA's own page says ridership unavailable since May 2026**; terms not stated; listed in UGRC's index | V |
| **Housing stock, type, year built, units in centers** | Housing Unit Inventory (`gis.utah.gov/products/sgid/planning/housing-unit-inventory/`; service `HousingUnitInventory/FeatureServer/0`) | Parcel | By county, Jan 2020 to Dec 2025 | Feature service, Open SGID | "Best effort"; no licence; Box Elder, Tooele, Morgan partial | V |
| **Housing built recently** | Census Building Permits Survey (`www2.census.gov/econ/bps/`) | Place, county | 2025 | Text files | | V |
| **Place population estimates** | Gardner Utah Population Committee sub-county dataset (CSV on `gardner.utah.edu/demographics/data-downloads/`) | Place (with Census place ID) | 2025 | CSV | | V |
| **County projections** | Gardner state and county projections 2025 to 2065 (Excel on the same page) | County | Nov 2025 | Excel | **No city projections found** | V |
| **City and area projections** | WFRC/MAG projections by traffic zone, RTP 2023 (`Population_Projections_TAZ_RTP_2023` and sibling layers for households and jobs); RTP 2027 layers (`TAZ_RTP27_gdb`) | Traffic zone with a city field | RTP 2023 to 2050 | Feature service | Summing zones to cities needs a documented method; RTP 2027 may be draft | V (status U) |
| **Parks, trails, trailheads, bikeways** | UGRC local parks, trails and pathways, trailheads, bikeways | Polygon, line, point | Monthly | Feature services | | V |
| **Broadband** | UGRC broadband service areas; FCC National Broadband Map | Hex; location | Monthly; semiannual | Feature service; download | FCC site blocked automated checks | V / U |
| **Business dynamics (net jobs, entry, exit, firm age)** | Census BDS API (`api.census.gov/data/timeseries/bds`) | County | 2023 | API, **free key** | County only | V |
| **County GDP and industry share** | BEA Regional API (`apps.bea.gov/api/`) | County | 2024 | API, **free key** | The jobs series the workbook used is cancelled | V |
| **EDA and federal awards** | USAspending API (`api.usaspending.gov`, award search by agency and place) | Award; county of place of performance | Daily | REST, no key | Multi-county awards go to one place | V |
| **Establishments, employment, wages by industry** | BLS QCEW | County | Quarterly | CSV, no key | Already in the app | V |
| **Labor force subgroups, Gini, part-time, STEM, attainment by race** | Census ACS (tables B23008, B17005, C18120, B19083, B23022, C24010, C15002) | Place, county, tract | 2024 | API (key) | Small-place reliability | V |
| **Visitor spending** | Gardner County Tourism Dashboard | County | Annual | Dashboard only, no bulk file | Manual | V page / U contents |

## 2. Already in the app

ACS 5-year (50 tables, 2009 to 2024), Census population estimates, LEHD LODES, BLS QCEW.

## 3. Not usable

- **CoStar office and industrial square feet, Esri consumer and market data:** proprietary.
- **HUD Location Affordability Index** (2012 to 2016 inputs) and **EPA Smart Location Database** (2021): frozen or ageing.
- **BEA CAEMP25 jobs series:** cancelled.
- **BLS establishment survival:** state level only (site blocked automated checks).

## 4. Four things to know before building

1. **City projections come from WFRC/MAG zone data, not Gardner.** Gardner publishes county projections and place estimates only.
2. **A name-to-Census-ID crosswalk is required first.** WFRC's indicator layers join by place name.
3. **Terms are unstated** for the WFRC indicator services, the Housing Unit Inventory and UTA data. Confirm public reuse with each owner.
4. **Coverage is thinnest in Tooele, Morgan and Box Elder**: three of the six target counties.
