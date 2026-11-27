# Study 4: WFRC Wasatch Choice progress indicators

**What it is:** WFRC's own set of five strategic indicators for the Wasatch Choice Vision, published in a dashboard embedded on the Wasatch Choice website.
**Links:** https://wasatchchoice.org/resources/progress-indicators/ and the app itself, https://experience.arcgis.com/experience/00a0b55a87814e98be2ff6106743a4c3/ ("WC Progress Indicators Dashboard 2026 (Big 5)", last update April 2026, labelled **DRAFT**)
**How this study was done:** opened in a real browser (Playwright driving Edge) at 1600, 1280 and 390 px. **14 geographies** were selected (the Wasatch Front, the WFRC MPO, Salt Lake City, five counties, a workshop area, and small towns), all five "Learn More" pages were read to the end, all ten embedded dashboards were opened, and a hidden map page was found and explored. wasatchchoice.org (home, goals, vision map) was also reviewed. A few values were checked against the public data service to explain what was seen; those are marked (service).
**Focus of this study:** the **metrics**, how each is defined, and the **sources**. Displayed values are mentioned only where they reveal a definition or data problem.

---

## At a glance

| | |
|---|---|
| **Audience** | Planners and officials across the Wasatch Front |
| **Geography** | 117 selectable places: the region, two MPOs, counties, workshop areas, and cities, towns and CDPs |
| **Metrics** | 5 primary indicators (plus a live secondary "daily transit" measure) |
| **Sources** | WFRC/MAG travel demand model, UTA service data, UGRC trails and parks, the Housing Unit Inventory, Gardner housing market data, ACS |
| **Years** | 2019 to 2025 for most; **only 2019 and 2023** for access to opportunities; 2021 to 2025 for parks |
| **Compare, export, share** | None |
| **Targets** | None. A single reference line shows the 2019 regional average. |

**Bottom line:** this is the closest thing to what the framework asks the profile to become: **five indicators that measure connections (access, choice, cost, amenities, centers) rather than demographics**, each with a plain "why it matters, what improves it, how it is measured" panel. The data behind it, though, has quality problems that must be understood before reuse.

![Progress indicators landing](img/wfrc-1-progress-landing.png)
*The landing view: five cards in the four strategy colours, each a level plus a change.*

---

## The five indicators

| Indicator | Definition (as published) | Source | Years | Geographies |
|---|---|---|---|---|
| **Access to opportunities** | Average number of jobs reachable within a typical commute; jobs within 10 minutes count fully, jobs 11 to 40 minutes away are discounted, no double counting across modes (auto, transit, walk, bike) | Wasatch Front Travel Demand Model (traffic-zone level) | 2019, 2023 | Places and counties in the model area; missing for Tooele County, Morgan County and several small towns |
| **Transportation choices** | % of residents within a 10-minute walk (half mile) of frequent transit (15-minute peak service: light rail, bus rapid transit, streetcar, FrontRunner). Driving assumed available to all. | UTA service data and population; walksheds on the UGRC network | 2019 to 2025 | All 117 |
| *Daily transit (secondary)* | % within a 10-minute walk of any scheduled service | UTA | 2019 to 2025 | All 117; shown as tabs |
| **Access to parks and public spaces** | % within a 10-minute walk of a park, trailhead, trail or public space | UGRC trails, trailheads, local parks; road network | 2021 to 2025 | All, but missing in Tooele, Morgan and Box Elder areas |
| **Strength of centers** | % of homes and jobs inside city and town centers (2025 boundaries applied to every year) | Housing Unit Inventory (homes); DWS, assessor parcels and the real estate market model (jobs) | 2019 to 2025 | All 117 |
| **Housing plus transportation cost** | Housing and transport spending as a % of income for young families and new entrants. Housing from Gardner MLS and rental data; transport from model vehicle miles times the IRS mileage rate; income from ACS | Gardner; WFRC model; ACS | 2019 to 2024 | "Not available for smaller community markets" |

**What each indicator page gives a reader** (Tier 1, "Learn More"): description; **why it is important**; **what improves this indicator** (land use and transportation solutions); **how it is measured**; data sources; and resource links (planning assistance programs, toolkits and, for parks, nine grant sources). This is the "so what" and "levers" content no other study provides.

