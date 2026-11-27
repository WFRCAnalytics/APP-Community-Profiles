# 04 — Peer community profile tools

Research date: 2026-11-26. Scope: regional, MPO and state community profile tools, plus one commercial benchmark, read for what makes a profile useful for **planning and economic development decisions**. Mountainland AOG, Draper (Esri) and WFRC's Wasatch Choice indicators are covered in `../case-studies/` and are left out here.

**Method and limits.** Claims are cited. Where the live app could not be loaded (JavaScript-only dashboards, 403s), I relied on the agency's own documentation or a sample PDF and say so. **[unverified]** marks anything I could not confirm from a primary source. Sample PDFs read in full: SCAG Inglewood 2019 Local Profile, SCAG San Dimas 2022 SoCal Atlas summary, CMAP Evanston 2026 Snapshot, MAPC DataCommon presentation (May 2026), Met Council "Modernizing Community Profiles" item (May 2026).

---

## 1. Tools reviewed (the strongest nine)

| # | Tool | Owner | Primary users |
|---|---|---|---|
| 1 | Local Profiles, Pre-certified Local Housing Data, SoCal Atlas | SCAG (Los Angeles MPO) | Member jurisdictions and legislative delegations |
| 2 | Community Data Snapshots | CMAP (Chicago MPO) | Local staff and leaders, nonprofits, residents |
| 3 | DataCommon Community Profiles | MAPC (Boston RPA) | Planners, municipal officials, journalists |
| 4 | Community Profiles and Community Pages | Metropolitan Council (Twin Cities MPO) | City and township planners (comprehensive plans) |
| 5 | Community Profiles and Regional Centers Profiles | PSRC (Seattle MPO) | Jurisdictions, center planning |
| 6 | Economic Profile System (EPS) | Headwaters Economics (nonprofit) | Economic developers, grant writers, federal land managers |
| 7 | Measuring Distress (StatsAmerica) | Indiana University / EDA | EDA grant applicants |
| 8 | Local Insights county snapshots | Utah DWS | Utah county economic development |
| 9 | Community Analyst / Business Analyst | Esri (commercial benchmark) | Site selection, economic development |

