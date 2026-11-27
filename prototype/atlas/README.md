# Wasatch Front Atlas prototype

The design reference for the community profiles redesign. It ran as a private claude.ai artifact while the design was worked out with WFRC staff, and it is what the Svelte app in `web/` is being rebuilt to match.

## Files

| File | What it is |
|---|---|
| `shell.html` | Page markup and all CSS (tokens, light and dark themes, layout) |
| `app.js` | All behavior: measures, provenance, charts, the map stage, exports, search, command palette |
| `build.py` | Puts shell, script and data into one file in `dist/` |
| `tests/` | Playwright checks: `smoke.cjs` (every view and topic for seven places, source panels, interactions), `fit.cjs` (no left-pane scroll at four screen sizes), `export.cjs` (PNG, SVG, CSV, map and page ZIP exports) |

## Build and test

```sh
uv run profiles wfrc     # download WFRC open data into raw/wfrc/ (once, or with --refresh)
uv run profiles atlas    # build data/web/atlas/data.json and geo.json
uv run python prototype/atlas/build.py
python -m http.server 8765 -d prototype/atlas/dist
node prototype/atlas/tests/smoke.cjs     # also fit.cjs and export.cjs; screenshots go to tests/out/
```

The tests use Playwright from `web/node_modules` and Microsoft Edge.

## What it decided

- **Layout:** the place on the left in topic tabs that fit one screen (Overview, People, Housing, Economy, Getting around, Growth); all 90 places on the right in five views (Compare places, Look inside, Commutes, Growth to 2050, Plot two measures).
- **Every figure is sourced:** an info icon opens the table ID, universe, variable-level calculation, links to data.census.gov and the Census API, and a citation to copy.
- **Exports:** every chart, the map and each page export as PNG, SVG or CSV, with title, place and source.
- **County-only content:** the Economy page for a county adds BLS QCEW jobs, establishments and pay, and a WFEDD measures card whose CSV matches the WFEDD workbook's columns.
- **Time:** measures with annual history (income, home value, rent, housing units, taxable sales) map year by year with a slider, on one color scale across years.

See `docs/planning/PLAN.md` for the full set of decisions.
