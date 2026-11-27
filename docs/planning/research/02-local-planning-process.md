# 02 — How Wasatch Front cities and counties plan, and the data each step needs

Research note for the Community Profiles redesign. Compiled 2026-11-26.
Anything marked **[unverified]** could not be confirmed against a primary source. Bill numbers and section numbers below were read from enrolled bill text unless marked otherwise.

> **Heads-up on citations.** The Legislature recodified the land use code in the 2025 First Special Session. Municipal sections moved from Title 10 Ch. 9a to **Ch. 10-20** (land use) and **Ch. 10-21** (housing). County sections moved from 17-27a to **Ch. 17-79** (land use) and **Ch. 17-80** (housing). Plans written before 2026 cite the old numbers. A profile tool should cite both.
> - Crosswalk: 10-9a-403 → **10-20-404**; 10-9a-403.1 (station area plans) → **10-21-203**; 10-9a-408 (MIH report) → **10-21-202**; the MIH strategies menu is cited as **10-21-201(3)(a)(iii)**. Sources: https://le.utah.gov/lrgc/Recodification/Chapter_10_9a_Crosswalk.pdf and https://le.utah.gov/Session/2026/bills/enrolled/HB0436.pdf
> - Counties: general plan in 17-79-401/403; MIH element in 17-80-201; MIH report in 17-80-202. Sources: https://le.utah.gov/xcode/Title17/Chapter79/C17-79-P4_2025110620251206.pdf and HB 436 (above).

---

## 1. Statutory requirements and the data they imply

### 1.1 Key points
- **Required general plan elements** (municipal 10-20-404, formerly 10-9a-403(2)(a), text as of HB 37 (2025)): https://le.utah.gov/Session/2025/bills/enrolled/HB0037.pdf
  - **Land use.** Must include "a statement of the projections for and standards of population density and building intensity". Except in 5th-class cities and towns, it must be integrated with the water element and account for "the effect of land use categories and land uses on water demand".
  - **Transportation and traffic circulation.** Must address development around major transit investment corridors, "correlate[] with the population projections, the employment projections, and the proposed land use element", and "consider and coordinate with the regional transportation plan developed by the… metropolitan planning organization". For Wasatch Front cities that MPO is WFRC.
  - **Moderate income housing (MIH).** Must "provide[] a realistic opportunity to meet the need for additional moderate income housing within the municipality during the next five years". Specified municipalities must include "an analysis of how the municipality will provide a realistic opportunity for the development of moderate income housing within the next five years", plus an implementation plan with a "five-year timeline" and "specific measures and benchmarks".
  - **Water use and preservation.** Required except in 5th-class cities and towns. It must cover the effect of development patterns on water demand and infrastructure, and ways to reduce per-capita consumption in new and existing development. It must consider Division of Water Resources regional conservation goals and the Great Salt Lake.
- **MIH strategy menu** (HB 37, 2025): lettered strategies (A)–(CC). Examples: (A) rezone for density; (E) ADUs; (F)/(G) density near transit, commercial and employment centers; (H) reduced parking; (U) adopt a station area plan; (V) middle housing; (X) HTRZ; (Y) home ownership promotion zone; (Z) first home investment zone; (AA) Utah Homes Investment Program project; (BB)/(CC) affordable home-ownership density bonus. https://le.utah.gov/Session/2025/bills/enrolled/HB0037.pdf
  - Cities without a fixed-guideway station need ≥3 strategies, or 1 of (X)–(CC).
  - Cities with a station need ≥5 strategies including (U) and (G) or (H), or the combination (U) + one of (X)–(CC) + one other.
  - Priority consideration for UDOT/TIF funds requires 5 strategies, or 6 with a station.