Also checked and judged weaker or not verifiable: DRCOG profiles (an ACS profile section on [data.drcog.org](https://data.drcog.org/); the catalog itself is raw open data per [DRCOG](https://drcog.org/news/browse-regional-data-catalog-stay-informed-about-your-community)); MAG Community Data Explorer (charts of ACS and decennial data per member agency, [azmag.gov](https://azmag.gov/Programs/Maps-and-Data/Community-Profiles), page returned 403); SANDAG Data Surfer (it consolidated four older sites and offered PDF/PNG/SVG export and an API, but SANDAG data now appears to live on its Open Data Portal: [North Coast Current](https://www.northcoastcurrent.com/?p=23393), [CA DOF deck](https://dof.ca.gov/media/docs/forecasting/Demographics/california-state-data-center-network/SANDAG_Data_Resources.pdf)); ARC Neighborhood Nexus and 33n (profiles plus a narrative data blog, [ARC](https://33n.atlantaregional.com/about-33n)); Kem C. Gardner Policy Institute (only **county** demographic profiles for 2010–2019 plus a county tourism dashboard; no city profiles found, [Gardner](https://gardner.utah.edu/wp-content/uploads/Demographic-County-Profiles-2010-2019.pdf)); Census My Community Explorer (map-based, built around disaster resilience, [Census](https://census.gov/newsroom/press-releases/2022/my-community-explorer-tool.html)). I could not find an H-GAC jurisdiction profile product to verify.

---

## 2. Tool-by-tool

### 2.1 SCAG — Local Profiles, Pre-certified Housing Data, SoCal Atlas
- **URLs:** e.g. [Inglewood 2019 Local Profile](https://scag.ca.gov/sites/default/files/2024-05/inglewood_localprofile.pdf); [Local Housing Data](https://gisdata.scag.ca.gov/local-housing-data); [San Dimas 2022 SoCal Atlas summary](https://scag.ca.gov/sites/default/files/2024-05/san-dimas-atlas.pdf).
- **History and audience:** Started in 2008 "through extensive input from member jurisdictions", first released at the 2009 General Assembly, and updated every two years. The report is framed as "a SCAG member benefit". Primary users are "member jurisdictions and state and federal legislative delegates" (Inglewood PDF pp. 1–2).
- **Structure:** Introduction, then a one-page **Statistical Summary**, then Population, Households, Housing, Transportation, Active Transportation, Employment, Retail Sales, Education, Public Health, Regional Highlights, Data Sources and Methodology (50 pages).
- **First screen:** About 20 rows (population, density, median age, race/ethnicity, households, median household income, homeownership, median home sale price and one-year change, drive-alone share, commute time, jobs and one-year job change, average salary per job, K-12 enrollment). Each row shows **City | County | City relative to County | Region**. The "relative" column gives a difference, or the city's share of the county in brackets (p. 3).
- **Change and narrative:** Every chart covers 2000 to the present and sits beside **auto-templated bullet sentences**, e.g. "the city's population growth rate of 0.9 percent was lower than the Los Angeles County rate of 8 percent" (p. 4). The introduction lists the questions the report answers, such as "Has the local jurisdiction been growing faster or slower than the county or regional average?" (p. 1).
- **Links to plans and funding:** Stated uses are "community planning and outreach, economic development, visioning initiatives, grant application support, performance monitoring" (p. 2). The 2022 SoCal Atlas summary puts the city's **6th-cycle RHNA allocation by income band** on the housing page (San Dimas p. 7). Most significant: HCD **pre-certified** SCAG's per-jurisdiction housing data packet. HCD wrote that the data "will not be subject to further HCD review as part of the Housing Element update process" ([HCD letter](https://ftip.scag.ca.gov/sites/default/files/2024-05/hcd_precertified_localhousingdata_letter082720.pdf)). A 2020 SCAG deck lists 34 figures and tables per jurisdiction ([SCAG](https://scag.ca.gov:443/sites/main/files/file-attachments/he082020_datatechnicalassistance.pdf), via search summary).
- **Adoption evidence:** The pre-certification is the evidence: every 6th-cycle housing element in the region could use the packet as-is. I did not find a count of how many housing elements cited it **[unverified]**.
- **Weaknesses:** Long static PDFs on a two-year cycle (the newest Local Profiles I found are 2019). Little MOE treatment; the methodology does not discuss ACS margins of error (text search of the Inglewood PDF). Mixes ACS with proprietary Nielsen and Esri estimates.

### 2.2 CMAP — Community Data Snapshots
- **URL:** [cmap.illinois.gov/data/community-snapshots](https://www.cmap.illinois.gov/data/community-snapshots). Covers 7 counties, 284 municipalities and 77 Chicago community areas, updated every year (usually July).
- **Audience:** "local government staff and leaders… academics, nonprofits, and community members" ([CMAP news](https://cmap.illinois.gov/news-updates/new-community-data-snapshots-help-communities-track-progress-and-plan-for-the-future/)).
- **Structure (Evanston, June 2026, 20 pp.):** user notes (MOE, regional values, medians); Population and Households; Housing; Transportation (including **annual VMT per household**); Employment (including **job change over 10 and 20 years** and residents' and workers' commute ties); **General Land Use** from CMAP's land use inventory; **Retail sales and Equalized Assessed Value**; a "Change Over Time" section; and water supply ([Evanston PDF](https://cmap.illinois.gov/download/6497/)).
- **Comparisons:** Every table has **three columns: Place | County | CMAP Region**, with count and percent.
- **Change over time:** 16 indicators compared with data at least 10 years older, using non-overlapping periods (2000 Census, 2010–14 ACS, current 5-year ACS) ([CMAP news](https://cmap.illinois.gov/news-updates/new-community-data-snapshots-help-communities-track-progress-and-plan-for-the-future/); Evanston p. 13).
- **Exports:** PDF per place, an ArcGIS dashboard, current **and historical** tables on the [Data Hub](https://datahub.cmap.illinois.gov/search?tags=community%2520data%2520snapshots), and a [**communications toolkit**](https://cmap.illinois.gov/data/community-data-snapshots/toolkit/): Canva templates, fill-in-the-blank newsletter text, and 8 social posts.
- **Reliability:** A standing note: "Exercise caution when using data from low-population communities, as the margins of error are often large compared to the estimates." Regional medians are re-derived from grouped distributions. Users are pointed to Census guidance against comparing overlapping 5-year periods (Evanston p. 2).
- **Weaknesses:** Tables rather than charts or interpretation; no MOE values printed; no rankings or peer groups; no link to plans or funding.

### 2.3 MAPC — DataCommon Community Profiles
- **URL:** [datacommon.mapc.org](https://datacommon.mapc.org/) (JavaScript app; could not render, so this section relies on MAPC documentation). Profiles for all 351 Massachusetts municipalities across demographics, economy, education, governance, environment, housing, public health and transportation ([MAPC](https://www.mapc.org/planning101/datacommon-2025-improvements/)).
- **Exports:** Every chart downloads as an image; one Excel workbook holds all of a profile's data; datasets export as Excel, JSON and GeoJSON; "Download filtered/crosstab data" (same source; [MAPC deck p. 9–10](https://www.mapc.org/wp-content/uploads/2026/06/Data-Common-Presentation.pdf)).
- **Users and research:** Planners, municipal officials and journalists. The September 2025 redesign was tested with focus groups and user testing. Every page has a data-request form and a feedback form ([MAPC](https://www.mapc.org/planning101/datacommon-2025-improvements/)).
- **Roadmap (May 2026):** "Data + viz organized by plans / plan type (i.e. HPP, OSRP, etc.)", links to municipal plans and MAPC projects, subregional profiles, and **municipal logins / muni-submitted content** ([deck p. 15](https://www.mapc.org/wp-content/uploads/2026/06/Data-Common-Presentation.pdf)). The stated goal is to "better support planners in their work, including plan production work" (p. 12).
- **Weaknesses:** The profile is largely a topic-tab data browser. The plan-type organization is still only planned. Documentation says nothing on MOE or comparisons **[unverified]**.

### 2.4 Metropolitan Council — Community Profiles and Community Pages
- **URL:** [Profile list](https://stats.metc.state.mn.us/profile/list.aspx); e.g. [Minneapolis](https://stats.metc.state.mn.us/profile/detail.aspx?c=02395345). Launched in 2010. A full redesign was announced in May 2026 ([Met Council item](https://metc2new.metctest.state.mn.us/Council-Meetings/Committees/Community-Development-Committee/2026/May-18,-2026/Modernizing-Community-Profiles.aspx)).
- **Structure:** Tabs for Overview (area, parks acreage, population, households, employment, council district), People, Economy and Jobs, Income and Poverty, Housing (including **new affordable units**, permits, existing home sales by price, cost burden), Commuting (top-10 workplaces and residences, commuteshed and laborshed), Land Use and Development (2016→2020 land use change, **development constraints** such as wetlands and floodplains, **2040 regional planned land use**, nonresidential permits), and Chart Exports.
- **Comparisons:** Most charts have an "add comparison" control: county, 7-county region, MSA, or **any other city or county**.
- **Forecasts:** Historic, current and **adopted Council forecasts** for population, households and jobs on the same chart.
- **Exports:** "Download chart data" per chart; JPEG, PNG or PDF via a chart-export tab, though "data sources are not included in saved images"; print view; copyable URL.
- **Plan link:** The separate Local Planning Handbook **Community Pages** show each community's adopted forecasts, its Thrive/Imagine 2050 **community designation** map, and its **system statement**, which is the regional requirement its comprehensive plan must address ([Met Council](https://metrocouncil.org/Handbook/Files/Resources/Fact-Sheet/GENERAL-INFORMATION/What-s-on-the-Community-Pages.aspx); [forecast-change process](https://handbook.metrocouncil.org/media/p3xjlge1/how-to-request-a-forecast-change.pdf)).
- **Weaknesses:** The Council itself calls the profiles "aged significantly". Profiles and Community Pages are separate sites. Chart images lose their sources. No narrative text.

### 2.5 PSRC — Community Profiles and Regional Centers Profiles
- **URLs:** [Community Profiles dashboard](https://psrcwa.shinyapps.io/community-profiles/) (Shiny app; not rendered) and the [announcement](https://www.psrc.org/node/10326) (403). Topics are people, households and housing, jobs and income, and transportation, built from ACS Data Profiles. Users can map measures and download per-place profiles (search summary of PSRC pages). PSRC flags ACS MOE for small geographies as a limitation (same source **[unverified on page]**).
- **Centers profiles:** One page per designated regional growth centre (30) and manufacturing/industrial centre (10), covering population, housing, **activity units per acre** and jobs. Charts compare **each centre against all regional growth centres and the region**, so jurisdictions can "compare a center with nearby or similar centers" ([PSRC](https://www.psrc.org/node/11216)).
- **Why it matters:** This is a profile for a **plan-defined geography** (the VISION 2050 centres framework), with a metric (activity units per acre) that comes from designation criteria. The article does not name VISION 2050 explicitly.

### 2.6 Headwaters Economics — Economic Profile System (EPS)
- **URL:** [About EPS](https://headwaterseconomics.org/tools/economic-profile-system/about-eps/). Free, with 17 (elsewhere 14) report types for places, counties, states and custom aggregations, using only federal data (BEA, BLS, Census and others).
- **Audience:** "researchers, instructors, economic developers, grant writers, elected officials, planners, federal agencies" ([Headwaters](https://headwaterseconomics.org/economic-development/socioeconomic-reports-for-every-county/)). Funded by BLM, USFS and USFWS (about page).
- **Comparisons:** "Add more places", custom aggregations, and a comparison geography (the U.S. in a sample report) (about page; [NRC sample](https://www.nrc.gov/docs/ML2115/ML21155A143.pdf), not loadable).
- **Reliability:** Computes MOEs for aggregations and proportions using Census methods; CVs at 90% confidence; estimates BLS-suppressed employment; a "data alert" when BEA series are frozen (about page).
- **Interpretation:** County profiles include "explanatory text, citations, and links to additional resources" (Headwaters page above). The per-page "What do we measure / Why is it important" study-guide format is from memory and **[unverified]**.
- **Exports:** Excel, PDF, Word, with a source citation on every page.
- **Strength:** Focuses on the economic structure behind headline numbers: non-labor income, industry mix, earnings versus jobs. **Weakness:** It is a report generator, not a place page. Dense.

### 2.7 StatsAmerica — Measuring Distress
- **URL:** [statsamerica.org/distress](https://www.statsamerica.org/distress/help.aspx). Calculates the indicators **EDA grant eligibility** depends on: 24-month unemployment (from summed counts), per capita money income (ACS) and per capita personal income (BEA). Each is expressed **as the threshold test itself**: percentage points above or below the U.S. rate, and income as a percent of the U.S. value. Users can combine counties, or tracts, into a custom region. Output is on screen plus CSV.
- **Why it matters:** This is the purest decision tool on the list. It answers one funding question in the funder's own units.

### 2.8 Utah DWS — Local Insights county snapshots
- **URL:** [jobs.utah.gov/wi/insights/county](https://jobs.utah.gov/wi/insights/county). Job counts by industry. Each county is set "in juxtaposition against the Utah and U.S. economies". There is a toggle between **numeric and percent change**, with the note that percent change makes small industries comparable with large ones. Annual profiles and labor-force profiles are separate pages ([DWS](https://jobs.utah.gov/wi/data/library/laborforce/laborforceprofile.html)).
- **Relevance to WFRC:** This is the authoritative Utah source for QCEW-based jobs and wages. DWS also administers **Moderate Income Housing (MIH) reporting** under Utah Code [10-9a-408](https://le.utah.gov/xcode/Title10/Chapter9A/C10-9a-S408_2024050120240501.pdf), due annually ([DWS walkthrough](https://jobs.utah.gov/housing/affordable/moderate/reporting/mihwalkthrough.pdf)). DWS guidance reportedly suggests Gardner's affordable housing dashboard as a data source (search summary; [FAQ](https://jobs.utah.gov/housing/affordable/moderate/reporting/mihfaq.pdf) sits behind a login) **[unverified]**.

### 2.9 Esri Community Analyst / Business Analyst (commercial benchmark)
- **Docs:** [Create infographics and reports](https://doc.esri.com/en/arcgis-business-analyst/latest/web/create-infographics-and-reports.html).
- **Comparisons:** "Compare with geographies" shows a site side by side with its ZIP, County, State and USA. Users can compare many sites and **"Make benchmark"**.
- **Exports:** Infographics export to PDF, image, dynamic HTML or Excel. Reports export to PDF and Excel, can be combined into one PDF, and have shareable links. PowerPoint is not listed.
- **Reliability:** Esri attaches high/medium/low reliability symbols based on CV thresholds ([Esri blog](https://www.esri.com/arcgis-blog/products/bus-analyst/analytics/examine-data-accuracy-in-arcgis-business-analyst-using-acs-reliability-estimates), 403; search summary). The exact cutoffs (often cited as CV ≤12 / 12–40 / >40) are **[unverified]**. Suppressed values show as N/A ([Esri doc](https://doc.esri.com/en/arcgis-data/latest/esri-demographics/acs.html)).
- **Weakness:** Proprietary current-year estimates are mixed with ACS and are hard to reproduce. The "lifestyle" segmentation is marketing-oriented. Not tied to any public plan.

### Reliability reference (not a profile tool)
NYC Planning's Population FactFinder "grays out data associated with CVs of 20% or more – data with poor statistical reliability". It also built Neighborhood Tabulation Areas with a 15,000 minimum population because tract-level ACS sampling error "renders data for most individual census tracts unusable" ([NYC CFF FAQ](https://www.nyc.gov/assets/planning/download/pdf/data-maps/maps-geography/census-factfinder/cff-faq.pdf)).

---

## 3. Comparison matrix

| | First screen | Benchmarks | Change over time | Narrative | Exports | Plan/funding link |
|---|---|---|---|---|---|---|
| SCAG | ~20-row summary, City \| County \| Δ \| Region | County and region | 2000→now per chart | Templated sentences | PDF, raw data | **HCD pre-certified housing element data**; RHNA on page |
| CMAP | Population table vs. county and region | County and region in every table | 16 indicators, 10+ yrs, non-overlapping | None | PDF, dashboard, historical tables, **comms toolkit** | Implicit |
| MAPC | Map picker → topic tabs | [unverified] | [unverified] | Minimal | Chart PNG, **one-click Excel workbook**, GeoJSON | **Planned: viz organized by plan type** |
| Met Council | Overview key facts | **Add any place**, county, region, MSA | Historic + **adopted forecast** | None | Per-chart CSV and image | **Community Pages: forecasts, designation, system statement** |
| PSRC centres | Centre metrics | **All centres of the same type**, region | Yes | Light | Dashboard | Plan-defined geography |
| EPS | Report chooser | Custom peers, U.S. | ~40 yrs | Explanatory text | PDF, Excel, Word | Federal land-management and grant use |
| Measuring Distress | Threshold table | U.S. (statutory) | 24-month window | None | CSV | **EDA eligibility, directly** |
| DWS | County jobs | Utah, U.S. | Numeric/% toggle | None | [unverified] | MIH reporting (separate) |
| Esri | Infographic | ZIP/county/state/US, custom benchmark | Limited | None | PDF, image, HTML, Excel | None |

---

## 4. Synthesis

### 4.1 Patterns that make a profile a decision tool

1. **Answer the questions the user will be asked, stated as questions.** SCAG opens with the questions the profile answers ("growing faster or slower than the county or regional average?"). Organize WFRC sections around a planner's questions, not Census table names.
2. **Hand over a statutory data packet, not just data.** SCAG's HCD pre-certified housing packet let every jurisdiction use the profile in its housing element without further review. The Utah equivalents are the **MIH report (10-9a-408)** and the general plan housing and transportation elements. A "General plan / MIH data appendix" export is the highest-leverage feature WFRC could add.
3. **Show the regional plan's numbers for this place on the profile.** SCAG puts RHNA allocations on the housing page. Met Council's Community Pages put adopted forecasts, community designation and system statement in one view. For WFRC: RTP projects, Wasatch Choice centres, and WFRC/MAG forecasts (TAZ roll-ups) for the city.
4. **Put the adopted forecast on the trend chart.** Met Council draws history, current estimate and adopted forecast as one series, which makes a gap between trend and plan visible without any judgment.
5. **Build in three standard benchmarks on every number.** CMAP (Place | County | Region) and SCAG (City | County | Δ | Region) do this. It is cheap, consistent and neutral.
6. **Let users choose their own peers as well as the standard benchmarks.** Met Council lets users add any city; Esri has "Make benchmark"; EPS has "add more places". Planners choose peers for their own reasons (size, growth stage, adjacency), and the tool should not choose for them.
7. **Compare like with like on plan-defined geographies.** PSRC profiles each regional centre against all centres of the same type. WFRC could do the same for Wasatch Choice centres (urban, city, town centres) and station areas.
8. **Express metrics in the funder's or regulator's units.** Measuring Distress reports unemployment as points versus the U.S. and income as a percent of the U.S., exactly as EDA tests them. Candidates for WFRC: EDA distress, HUD AMI bands, CDBG low/mod, and TIF/CRA criteria.
9. **Show change against fixed, non-overlapping baselines.** CMAP's "Change Over Time" compares 2000, 2010–14 and the current 5-year release ([Census guidance](https://www.census.gov/programs-surveys/acs/guidance/comparing-acs-data.html)).
10. **Write templated plain-language sentences generated from the data.** SCAG pairs each chart with 2–4 computed bullets ("lower than the county rate of 8 percent"). Factual comparisons scale to every jurisdiction and are what an elected official will quote.
11. **Show the economic structure behind headline numbers.** EPS (industry mix, earnings, non-labor income), DWS (jobs by industry, % versus numeric change) and CMAP (retail sales, assessed value) do this. For economic development: QCEW jobs and wages by sector, the commute balance of jobs to employed residents, and the taxable sales base.
12. **Include land and capacity, not only people.** Met Council (land use change, development constraints, planned land use) and CMAP (land use inventory) do this. For WFRC: land use mix, developable land, permits and units built.
13. **Export every chart with its data and source.** MAPC (chart image plus one-click Excel workbook) and Met Council (per-chart CSV) do this. Avoid Met Council's flaw of chart images saved without their source line.
14. **Give users a kit for sharing the profile.** CMAP's toolkit (Canva templates, fill-in newsletter text, social posts) is how the profile reaches elected officials and the public without WFRC staff doing the work.
15. **Build a feedback loop with members.** MAPC has a data-request form on every page and is planning muni-submitted content; SCAG's profiles were designed with member input and paired with its Local Data Exchange review. This also lets cities flag local data errors.

### 4.2 Anti-patterns

- **A data dump organized by Census table.** CMAP's 20 pages of tables and MAPC's topic tabs are comprehensive but don't say which numbers matter.
- **Long static PDFs on a slow cycle.** SCAG's 50-page Local Profiles were biennial, and the newest I found are from 2019.
- **Charts exported without source or vintage.** Met Council's saved chart images carry no source.
- **Silent mixing of proprietary and public estimates.** SCAG (Nielsen, Esri) and Esri itself do this, and it hurts reproducibility and trust when a city's own numbers disagree.
- **Comparing overlapping ACS periods** as if they were annual change ([Census](https://www.census.gov/programs-surveys/acs/guidance/comparing-acs-data.html)).
- **Composite scores or "grades" for jurisdictions.** None of the MPO tools rank member jurisdictions. Indexes such as StatsAmerica's Innovation Index exist for *counties* nationally ([StatsAmerica](https://www.statsamerica.org/innovation/about.aspx)), not for an MPO judging its own members.
- **Splitting plan context across separate sites.** Met Council's Profiles and Community Pages are an example.
- **Lifestyle or segment marketing language** (Esri Tapestry style) in a public planning tool.
- **Profiles left to age.** Met Council's 2010 tool needed a full rebuild; budget for data pipelines, not just a launch.

### 4.3 Recommended information architecture for WFRC

**Geographies:** city, county, Census place, region, plus Wasatch Choice centres as a later phase (pattern 7).

**First screen (one viewport):**
1. Place name, county, WFRC/MPO context, data vintage, and buttons for **Download data appendix (PDF + XLSX)** and **Share**.
2. **6–8 headline tiles.** Each tile shows: value; county and region values beside it; change since a fixed baseline (2010 or 2010–14); a one-line templated sentence; and a reliability marker. Suggested tiles: population and growth rate, households, housing units added (permits), jobs located in the city and job growth, jobs per employed resident, median household income, share of households paying more than 30% of income for housing, and median home value or rent relative to AMI.
3. A **"What the regional plan says for [City]"** strip: forecast population, households and jobs for 2030/2040/2050; Wasatch Choice centres in the city; count of RTP projects with a link to the project list (patterns 3 and 4).

**Sections (each opens with 2–3 templated sentences, then charts, each with a "vs. county / region / chosen peers" toggle):**
1. **Growth and forecast:** history, current estimate and adopted forecast on one chart; age structure.
2. **Housing:** units by type, permits, tenure, cost burden, price relative to income. Arranged to mirror the **MIH report and the general plan housing element** (pattern 2).
3. **Economy and jobs:** QCEW jobs and wages by sector (DWS), sector mix against the region, taxable sales (pattern 11).
4. **Commuting and access:** the existing commute-flow map; inflow, outflow and internal commuters; mode share.
5. **Land and development:** land use mix, developable land, centres (pattern 12).
6. **People:** demographics, education, language, disability. Kept but moved down the page.
7. **Data notes:** sources, vintages, MOE method, change log.

**Comparisons:** County and region always shown. A user-selected **peer set** of up to 5 places, saved in the URL. **No rankings or ordinal positions by default**; a sortable table of all places stays available in the Indicators view for staff.

**Exports:**
- Per-chart PNG/SVG with source and vintage burned in.
- Per-section CSV.
- One-click XLSX of the whole profile.
- The PDF report reframed as a **"General Plan / MIH data appendix"** with numbered figures and tables a consultant can cite.
- A communications kit: 3–4 pre-sized social graphics and templated text.
- Stable deep-link URLs.

### 4.4 How peers handle small-area reliability and objectivity

**Reliability**
| Practice | Who | Recommendation for WFRC |
|---|---|---|
| Standing caution note on small places | CMAP | Necessary but not sufficient |
| CV-based greying (CV ≥ 20%) | NYC CFF | **Adopt:** grey or hatch the value, keep it visible, show the MOE on hover |
| High/medium/low reliability symbols by CV | Esri (cutoffs unverified) | Adopt a 3-level marker on tiles |
| Compute MOE for aggregations and proportions using Census formulas | EPS | Required for region and centre roll-ups |
| Re-derive medians from grouped distributions for aggregates | CMAP | Required for region medians |
| Aggregate to a minimum population (15k NTAs) | NYC | Use for centres and small towns; never show tract-level ACS rates unflagged |
| Non-overlapping periods only for change | CMAP, Census | Fixed baselines only; no year-to-year ACS 5-year deltas |
| Prefer administrative or full-count sources where possible | SCAG (DOF), Met Council, DWS | Use Gardner/UPC estimates, permits, QCEW and decennial counts for headline tiles; use ACS for characteristics |
| Mark BLS-suppressed values; estimate or label them | EPS | Label as "suppressed (confidentiality)", never as zero |

Also suppress the templated sentences (pattern 10) whenever a difference is not statistically significant, for example by writing "similar to the county" instead of "higher". None of the peers was verified doing this, but Census comparison profiles flag significant changes, which shows it is feasible ([Census ACS handbook](https://www.census.gov/content/dam/Census/library/publications/2018/acs/acs_general_handbook_2018_ch12.pdf), via search summary).

**Objectivity**
- No MPO peer ranks or grades its member jurisdictions. Every one uses **county and region as neutral reference points**, and SCAG's "relative to county" column is a plain difference.
- Comparison language is descriptive ("higher than", "lower than"), never evaluative ("better" or "worse"). This is SCAG's sentence style.
- Measuring Distress shows the only acceptable form of "threshold" framing: when an external rule defines it, cite the rule and show the test.
- Peers are chosen by the user, not assigned by the tool. If WFRC offers suggested peers, it should publish the criteria (size, growth, county).
- Plan targets appear as **context** (forecast, centre type), not as pass/fail. That keeps WFRC in a supporting role relative to local land-use authority.
