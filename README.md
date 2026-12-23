# APP-Community-Profiles

Community profiles ("facts and figures") for the Wasatch Front: a static dashboard for the WFRC region, counties, cities and
towns, the WFRC planning areas (AOG, MPO, RPO and workshop areas) and the travel demand model area, and the data pipeline
behind it.

- **Census Bureau:** ACS 5-year indicators with trends 2009 to 2024, jobs, workers and commute flows (LEHD LODES8), annual
  population estimates before 2020.
- **Kem C. Gardner Policy Institute:** annual population from 2020, and projections to 2065 for the state and counties.
- **WFRC:** travel-model projections to 2050, the Wasatch Choice progress measures and centers, and the Housing Unit Inventory.
- **BLS and BEA:** QCEW employment, establishments and wages; BEA total county employment (2001 to 2022, its final release).

Where two publishers give the same figure, the app prefers the Gardner Policy Institute and WFRC to the Census Bureau and uses
the Census where they do not publish. [config/sources.yml](config/sources.yml) lists every dataset with its address.

Values built from Census data carry a method label: `direct` (published by the Census Bureau for exactly this area),
`aggregated` (an exact sum of whole block groups or blocks), `allocated` (split from block groups that are partly inside the
area) or `derived` (a median interpolated from allocated brackets, with a margin of error built from the bracket margins).
There is no backend: DuckDB-WASM reads the committed Parquet files in the browser.

The methods are written up in [METHODOLOGY.md](METHODOLOGY.md); the app's Documentation page (`web/src/components/Methods.svelte`)
is a shorter version with diagrams, so change both together.

## Layout