- **"Specified municipality"** = cities of the 1st–4th class, plus 5th-class cities of 5,000+ in 1st–3rd class counties. https://le.utah.gov/xcode/Title10/Chapter9A/C10-9a-S408_2024050120240501.pdf
- **Annual MIH progress report** is due to DWS Housing & Community Development (HCD) by **August 1**. The 2024–25 text (10-9a-408(3)(b)) requires:
  - actions taken in the past 12 months;
  - land use regulations and decisions, and how they support the strategies;
  - barriers;
  - ADUs permitted or licensed to rent;
  - units entitled but not yet permitted;
  - zoning shapefiles or links;
  - market response, "including the number of entitled moderate income housing units";
  - recommendations to the state.

  Penalties: loss of TIF/TTIF funds, plus fees of $250/day (2024) and $500/day in a consecutive year (2025). HCD forwards each report to UDOT, GOPB, the AOG and **the MPO**. https://le.utah.gov/xcode/Title10/Chapter9A/C10-9a-S408_2024050120240501.pdf
- **HB 436 (2026), "Moderate Income Housing Infrastructure Amendments"** (Gricius): https://le.utah.gov/Session/2026/bills/enrolled/HB0436.pdf
  - Reporting year 2026 is largely paused: cities that complied in 2025 are deemed compliant. They must still report **residential certificates of occupancy issued in the prior 12 months** by July 1, 2026.
  - New permanent report fields: (vi) "number of new residential dwelling units, as measured by… certificates of occupancy" and (vii) "the estimated percent change of total residential dwelling units", computed against "the number of housing units that existed… before… the previous 12-month period".
  - A new priority tier for transportation projects applies if that growth is **≥2.5%**.
  - **This creates a direct need for an authoritative baseline housing-unit count per city.**
- **Earlier bills:**
  - HB 364 (2023, Housing Affordability Amendments) created the MIH report appeal board. With SB 174 (2023), it changed the report date and created noncompliance penalties. https://le.utah.gov/~2023/bills/hbillenr/HB0364.pdf ; ULCT summary: https://www.ulct.utah.gov/wp-content/uploads/2025/01/Charting-Utahs-Growth-Legislation_FINAL_compressed.pdf . SB 174 details are **[unverified]** beyond the ULCT summary.
  - HB 465 (2024) created the initial report / subsequent progress report structure. https://le.utah.gov/~2024/bills/hbillenr/HB0465.pdf
  - HB 37 (2025) added strategies (AA)–(CC) and density bonuses. It also directed GOPB to write a state housing plan by Dec 31, 2025; that plan is the Utah Housing Strategic Plan: https://governor.utah.gov/wp-content/uploads/2025_12FinalUtahHousingStrategicPlan_web.pdf.pdf
  - The bill numbers the brief suggested ("HB 364? SB 168?") were checked. HB 364 (2023) is real and relevant. **SB 168 could not be tied to a housing or MIH change [unverified].**
- **Station area plans** (HB 462, 2022; now 10-21-203). Required for fixed-guideway stations (rail and BRT) and certified by the MPO, which is WFRC for Weber, Davis and Salt Lake. The WFRC checklist requires:
  - a statement for each of four objectives: housing availability and affordability including MIH; sustainable environmental conditions; access to opportunities; transportation choices;
  - a station-area vision describing development "opportunities" and "constraints… under existing conditions";
  - a map of at least ½ mile around rail or ¼ mile around BRT;
  - a 5-year implementation plan;
  - stakeholder documentation.

  WFRC already supplies an SAP map, an Access to Opportunities map, the RTP, HTRZ and GFLU layers. https://wfrc.utah.gov/Programs/Station%20Area%20Planning%20Certification%20and%20Technical%20Assistance/SAP%20Certification%20Requirements%20Checklist.pdf ; https://wfrc.utah.gov/funding/station-area-planning/ . The statutory adoption deadline (often cited as Dec 31, 2025 for existing stations) is **[unverified]**. WFRC says cities "should monitor their statutory requirements".
- **Water element.** SB 110 (2022) is the bill commonly cited; the bill number is **[unverified]** here. The element content is confirmed in HB 37's text of 10-9a-403(2)(f). County code required counties to adopt the element "on or before December 31, 2025" (https://le.utah.gov/xcode/Title17/Chapter79/C17-79-P4_2025110620251206.pdf). The same date for municipalities is **[unverified]**.

### Table A. Requirement → data needed → candidate public source