![Learn More page](img/wfrc-5-learn-more.png)
*A Learn More page: the definition text and a bar chart with tabs and a regional reference line.*

**How the data are organised:** each indicator is a public feature service keyed by a **place name** (`GEONAME`), not a Census ID; a separate lookup of 128 traffic-zone dissolves defines the places. Services need no key; licence text is blank.

---

## Site framing (wasatchchoice.org)

- **Four key strategies** (transportation choices, housing options, parks and public spaces, city and town centers) in four colours and icons; **ten goals** with a different icon set; "Impacts of the Vision" counters (30% more access to jobs, 35 square miles conserved, $5 billion infrastructure savings, 3 billion gallons water saved), which are projections with no base year.
- **The five indicators are not grouped by strategy or goal anywhere.** Four cards reuse the strategy colours; access to opportunities has its own colour and belongs to no strategy.
- The progress indicators are reachable only from a menu, not from the home or goals pages. On the goals page only one of ten goals is a working link.
- The vision map is a dense, attractive tool (centers, transit, trails, land uses).

![Wasatch Choice home](img/wfrc-7-wasatchchoice-home.png)
*The home page: four strategies and four impact counters. The indicators are not linked from here.*

---

## Problems found in the metrics and data

These matter because the proposal would reuse this data.

| Problem | What was seen | Cause or check |
|---|---|---|
| **The "change" figure is defined three ways** | For transit and parks the arrow is the change in the **number of people** with access, not in the share. The WFRC MPO transit share fell while the card showed a green up arrow. Access to opportunities, cost and centers use the relative change of the indicator. | Definition inconsistency, visible on screen and in the data (service) |
| **Duplicate place name picks the wrong row** | Weber County's housing plus transport cost shows about 10% with a green decline; the county's real value is about 38%. The service holds two rows named "Weber County": one typed "City" with housing cost 0, one typed "County". | Verified against the service on 2026-11-14 |
| **Missing data shown as 0%** | Park access reads 0% for Tooele County, Morgan County and Box Elder areas. The service holds 0 for them. | Verified for Tooele and Morgan counties |
| **No "not available" state** | Small markets show "0%", "No baseline (2019 = 0)" or a raw dashboard web address in the card. On the map they look very affordable. | UI behaviour |
| **Fixed 2019 baseline gives dramatic arrows on tiny bases** | A tiny starting share produces large percent changes | |
| **Map hidden** | A full map page exists, reachable only by an unlabelled "Button" link; it holds the "Secondary indicators: under construction" panel | |
| **Slow** | Each geography change takes 8 to 10 seconds across ten embedded dashboards | |
| **Mobile** | The header drops the place name; the map's side panel is unusable | |

![Arrow error](img/wfrc-2-arrow-error.png)
*The WFRC MPO cards: the transit share fell between 2019 and 2025, but the card shows a green rise (it counts people, not share).*

![Weber error](img/wfrc-3-weber-error.png)
*Weber County's cost card, with the wrong row selected.*

![Empty states](img/wfrc-4-empty-states.png)
*Tooele County: "Trend data not yet available", 0% parks, and a raw web address where the cost card should be.*

![Hidden map](img/wfrc-6-hidden-map.png)
*The hidden map page: layers per indicator, a "Secondary indicators: under construction" panel, and a place popup.*

## Reading across

- **Strength:** the indicators are strategic and meaningful; the explanatory text is excellent; the definitions are public.
- **Weakness for reuse:** definitions of "change" differ; place identity is by name; missing values are stored as zero; there are no targets. Reusing the data requires validation and our own consistent definitions.
- **Coverage gaps:** Tooele, Morgan and Box Elder, three of the six target counties, have thin or missing data for access, parks and cost. That is a substantive finding for the proposal.

## Take and avoid

| Take | Avoid |
|---|---|
| The five indicators as the strategic core, grouped under the four strategies | A different change definition per indicator |
| A "why it matters, what improves it, how measured, resources" panel for each | 0% for missing data; raw web addresses in cards |
| One reference line (regional level) on each trend | Names as the join key (use a Census ID) |
| Tying each indicator to a strategy by colour and icon | Hiding the map |
| Clear DRAFT and update-date label | No compare, export or share |

## Not checked

The methodology Google Doc was not opened. "Zoom to Geography" on the map showed nothing in headless mode. No screen reader was run.
