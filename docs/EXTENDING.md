# Extending the profiles

Everything below is a change to `config/config.yml`, then `uv run python -m pipeline all`. The web app reads
`data/meta/app.json`, which the export step writes from the same file.

| To add | Change | Code change |
|---|---|---|
| A new ACS vintage | append the year to `acs.vintages` | none |
| A new LODES or QCEW year | append to `lodes.years` / `qcew.years` | none |
| A new PEP release | add a `pep.files` entry (use `{fips}` in file names) | none |
| An ACS table | add it under `acs.tables` with topic, weight and unit | none for the pipeline; a chart in `web/src/topics` to show it |
| A new BEA or GPI file | GPI: save the workbook to `data/source/gpi/` and update its `file`, `url`, `md5` and `published` under `gpi.files`; BEA ended in 2024 | `pipeline/gpi.py` if the sheet layout changed |
| A new dataset | add it to `config/sources.yml` and write its stage (register it in `pipeline/cli.py`) | a new folder under `data/` also goes in `PUBLISHED` in `web/vite.config.ts` |
| A planning area layer (another AOG, MPO, RPO, workshop area) | add a layer under `arcgis.layers` and the organization under `arcgis.organizations` | add its type to `web/src/lib/indicators.ts` `GEO_TYPES` |
| A layer owned by another organization (the travel model area, `tdm`, is "WFRC & MAG") | give the layer its own `organizations` list under `arcgis.layers` | none; a new type also needs its name in `app.region_labels` and an entry in `web/src/components/AreaPicker.svelte` and the lists of region types in the web app (search for `"tdm"`) |
| A city or county in the area picker (or out of it) | `config/areas.yml`: every county with its places nested under it; a line written out is listed, a line commented out is not (comment out a county's `county:` line to list only its places). It still opens from its address. `uv run python -m pipeline areas` rewrites the file from the registry, keeping what is listed and adding new areas commented out; `export` checks it | none, and no rebuild beyond `uv run python -m pipeline export` |
| A simplification tolerance for a new type | `export.simplify` | none |
| Another state | change `state` (abbr, fips, name), the `arcgis` source, `pep.files`, `app.defaults`, `app.benchmarks`, `app.region_labels`, `lodes.other_id`, `qa.reference_area` | none for one state at a time |

`{fips}` in any string of the config is replaced by `state.fips`. The LODES file prefix is derived from `state.abbr`.

## Adding to the PDF report

The report is a curated document, so a chart reaches it by being listed, not by existing in the dashboard. The reader chooses which sections go in and in what order (the default is the two-page brief). Everything is in `web/src/report/`:

- **A chart or tile on an existing page:** add it to that page in `plan.ts`. A chart is a loader from `model.ts` (`share` for a distribution in `specs.ts`, `rate`, `trend` for an indicator over the years, or one of the specific loaders) with one fixed type: `bars` (drawn as a dot plot, as in the app), `columns` (a few short, ordered categories), `donut` (drawn as one 100% bar per area in tones of the area's color when it has up to four parts, otherwise as a dot plot) or `stacked`. A page holds six cells (3 columns by 2 rows in landscape, 2 by 3 in portrait); a panel with `span: TALL` takes two. `report.test.ts` fails if a page's panels do not fit in both orientations.
- **A new page:** add a page to `PAGES` in `plan.ts` and a section with the same id to `SECTIONS` in `sections.ts` (the panel lists it, and the cover's contents name it). Add it to any preset in `PRESETS` that should include it. `report.test.ts` fails if a page has no section.
- **A map:** add the indicator to `MAPS` in `model.ts`. It needs `map: true` in `indicators.ts`; the report draws it for every tract of the area, on classes shared by the selected and compared area.
- **A new kind of chart:** add a component to `charts.tsx` and a `kind` to `PanelData` in `model.ts`, then a case in `Chart` in `Doc.tsx`.

The poster is separate: `posterBuild.ts` lists its panels and where each sits in the grid (3 by 6 in portrait, 6 by 3 in landscape). `posterRects` is unit tested to fill the grid exactly, so adding a panel means taking one out or changing a span.

Colors and fonts are written out in `report/theme.ts` (the PDF cannot read CSS variables); keep them in step with `app.css`.

Not yet generic: the area layers are read from an ArcGIS feature service (a different source needs a new reader in
`pipeline/boundaries.py`), and the web app lists its geography types in `GEO_TYPES`. A run covers one state; several
states means one checkout per state.