| Requirement (current cite) | Data the plan or report must contain or imply | Candidate public source |
|---|---|---|
| Land use element: population density and building intensity projections (10-20-404) | Population and household projections; housing units by type; land area and acreage by use; density | WFRC TAZ / "city area" forecasts (https://wfrc.utah.gov/wftdm-docs/v9x/v900/whats-new/3-sedata.html); Gardner county projections; parcel / assessor land use; ACS DP04 |
| Land use element: water demand (non-5th-class cities) | Water use per capita by land use; growth in units | DWR regional conservation goals and Open Water Data (via https://luau.utah.gov/toolkits-and-data/); Envision Utah "Rules of Thumb" |
| Transportation element: correlate with population and employment projections and the RTP | Population and jobs forecasts; commute flows (in, out, internal); mode share; transit access; RTP projects | WFRC forecasts and RTP; LEHD LODES/OnTheMap; ACS commuting (B08301, B08303); UTA open data |
| MIH element: 5-year need, "realistic opportunity" analysis | Households by income tier (≤30/50/80% AMI) and tenure; cost burden; affordable rental gap; 5-year projected need; HUD AMI and income limits; home value and rent distributions | Gardner/DWS Utah Housing Affordability Dashboard (gap and 5-year projection for places >5,000; https://gardner.utah.edu/affordable-housing-dashboard); HUD CHAS; ACS B25063/B25075/B25106/B19001; HUD income limits |
| MIH strategies menu and implementation plan | Which strategies exist locally (station present? HTRZ? ADU rules?); benchmarks | City ordinances; WFRC HTRZ and SAP maps; prior MIH reports posted by HCD |
| Annual MIH progress report (10-21-202) | ADU permits and rental licences; entitled-not-permitted units; **certificates of occupancy**; **% change in total dwelling units vs. prior-year stock**; zoning shapefiles; entitled MIH units | City permit systems (local only); Gardner/Ivory-Boyer construction database (permits); Census housing-unit estimates / ACS B25001 / UGRC address points as a stock baseline |
| Station area plan (10-21-203) | Station-area (½ or ¼ mile) existing conditions: housing units, households, jobs, land use, opportunity / constraint sites, access to opportunity | WFRC SAP map, Access to Opportunities, GFLU; block-level Census; LODES at block level; parcels |
| Water use and preservation element | Per-capita use; landscaping and turf; projected demand from growth | DWR; local water system master plans; WFRC growth forecasts |
| County general plan (17-79-403) + MIH (17-80-201/202) | Same as above, for the unincorporated area | Same sources, but needs **unincorporated-area** tabulation |

---

## 2. Sampled Wasatch Front plans

Eight documents were read in full text. Two plans from the brief's list were swapped out because they could not be retrieved online: Bountiful's MIH links now redirect to bountiful.gov's homepage, and Layton's element PDF could not be found. Kaysville and Clearfield were used instead.

### Table B. Plans → indicators → sources → comparisons

| Plan (year, link) | Prepared by | Indicators shown | Sources cited | Comparisons | 5-yr need method |
|---|---|---|---|---|---|
| **West Valley City** 2022 MIH Plan, in council packet https://www.utah.gov/pmn/files/890653.pdf (2025 update adopted June 2025, text not retrieved) | City staff | AMI tiers 30/50/80%; affordable share of rental and owner units by tier; tenure; units in structure; LIHTC units; residential zoning acreage; special-needs housing | ACS 2016–20 (B25063, B25075, B25024, DP04, B19001, B19113); HUD MFI; Utah Housing Corp; city zoning | All Salt Lake County cities and the county | None. Argues WVC already exceeds its "fair share" |
| **Herriman** MIH Plan 2019, amended 2022 https://www.herriman.gov/uploads/files/5826/Herriman-Moderate-Income-Housing-Plan-2022-2.pdf | Not named. Tables credited "ZPFI" (Zions Public Finance), so ZPFI as preparer is inferred **[unverified]** | Population 2000–2017 plus staff projections to 2040; median age; household size; units by type; assessed values; affordable price at 4/5/6% interest; rents at named complexes; surplus/shortage at 50/80% AMI | HUD AMI; ZPFI; SL County 2018 parcels; ACS 2017; Census 2000/2010; city permits | SL County; "surrounding cities"; nation | Current surplus + annual need → 625 units by 2024; approved pipeline |
| **Salt Lake City** Housing SLC 2023–2027 + 2022 Housing Needs Analysis https://www.slc.gov/can/wp-content/uploads/sites/8/2023/05/Housing-SLC-Plan_Final-with-Appendices.pdf | City Housing Stability Division. Engagement consultant not named | Population growth (tract maps); race; age; household type; tenure; units in structure; age of stock; permits; income vs. rent vs. value trends; rental gap by AMI; cost burden; vacancy; jobs held by in-commuters; work from home | Census 2000/10/20; ACS 1-yr and 5-yr; HUD CHAS 2015–19; HUD income limits; Redfin; FRED; CBRE; Gardner; city permits | County; state; peer metros (Boise, Denver, Portland, Sacramento, Albuquerque, Las Vegas, Reno) | Trend growth (0.60%/yr) ÷ ~2 persons per household → ~3,000 units |
| **South Salt Lake** MIH Plan & Needs Assessment 2023 https://sslc.gov/DocumentCenter/View/1996/2023-SSL-Housing-Needs-Assessment | James Wood (independent consultant, former Gardner/BEBR) | Households by AMI and tenure 2010 vs. 2021; inventory by type, value and age; new construction; sale prices; rents and vacancy; employment by sector; commuting; cost burden; LIHTC; NOAH | ACS 2021; Census 2020; SL County Assessor; Gardner construction database; UtahRealEstate (MLS); CBRE; DWS; OnTheMap; Utah Housing Corp; CHAS; **WFRC projections** | All 16 SL County cities (rank tables) and the county | Low / medium (WFRC 2.2%) / high household growth → 883 / 1,335 / 1,758 units |
| **Ogden** General Plan Ch. 7 Housing (2002, amended 2020/2022) https://www.ogdencity.gov/DocumentCenter/View/24462/07-Housing-Element-amended-2022_PC_BR | Not named | Housing age; substandard units; tenure; vacancy; median value; units by type; residential acreage and density | **1990 Census only** for existing conditions | Weber County; state; nation | None |
| **Clearfield** General Plan 2021 (Housing, Economic Dev.) https://www.utah.gov/pmn/files/752061.pdf | VODA + Zions Public Finance + Fehr & Peers (from acknowledgments via search, not the PDF) **[partly unverified]** | Housing mix; household size; tenure; value and projected value; H+T cost share; median age; job density; **taxable sales per capita**; retail space per capita; property tax by land use | ACS 2019; Gardner; Esri; Davis County assessor; MLS sample; CNT H+T; **Utah State Tax Commission**; ZPFI analysis | Davis and Weber counties; state; Layton, Syracuse, Clinton | MIH appendix not reviewed |
| **Kaysville** General Plan 2022 https://www.kaysville.gov/Archive.aspx?ADID=618 | Landmark Design (lead), Lewis Young Robertson & Burningham (housing and economics), Y2 Analytics (survey), others. **Funded partly by WFRC** | Population 2010–19 and 2050 projection; age; household size; income; units, tenure, type and age; permits 2011–20; **rental gap ≤30/50/80% HAMFI**; cost burden; rents; taxable sales 2010–19 and leakage; vacant land vs. zoning; jobs 2019–2050 | ACS 2015–19; Census estimates; DWS + HUD CHAS; Gardner; HUD FMR; city permits (taxable-sales source not stated) | Davis County; state; nation; peers by sales: Clearfield, Syracuse, South Ogden, Farmington, Roy | CHAS gap grown by bracket rates → 5- and 10-yr demand |
| **Tooele City** MIH Plan 2022 rev. 2023 https://files.tooelecity.gov/Document%20Center/Service/Resource/Moderate%20Income%20Housing%20Plan/Tooele%20City%20Moderate%20Income%20Housing%20Plan%202022%20Revised%20February%202023.pdf | City Community Development (in-house) | Out-commute ratio; permits by type; AMI; CHAS cost burden 30–100% HAMFI; units, tenure, type; household size; sale prices; special-needs groups; assisted inventory; high/med/low projections | ACS 2012–16; CHAS 2015; UtahRealEstate (2017); GOPB projections; 2018 county needs assessment; state **Utah Affordable Housing Forecast Tool** | Tooele County; Stansbury Park; Grantsville; SL County | State forecast tool, by AMI band |

### Patterns across the eight plans
- **The core table is the same everywhere.** Every plan has HUD AMI tiers (30/50/80%), ACS rent and value distributions against affordable thresholds, tenure, units in structure, household size, and LIHTC inventory. It is the same "data point → source" table the state's own General Plan Writing Guide prescribes: population (DP05), households and size (S1101), age (S0101), education (S1501), income (S1901, B19301), units and tenure (QT-H1). https://luau.utah.gov/wp-content/uploads/General-Plan-Writing-Guide-3-2023-Update-WEB.pdf
- **Comparisons are almost always county + state, plus a self-chosen set of neighbour cities.** SSL and WVC rank against every city in Salt Lake County. Peer sets differ from plan to plan and are hand-built.
- **Data goes stale and is rarely refreshed.**
  - Ogden's housing chapter (amended 2022) still runs on the 1990 Census.
  - Herriman's 2022 amendment kept 2017 ACS and 2018 parcels.
  - Tooele's 2023 revision uses ACS 2012–16 and CHAS 2015.
  - WVC's 2025 update was driven mainly by new Census data.

  Plans are amended for strategies; the numbers age in place.
- **The 5-year need method varies by city:** none (WVC, Ogden); trend ÷ household size (SLC); CHAS gap growth (Kaysville); the state forecast tool (Tooele); WFRC household-growth scenarios (SSL). Only SSL used WFRC forecasts.
- **Consultants layer on top of each other.** Kaysville used five firms. Clearfield used VODA, ZPFI and Fehr & Peers. Consultants add proprietary-looking metrics (ZPFI affordability index, LYRB sales leakage) built on public data: Tax Commission taxable sales, ACS, CHAS. Commercial feeds (Esri, CBRE, MLS) appear only in the richer studies. None of the eight used Placer.ai, CoStar or the Ivory-Boyer database by name. SSL used the Gardner construction database.
- **Jobs and commuting are the weakest area.** Only SLC, SSL, Clearfield, Kaysville and Tooele have any, and only SSL uses LEHD/OnTheMap.
- **Budget scale.** Provo's 2020 general plan RFP, a city outside the WFRC area, budgeted $150,000 and planned roughly 15 months from selection to adoption. https://www.planning.org/consultants/rfp/9203244

---

## 3. Resources Utah planners are pointed to today

| Resource | What it offers | Link |
|---|---|---|
| Land Use Academy of Utah (LUAU), run from the Office of the Property Rights Ombudsman (Dept. of Commerce) since late 2023 | General Plan Intro Guide and Writing Guide (2023 updates), deskbook, trainings, "Toolkits & Data by Topic" | https://luau.utah.gov/toolkits-and-data/ ; https://commerce.utah.gov/propertyrights/find-the-law/land-use-academy-of-utah/ |
| LUAU data list | Housing: Missing Middle toolkit, ULCT MIH resources. Demographics: **GOEO Community Data Profiles (29 counties)**, Envision Utah Rules of Thumb. Economy: GOPB Economic Indicator Dashboard, **Gardner Construction Database**. Water: DWR element support. Transportation: UTA open data | https://luau.utah.gov/toolkits-and-data/ |
| DWS Housing & Community Development | MIH element writing guide, model resolution, reporting portal and FAQ (FAQ points to the Gardner dashboard). Site returned errors during research **[partly unverified]** | https://jobs.utah.gov/housing/affordable/moderate/ |
| Kem C. Gardner Policy Institute + DWS: Utah Housing Affordability Dashboard (built under HB 462) | Renter shortage of affordable or available units; **5-year projections for municipalities >5,000**; purchase affordability by income; deed-restricted stock. Exact AMI bands **[unverified]** | https://gardner.utah.edu/affordable-housing-dashboard |
| Gardner Institute (other) | State and county projections; construction / permits database; city data books (SLC Data Book cited by SLC) | https://gardner.utah.edu |
| ULCT | MIH bill summaries, land use training handbook, legislative recaps | https://www.ulct.utah.gov/wp-content/uploads/2025/04/2025-Session-Recap.pdf |
| GOPB | State Housing Strategic Plan (Dec 2025); planning and coordination resources | https://governor.utah.gov/wp-content/uploads/2025_12FinalUtahHousingStrategicPlan_web.pdf.pdf ; https://gopb.utah.gov/planningandcoordination |
| Envision Utah | Development Rules of Thumb (fiscal, water, crime effects of land use); Local Gov. Economic Development Toolbox | via https://luau.utah.gov/toolkits-and-data/ |
| WFRC | SAP technical assistance and certification; Access to Opportunities; GFLU; HTRZ; RTP; TAZ / city-area forecasts ("starting point" for city-level use, not official city projections) | https://wfrc.utah.gov/funding/station-area-planning/ ; https://old.wfrc.org/?p=523 |
| State Affordable Housing Strategies Guide (2020) | Tools used by Utah's 10 largest cities | https://luau.utah.gov/wp-content/uploads/Affordable-Housing-Strategies-Guide-2020.pdf |

**Gap:** no single resource gives a city its full existing-conditions table (demographics + housing + AMI gap + jobs/commute + taxable sales + forecast) with county, region and peer comparisons, for the current vintage, citable in one place. The "Utah Housing Gap tools" named in the brief could not be identified as a distinct product **[unverified]**.

---

## 4. Planning process timeline and data products per step

The steps are synthesised from the Writing Guide's "steps taken to update the plan" section, the Provo RFP and the sampled plans.

| Step | Typical duration | Who uses the data | Data products needed |
|---|---|---|---|
| 1. Kickoff / scoping / RFP | 1–3 months | Staff, council | One-page "state of the city" snapshot; what changed since last plan; statutory checklist (which elements, specified-municipality status, station present?) |
| 2. Existing conditions | 2–4 months (largest consultant data effort) | Consultant, staff, planning commission | Full indicator tables with trends (2010→latest), county / region / peer comparisons, maps (tracts, station areas), AMI gap, jobs and commute, taxable sales, forecasts; **downloadable tables and charts with citations** |
| 3. Engagement / visioning | 2–6 months, overlapping | Public, open houses, surveys | Plain-language fact sheet / poster; "did you know" comparisons; age and household change; commute map; printable 1-pagers in English and Spanish **[recommendation]** |
| 4. Alternatives / scenarios | 1–3 months | Commission, council | Forecast baseline (WFRC/Gardner) vs. scenarios; housing need by AMI under growth rates (like SSL's low / med / high); jobs-housing balance; water demand per unit type |
| 5. Draft & adoption | 2–3 months; public hearing before planning commission, then council | Commission, council | Final figures frozen to a vintage, with a citable data appendix |
| 6. Annual reporting & implementation | Every year (MIH report due Aug 1; HB 436 adds CO and % stock change) | Staff → HCD (copied to WFRC), council | Baseline housing-unit count; permits and COs; % growth vs. 2.5% threshold; ADU counts; progress-vs-benchmark charts; SAP area updates |
| 7. Re-use between updates | Ongoing | Grants, HTRZ / CRA proposals, economic development, budget, impact fee studies | Same indicators, refreshed; peer comparisons for grant narratives |

---

## (c) The planner's job-to-be-done list
Ranked by how often the task comes up; the top items are annual or ad-hoc, the bottom ones once per plan cycle.

1. **Pull a current baseline housing-unit count and annual growth %** for the MIH report. Annual, and newly required by HB 436's 2.5% test.
2. **Answer ad-hoc council, press or grant questions**: "How does our median income, rent or age compare with the county and our neighbours?" Weekly to monthly.
3. **Copy a citable chart or table** into staff reports, grant applications, HTRZ / CRA / SAP documents. Monthly.
4. **Refresh the MIH "existing conditions" numbers** (AMI tiers, rent and value distribution vs. affordability, tenure, cost burden, LIHTC) when amending the MIH element. Every 1–5 years; today often skipped, so numbers go stale.
5. **Estimate 5-year moderate-income housing need** with a defensible, consistent method using WFRC/Gardner growth. Each MIH update.
6. **Build peer and county comparison tables** (rank among county cities). Each plan or study.
7. **Station-area existing conditions** (½ / ¼ mile): units, households, jobs, land use, access to opportunity. Each SAP.
8. **Jobs and commuting profile** (in-, out- and internal commuters, industries, jobs-housing balance) for transportation, economic development and SAP objectives. Each plan.
9. **Taxable sales trend and per-capita / leakage vs. peers.** Economic development strategies and budget.
10. **Population, household and job forecasts at city level**, correlated with the transportation element and RTP as statute requires. Each general plan.
11. **Produce a public fact sheet / open-house poster.** Each engagement round.
12. **County staff: same profile for unincorporated areas** (county MIH via 17-80). Each county plan.

---

## (d) Implications for Community Profiles

1. **Organise by planning task, not by Census topic.** Add top-level views like "MIH element", "MIH annual report", "Station area", "Transportation element", "Economic development" and "Fact sheet". Each view bundles the indicators the statute and the sampled plans actually use (Tables A and B).
2. **Ship an "MIH existing conditions" pack.** It should include AMI tiers at 30/50/80% (HUD county limits); households by income × tenure (CHAS); ACS rent (B25063) and value (B25075) against affordable thresholds; cost burden; units in structure; tenure; LIHTC / deed-restricted units. Every sampled MIH plan rebuilt this by hand.
3. **Provide a defensible 5-year need number with method shown.** Link to or embed the Gardner/DWS dashboard gap and projection. Offer WFRC-forecast-based low / medium / high household-growth scenarios, like SSL's method, so cities stop inventing methods.
4. **Publish the HB 436 baseline.** Give an official prior-year total housing-unit count per city (and per county unincorporated area) so cities can compute "% change from certificates of occupancy". Flag the 2.5% threshold, and show permits trend from the Gardner construction database.
5. **Make comparisons first-class.** Default to city vs. county vs. WFRC region vs. state. Add **rank among all cities in the county** (the WVC/SSL pattern) and a user-chosen **peer set** saved in the URL.
6. **Show trends, not snapshots.** Plans want 2010→2020→latest lines. Show the data vintage on every figure so staleness is visible.
7. **Make one-click export a core feature.** PNG/SVG charts, CSV tables and a **pre-written citation line** (e.g., "ACS 2019–2023 5-yr, Table B25063, via WFRC Community Profiles, accessed …"). Copying into staff reports is the most frequent job.
8. **Add a printable fact sheet / poster mode** for open houses. Plain language, few numbers, comparisons, a map; Spanish option **[recommendation]**.
9. **Strengthen jobs and commuting.** Use LEHD in/out/internal flows, industries and jobs-housing ratio. Few plans have it, statute ties the transportation element to employment projections, and WFRC owns this expertise.
10. **Surface WFRC forecasts at city level** for population, households and jobs, with the "city area ≠ official city projection" caveat. Statute requires the transportation element to correlate with projections and coordinate with the RTP. Only 1 of 8 plans used WFRC forecasts.
11. **Add station-area geography.** Profile any ½ / ¼ mile station buffer using block-level Census, LODES and parcels. Link the four SAP objectives to indicators (housing, access to opportunity, transportation choice) to support WFRC's own certification work.
12. **Add an economic panel** with Utah State Tax Commission taxable sales: trend, per capita, peer comparison. It appears in every consultant economic chapter (Clearfield, Kaysville).
13. **Let counties profile unincorporated areas** as a geography. County MIH and general plans need it, and Census places alone don't cover it.
14. **Add a statute crosswalk panel** per city: specified-municipality status, fixed-guideway station present, required strategy count, last MIH report link (HCD posts them), SAP certification status. Cite both old (10-9a) and new (10-20/10-21; 17-79/17-80) section numbers.
15. **Position the tool as the "Data Point Source" table the state guide already asks for.** Mirror the General Plan Writing Guide's indicator list so a small city with no consultant budget (e.g., Tooele's in-house plan) can build a compliant existing-conditions chapter from the tool alone. That reduces the consultant hours spent compiling data, which WFRC currently helps fund (as in Kaysville).