| Path | Purpose |
|---|---|
| `config/config.yml` | Sources, vintages, boundary layers, ACS tables and audit thresholds |
| `config/sources.yml` | Every dataset: publisher, download address, local copy, outputs (shown in the app's Sources panel) |
| `config/areas.yml` | Which counties, cities and towns the area picker lists |
| `pipeline/` | The Python pipeline package |
| `tests/` | Pipeline tests (`uv run pytest`) |
| `data/` | Processed outputs, **committed**: `acs/`, `pep/`, `gpi/`, `lodes/`, `qcew/`, `bea/`, `wfrc/`, `crosswalk/`, `boundaries/`, `web/` (simplified GeoJSON for the maps) and `meta/` (registry, variables, QA reports, `manifest.json`) |
| `data/source/` | Offline copies of source files that are hard to download again (GPI workbooks, BEA Utah file, housing inventory points); not published with the app |
| `raw/` | Local downloads, not tracked |
| `web/` | The app: Vite, Svelte 5 (runes), TypeScript, DuckDB-WASM, Observable Plot, MapLibre GL, d3-geo |
| `web/e2e/` | Playwright smoke tests, including axe checks in light and dark |
| `docs/` | [CHARTS.md](docs/CHARTS.md) (what is on each page), [DESIGN.md](docs/DESIGN.md), [EXTENDING.md](docs/EXTENDING.md) and dated planning notes in `docs/planning/` |
| `.github/workflows/` | `ci.yml` checks pushes to `dev` and pull requests; `deploy.yml` publishes |

## Branches and deployment

Work goes to `dev`. A push to `dev` publishes the development site to GitHub Pages
(https://wfrcanalytics.github.io/APP-Community-Profiles/). Merging `dev` into `main` by pull request is a release: it uploads the
official site to https://wfrc.utah.gov/apps/community-profiles/ by FTP. Both sites show a Draft tag until `RELEASE_IS_DRAFT` in
`web/src/lib/release.ts` is set to `false` (the development site always shows it, and is not indexed by search engines).

## Run the app

On Windows, double-click `start-dev.bat` in the repository root to start the dev server in its own window and open
http://localhost:5173 (it installs the packages the first time); `stop-dev.bat` stops it. By hand:

```
cd web
npm ci
npm run dev          # http://localhost:5173, with the data served from ../data
npm run build        # type-checks, then builds web/dist (the data is copied into dist/data)
npm run preview      # serves the build at http://localhost:4173
npm test             # Vitest unit tests
npm run e2e          # Playwright smoke tests (Edge by default; PW_CHANNEL=chromium for Chromium)
```

All data URLs are relative to the page, so the build works from any base path or a plain static server. Set `BASE`
(for example `BASE=/APP-Community-Profiles/ npm run build`) when the site is served from a sub-path; the GitHub Pages job does.
The map basemap is OpenFreeMap (Positron in light mode, Dark in dark mode); everything else is bundled. The DuckDB engine is
downloaded gzipped and kept in the browser's cache storage for 30 days.

### How the app is built

A labeled rail (a bottom bar on a phone) switches between seven tabs: Overview, People, Housing, Economy, Getting around,
Indicators and Map. Most tabs have sub-tabs. The search field picks the area (filter by regions, workshop areas, counties, or
cities and towns); the compare pill picks a second area, suggesting areas of the same kind first and then the larger areas
around it. A year control (with Play) drives the page and highlights that year on every trend. What is on each page is in
[docs/CHARTS.md](docs/CHARTS.md) and the design decisions in [docs/DESIGN.md](docs/DESIGN.md).

| Module (`web/src/`) | Role |
|---|---|
| `lib/db.ts`, `lib/data.ts` | Open DuckDB-WASM (`allowFullHTTPReads: true`, so servers without byte-range support still work) and the queries: registry, indicators and series, population estimates, LODES, commute flows, QCEW, BEA, projections, housing inventory |
| `lib/indicators.ts`, `lib/specs.ts` | The headline indicators and the distribution charts, defined once as ACS variable codes |
| `lib/format.ts` | Number formats and the method labels |
| `lib/sources.ts`, `components/SourcesPanel.svelte`, `components/SourceSheet.svelte` | What each figure is made of: dataset, ACS tables and variables, formula and links |
| `lib/progress.ts`, `components/ProgressSummary.svelte` | The Wasatch Choice progress measures on Overview |
| `lib/pages.ts` | Each tab's sub-tabs and page shapes |
| `lib/charts.ts`, `lib/place.ts`, `lib/map.ts`, `lib/classes.ts` | Plot charts (year highlight, pyramid), the place silhouette, the MapLibre choropleth (one or two variables) and its classes |
| `lib/flows.ts`, `lib/flowmap.ts`, `components/FlowMap.svelte` | The commute flow map (Commute, Where they go): live-and-work, commute in and out from LODES OD rows (`flows.ts`, unit tested), and the Flowmap.gl layer over its own MapLibre map (`flowmap.ts`; deck.gl and Flowmap.gl load only when it opens). Keep `@deck.gl/*` and `@luma.gl/*` at 9.3.5: with 9.4.x Flowmap.gl 9.4.0 draws but nothing can be hovered or clicked |
| `report/`, `components/ReportButton.svelte` | The PDF report (navbar, PDF report), in two formats, each in portrait or landscape. The **document** is a profile on US Letter in the app's look. The reader picks its sections and their order from presets (a two-page brief by default; economic development; housing; the full profile with tract maps and the indicator table). A cover with the area plate, key figures, how to read them, the contents and a QR code back to the dashboard view comes first. `sections.ts` lists the sections and presets without pulling in the PDF code. The **poster** (`posterBuild.ts`, `Poster.tsx`) is one fixed 24 by 36 inch page of the key figures, main charts, two tract maps and the Live and Work diagram with one QR code, laid out on a canvas half that size and scaled 2x. `plan.ts` is the curated list of pages, tiles and charts (one fixed chart type each); `model.ts` loads them with the same queries as the dashboard from a frozen view; `charts.tsx` and `maps.tsx` draw vector charts and maps with react-pdf; `geo.ts` and `layout.ts` are pure and unit tested. It is the only React code in the repo: `react` and `@react-pdf/renderer` load in a lazy chunk on the first click, so the app starts as before |
| `lib/app.svelte.ts`, `lib/hash.ts`, `lib/theme.svelte.ts` | State, the shareable URL hash (`#type=…&id=…&cmp=…&v=…&tab=…&sub=…`) and light, dark or system theme |
| `components/` | Navbar, area picker, rail, context bar (the area plate), panels (`ChartCard` and the cards built on it), tiles, map card, Documentation page |
| `tabs/`, `topics/` | One file per tab, and the pages its sub-tabs show |

Color grammar, everywhere: **the selected area is lake blue and the compared area brine red** (lighter steps in dark mode); the population pyramid keeps the usual men blue, women pink. Method chips are tinted (green published, blue aggregate, amber estimate) and explain themselves on hover. The map's data ramp is yellow to green (ColorBrewer YlGn) and the bivariate map a 3 by 3 palette, never the selection colors.

## Run the pipeline

```
uv sync
cp .env.example .env            # then add CENSUS_API_KEY
uv run python -m pipeline all   # or: uv run profiles all
```

`uv run profiles --help` lists the stages. On machines where Windows Application Control blocks the `profiles.exe` that uv
generates, use `uv run python -m pipeline <command>`, which does the same thing. Every stage caches downloads in `raw/`
and rewrites a tracked file in `data/` only when its bytes change, so a rerun leaves no git diff. Pass `--refresh` to download
again.

| Command | What it does | Output |
|---|---|---|
| `boundaries` | Snapshot WFRC AOG, MPO, RPO, workshop (FWS) and travel demand model (TDM) areas from the ArcGIS service | `data/boundaries/<geo_type>.parquet` (GeoParquet) |
| `audit` | Compare each boundary with counties and with the others | `data/meta/boundary-audit.md` |
| `validate` | Check every configured ACS table and geography against each vintage (`acs` runs it first) | `data/meta/variables.parquet`, `data/meta/acs-availability.md` |
| `acs` | Download whole ACS 5-year tables (2009 to latest) for state, county, place, tract and block group | `data/acs/<topic>/<geo_type>.parquet` |
| `geographies` | Build the list of selectable areas | `data/meta/geographies.parquet` |
| `crosswalk` | Decennial counts of people, households and housing units by block, and TIGER block points → share of each ACS block group inside each WFRC area | `data/crosswalk/…`, `data/meta/boundary_quality.parquet` |
| `aggregate` | Apply the shares to ACS block groups to build the WFRC areas' tables | `data/acs/<topic>/{aog,mpo,rpo,fws,tdm}.parquet` |
| `gpi` | Gardner Policy Institute population estimates and projections, from the workbooks in `data/source/gpi/` | `data/gpi/{estimates,projections}.parquet` |
| `pep` | Annual population: GPI where it publishes, the Census Population Estimates Program for the rest | `data/pep/*.parquet` |
| `lodes` | LEHD jobs by workplace (WAC), workers by residence (RAC) and commute flows (OD), 2002 to latest | `data/lodes/{wac,rac,od}/<geo_type>.parquet` |
| `qcew` | BLS establishments, employment and wages by county, ownership and industry | `data/qcew/*.parquet` |
| `wfrc` | Download WFRC open data (progress measures, centers, zone projections) | `raw/wfrc/` |
| `progress` | Wasatch Choice progress measures by area | `data/wfrc/progress.parquet` |
| `export` | Simplified GeoJSON for the web maps, a point inside each area with commute flows, and the app's settings | `data/web/<geo_type>.geojson`, `data/meta/{centroids.parquet,app.json}` |
| `county-measures` | ACS labor force participation, part-time work and Gini index for counties and the state | `data/acs/county_measures.parquet` |
| `centers` | Wasatch Choice centers for the map | `data/wfrc/centers.geojson` |
| `bea` | BEA total county employment, 2001 to 2022 | `data/bea/employment.parquet` |
| `hui` | WFRC Housing Unit Inventory summed by area (after `export`) | `data/wfrc/housing_units.parquet` |
| `projections` | WFRC travel-model residents, households and jobs to 2050 (after `export`) | `data/wfrc/projections.parquet` |
| `qa` | Check the crosswalk reproduces published county totals in every vintage | `data/meta/crosswalk-qa.md` |
| `sources` | Check the local copies against `config/sources.yml` | `data/meta/sources.json` |
| `areas` | Rewrite `config/areas.yml` from the registry, keeping what is listed | `config/areas.yml` |

`all` runs every stage except `validate` (part of `acs`), `wfrc` and `areas`, in the order of the table. `progress`, `centers`
and `projections` download the WFRC data themselves when it is not in `raw/`. ACS files are long format
(`geo_id, geo_type, vintage, variable, estimate, moe, flag, method`). Geography files are GeoParquet; spatial work runs in
DuckDB with the spatial extension. Output is deterministic (ordered, zstd), and a size guard in the manifest flags files that
grow unexpectedly.

### How the WFRC areas are built

A block belongs to an area when its internal point is inside the polygon. Each ACS block group is split between areas by the
Decennial Census count of each block that its table counts: people, occupied homes or housing units (`weight: pop`, `hh` or `hu` in the config; the other counts and then land area are fallbacks). The weight is the count in each block, not the number of blocks.
Margins of error add the block group margins in quadrature, scaled by the share, which is conservative for large areas.
Medians are interpolated from allocated brackets and labeled `derived`. Poverty, group quarters, school enrollment and
disability are not published at block group, so those tables are split from tracts (`unit: tract` in the config); the app says so.
`METHODOLOGY.md` has the full account, and `data/meta/` has the QA reports.

### Reproducibility

From a fresh clone with no `raw/` and a Census API key in `.env`, `uv sync` then `uv run python -m pipeline all` downloads
everything again and rebuilds `data/`. The Census, LODES and QCEW outputs rebuilt byte for byte when tested on 2026-11-04; it
took about an hour and a half, mostly the ACS downloads. The WFRC layers are live services, so their outputs change when WFRC
updates them. The GPI workbooks are downloaded by hand (GPI's site turns away automated downloads) and are kept in
`data/source/gpi/`. `raw/` grows to about 1.6 GB.

## Notes

- `duckdb` is pinned to `1.5.4` in `pyproject.toml`. Newer builds (1.5.6, 2.0.0) were blocked by Windows Application Control on the
  maintainer's machine; it may test 2.0.0 and bump the pin if `LOAD spatial` works.
- Current boundaries are used for every period. MAG boundaries are filtered out through `arcgis.organizations` in the config and
  deferred to a later phase.
- Windows with CRLF line endings: `.gitattributes` normalizes text to LF.
- The Census API key lives in `.env` (gitignored). Never print or commit it.
