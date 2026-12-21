<script lang="ts">
  // The map workspace card: a full-height map with its controls and legend laid over it. One variable shades the map; a
  // second one makes it bivariate. Markers on the legend show where the selected and compared areas fall.
  import { onMount } from "svelte";
  import { app } from "../lib/app.svelte";
  import { BIVARIATE } from "../lib/classes";
  import { frameOf } from "../lib/extent";
  import { GPI_TYPES, geojson, gpiProjectionSeries, gpiProjectionsByType, indicatorHistory, indicatorValues, projectionSeries, projectionsByType } from "../lib/data";
  import { FORMATS, fmtCompact, fmtInt, fmtPct, toCsv, tractName, type FormatId } from "../lib/format";
  import type { ExportImage } from "../lib/export";
  import { BY_ID, INDICATORS } from "../lib/indicators";
  import { MapController, type Legend, type MapView } from "../lib/map";
  import { theme } from "../lib/theme.svelte";
  import Dropdown from "./Dropdown.svelte";
  import { CENTER_TYPES, centers } from "../lib/centers";

  const STATE: [[number, number], [number, number]] = [[-114.1, 36.95], [-108.95, 42.05]];

  // idX and plural are bindable so the panel can title itself.
  let { idX = $bindable("median_income"), plural = $bindable(""), heading = $bindable(""), growth = $bindable(false) }: { idX?: string; plural?: string; heading?: string; growth?: boolean } = $props();
  // Projected growth, as the change from the first year to the last. Counties take the Kem C. Gardner Policy Institute's baseline
  // projection (data/gpi/projections.parquet), 2025 to 2065; cities, which GPI does not project, take WFRC's travel-model
  // projection (data/wfrc/projections.parquet), 2024 to 2050.
  const gpiMap = $derived(app.selected?.type !== "place");
  const FROM = $derived(gpiMap ? 2025 : 2024), TO = $derived(gpiMap ? 2065 : 2050);
  const G_MEASURES = [{ id: "pop", label: "Residents" }, { id: "hh", label: "Households" }, { id: "jobs", label: "Jobs" }];
  let gMeasure = $state<"pop" | "hh" | "jobs">("pop");
  let gAs = $state<"pct" | "num">("pct");
  const gNoun = $derived(gMeasure === "pop" ? "residents" : gMeasure === "hh" ? "households" : "jobs");
  const signed = (v: number | null | undefined) => (v == null ? "no data" : gAs === "pct" ? `${v > 0 ? "+" : v < 0 ? "−" : ""}${fmtPct(Math.abs(v), 1)}` : `${v > 0 ? "+" : v < 0 ? "−" : ""}${fmtInt(Math.abs(v))}`);
  const signedShort = (v: number) => (gAs === "pct" ? `${v > 0 ? "+" : v < 0 ? "−" : ""}${fmtPct(Math.abs(v), 0)}` : `${v > 0 ? "+" : v < 0 ? "−" : ""}${fmtCompact(Math.abs(v))}`);
  $effect(() => { heading = growth ? `Projected change in ${gNoun}, ${FROM} to ${TO}` : indX.label; });
  $effect(() => { if (growth && layer === "tracts") layer = "areas"; });
  let el: HTMLDivElement | undefined = $state();
  let controller = $state.raw<MapController>();
  let legend = $state.raw<Legend | null>(null);
  let valuesX = $state.raw<Map<string, number | null>>(new Map());
  let valuesY = $state.raw<Map<string, number | null>>(new Map());
  let marks = $state.raw<{ sel: [number | null, number | null]; cmp: [number | null, number | null] }>({ sel: [null, null], cmp: [null, null] });
  let idY = $state("");
  let layer = $state<"areas" | "tracts">("areas");
  let showCenters = $state(false);
  let transparency = $state(0); // percent: 0 draws the shading as is, 100 shows only the basemap and the outlines
  let centersFailed = $state(false);
  const indX = $derived(BY_ID[idX]);
  const indY = $derived(idY ? BY_ID[idY] : null);
  const mapInds = INDICATORS.filter((i) => i.map);
  const mode = $derived(theme.resolved);
  const PLURAL: Record<string, string> = { county: "counties", place: "cities/towns", fws: "workshop areas", rpo: "RPOs", mpo: "MPOs", tdm: "regions", aog: "regions", state: "states" };
  const layerPlural = $derived(PLURAL[["state", "aog", "mpo", "tdm", "rpo"].includes(app.type) ? "county" : app.type] ?? app.typeInfo.plural);

  const tick = (v: number, f: FormatId, span: number) =>
    f === "money" ? (v >= 10000 ? `$${Math.round(v / 1000)}K` : `$${Math.round(v).toLocaleString("en-US")}`) : f === "pct" ? fmtPct(v, span < 0.1 ? 1 : 0) : f === "int" ? fmtCompact(v) : FORMATS[f](v);
  const fmtX = (v: number | null | undefined) => (v == null ? "no data" : FORMATS[indX.format](v));
  const shortName = (n: string) => n.replace(/ County$/, "");

  // For an image export: the map rendered at `ratio` pixels per CSS pixel, keyed by its canvas.
  export async function snapshot(ratio: number): Promise<Map<Element, string>> {
    if (!controller) return new Map();
    const { canvas, url } = await controller.snapshot(ratio);
    return new Map([[canvas, url]]);
  }
  // For an SVG export: the map's canvas replaced by its areas as vector shapes (no basemap).
  export function vector(): Map<Element, ExportImage> {
    if (!controller) return new Map();
    return new Map([[controller.map.getCanvas(), { svg: controller.vector() }]]);
  }
  // For a CSV export: every area shown, with its value (and the second variable's on a two-variable map), unrounded.
  export function csv(): string {
    const v = controller?.view;
    if (!v) return "";
    const when = v.period ? `, ${(v.periodLabel ?? ((x: number) => `${x - 4}–${x}`))(v.period)}` : "";
    const cols = ["area", "id", "a", ...(v.values2 ? ["b"] : [])];
    const heads = ["Area", "ID", `${v.bi?.x.label ?? v.label}${when}`, ...(v.values2 ? [`${v.bi?.y.label ?? ""}${when}`] : [])];
    const rows = v.shapes.features.map((f) => {
      const id = String(f.properties?.id);
      return { area: v.names.get(id) ?? id, id, a: v.values.get(id) ?? "", b: v.values2?.get(id) ?? "" };
    }).sort((x, y) => String(x.area).localeCompare(String(y.area)));
    return toCsv(rows, cols, heads);
  }

  onMount(() => {
    if (!el) return;
    const c = new MapController(el, theme.resolved);
    c.onLegend = (l) => (legend = l);
    controller = c;
    return () => c.destroy();
  });
  $effect(() => { controller?.setMode(mode); });
  $effect(() => { controller?.setTransparency(transparency / 100); });
  $effect(() => {
    const c = controller, on = showCenters;
    if (!c) return;
    if (!on) { c.setCenters(null); return; }
    centers().then((fc) => { if (showCenters) c.setCenters(fc); centersFailed = false; }).catch(() => (centersFailed = true));
  });

  // A trend line's history does not depend on the year, so it is fetched once per indicator and area type, and never holds up the map.
  const histories = new Map<string, Promise<Map<string, { x: number; y: number }[]> | null>>();
  const historyOf = (x: (typeof indX), type: string) => {
    const key = `${x.id}|${type}`;
    if (!histories.has(key)) histories.set(key, indicatorHistory(app.db!, x, type).catch(() => null));
    return histories.get(key)!;
  };

  let token = 0;
  $effect(() => {
    const c = controller;
    if (!c || !app.ready || !app.selected) return;
    const x = indX, y = indY, tracts = layer === "tracts", sel = app.selected, cmp = app.compare;
    const g = growth ? { m: gMeasure, as: gAs } : null;
    // Areas that are one or two polygons (the state, the region, the MPO, the RPOs) are shown against the counties. Projections exist
    // for cities and counties only, so growth shows cities for a city and counties for anything else.
    const type = g ? (sel.type === "place" ? "place" : "county") : tracts ? "tract" : ["state", "aog", "mpo", "tdm", "rpo"].includes(sel.type) ? "county" : sel.type, period = app.v, db = app.db!;
    const mine = ++token;
    if (g) {
      const gpi = type === "county", FROM = gpi ? 2025 : 2024, TO = gpi ? 2065 : 2050;
      (async () => {
        // The selected and compared areas' own figures come from the same projection as the map, so the years match.
        const [hist, refRows, shapes, selShapes, cmpShapes] = await Promise.all([
          gpi ? gpiProjectionsByType(db, g.m, type) : projectionsByType(db, g.m, type),
          gpi ? gpiProjectionSeries(db, g.m, app.refs.filter((r) => GPI_TYPES.has(r.type))) : projectionSeries(db, g.m, app.refs),
          geojson(type), geojson(sel.type), cmp ? geojson(cmp.type) : null,
        ]);
        if (mine !== token) return;
        const change = (pts: { x: number; y: number }[]) => {
          const a = pts.find((p) => p.x === FROM)?.y, b = pts.find((p) => p.x === TO)?.y;
          if (a == null || b == null) return null;
          return g.as === "pct" ? (a ? b / a - 1 : null) : b - a;
        };
        const px = new Map<string, number | null>(shapes.features.map((f: any) => [f.properties.id, change(hist.get(f.properties.id) ?? [])]));
        const refChange = (id: string) => change(refRows.filter((r) => r.id === id).map((r) => ({ x: r.year, y: r.value })));
        valuesX = px;
        valuesY = new Map();
        marks = { sel: [refChange(sel.id), null], cmp: cmp ? [refChange(cmp.id), null] : [null, null] };
        const focusFeatures = [selShapes, cmpShapes].flatMap((fc, i) => (fc ? fc.features.filter((f: any) => f.properties.id === (i === 0 ? sel.id : cmp?.id)) : []));
        const pick = (fc: any, id: string, role: string) => {
          const f = fc?.features.find((q: any) => q.properties.id === id);
          return f ? [{ ...f, properties: { ...f.properties, role } }] : [];
        };
        c.update({
          layer: "areas",
          shapes: { ...shapes, features: shapes.features.map((f: any) => ({ ...f, properties: { ...f.properties, name: shortName(app.names.get(f.properties.id) ?? "") } })) },
          focus: { type: "FeatureCollection", features: [...pick(selShapes, sel.id, "sel"), ...(cmp && cmp.type !== "state" ? pick(cmpShapes, cmp.id, "cmp") : [])] },
          values: px, noun: PLURAL[type], short: signedShort, history: hist, periodLabel: String,
          diff: (v: number, m: number) => {
            if (g.as === "pct") { const d = (v - m) * 100; return Math.abs(d) < 0.05 ? "At the median" : `${Math.abs(d).toFixed(1)} pts ${d > 0 ? "above" : "below"} median`; }
            return v === m ? "At the median" : `${fmtInt(Math.abs(v - m))} ${v > m ? "above" : "below"} median`;
          },
          names: app.names, format: signed, label: `${G_MEASURES.find((q) => q.id === g.m)!.label}, change ${FROM} to ${TO}`,
          bounds: sel.type === "state" ? STATE : frameOf(focusFeatures, STATE),
          fitKey: `${type}|${sel.id}|${cmp?.id ?? ""}`,
          onSelect: (id, shift) => (!app.isListed(id) ? undefined : shift && id !== app.id ? (app.cmp = id) : app.select(id)),
        });
      })().catch((e) => console.error(e));
      return;
    }
    (async () => {
      const [vx, vy, vmx, vmy, shapes, selShapes, cmpShapes] = await Promise.all([
        indicatorValues(db, x, null, period, type), y ? indicatorValues(db, y, null, period, type) : null,
        indicatorValues(db, x, app.refs, period), y ? indicatorValues(db, y, app.refs, period) : null,
        geojson(type), geojson(sel.type), cmp ? geojson(cmp.type) : null,
      ]);
      if (mine !== token) return;
      const focusFeatures = [selShapes, cmpShapes].flatMap((fc, i) => (fc ? fc.features.filter((f: any) => f.properties.id === (i === 0 ? sel.id : cmp?.id)) : []));
      const named = {
        ...shapes,
        features: shapes.features.map((f: any) => ({ ...f, properties: { ...f.properties, name: shortName(app.names.get(f.properties.id) ?? "") } })),
      };
      const pick = (fc: any, id: string, role: string) => {
        const f = fc?.features.find((q: any) => q.properties.id === id);
        return f ? [{ ...f, properties: { ...f.properties, role } }] : [];
      };
      const nums = [...vx.values()].map((v) => v.value).filter((n): n is number => n != null);
      const spanV = nums.length ? nums.reduce((a, b) => Math.max(a, b), -Infinity) - nums.reduce((a, b) => Math.min(a, b), Infinity) : 1;
      const px = new Map([...vx].map(([id, v]) => [id, v.value])), py = vy ? new Map([...vy].map(([id, v]) => [id, v.value])) : undefined;
      valuesX = px;
      valuesY = py ?? new Map();
      marks = {
        sel: [vmx.get(sel.id)?.value ?? null, vmy?.get(sel.id)?.value ?? null],
        cmp: cmp ? [vmx.get(cmp.id)?.value ?? null, vmy?.get(cmp.id)?.value ?? null] : [null, null],
      };
      const view: MapView = {
        layer: tracts ? "tracts" : "areas",
        shapes: named,
        focus: { type: "FeatureCollection", features: [...pick(selShapes, sel.id, "sel"), ...(cmp && cmp.type !== "state" ? pick(cmpShapes, cmp.id, "cmp") : [])] },
        values: px, values2: py, period, noun: tracts ? "tracts" : layerPlural,
        short: (v: number) => tick(v, x.format, spanV),
        pctPoints: x.format === "pct",
        diff: (v: number, m: number) => {
          if (x.format === "pct") { const d = (v - m) * 100; return Math.abs(d) < 0.05 ? "At the median" : `${Math.abs(d).toFixed(1)} pts ${d > 0 ? "above" : "below"} median`; }
          const r = m ? (v - m) / Math.abs(m) : 0;
          return Math.abs(r) < 0.005 ? "At the median" : `${Math.abs(r * 100).toFixed(Math.abs(r) < 0.1 ? 1 : 0)}% ${r > 0 ? "above" : "below"} median`;
        },
        bi: y ? { x: { label: x.label, format: FORMATS[x.format] }, y: { label: y.label, format: FORMATS[y.format] } } : undefined,
        details: y ? undefined : new Map([...vx].map(([id, v]) => [id, { moe: v.moe, method: v.method }])),
        names: tracts ? new Map([...vx.keys()].map((id) => [id, tractName(id)])) : app.names,
        format: FORMATS[x.format], label: y ? `${x.label} and ${y.label}` : x.label,
        bounds: sel.type === "state" ? STATE : frameOf(focusFeatures, STATE),
        fitKey: `${type}|${sel.id}|${cmp?.id ?? ""}`,
        onSelect: tracts ? undefined : (id, shift) => (!app.isListed(id) ? undefined : shift && id !== app.id ? (app.cmp = id) : app.select(id)),
      };
      c.update(view);
      // The trend line for the hover tooltip (one variable only) joins in when its history has loaded.
      if (!y) void historyOf(x, type).then((history) => { if (mine === token && history) c.update({ ...view, history }); });
    })().catch((e) => console.error(e));
  });

  // Position of a value along the single-variable scale, in percent.
  function pos(v: number | null | undefined): number | null {
    if (v == null || !legend || legend.bi) return null;
    const e = legend.edges, n = legend.colors.length;
    if (n === 1) return 50;
    for (let i = 0; i < n; i++) if (v <= e[i + 1] || i === n - 1) return ((i + Math.min(1, Math.max(0, (v - e[i]) / (e[i + 1] - e[i] || 1)))) / n) * 100;
    return null;
  }
  // Which cell of the three-by-three legend a pair of values falls in.
  function cell(a: number | null, b: number | null): [number, number] | null {
    if (a == null || b == null || !legend?.bi) return null;
    const k = (v: number, cuts: number[]) => Math.min(2, cuts.filter((c) => v >= c).length);
    return [2 - k(b, legend.bi.cutsB), k(a, legend.bi.cutsA)];
  }
  const selCell = $derived(cell(marks.sel[0], marks.sel[1]));
  const cmpCell = $derived(cell(marks.cmp[0], marks.cmp[1]));
  $effect(() => { plural = growth ? (app.selected?.type === "place" ? PLURAL.place : PLURAL.county) : layer === "tracts" ? "tracts" : layerPlural; });
  const span = $derived(legend ? legend.edges[legend.edges.length - 1] - legend.edges[0] : 0);
</script>

<div class="mapcard">
  <div class="canvas" bind:this={el} role="application" aria-label="Map of {layerPlural}, shaded by {indX.label}{indY ? ` and ${indY.label}` : ''}. Use the search to pick an area with the keyboard."></div>

  <div class="top" data-export-skip>
    <button class="pill map-sw sw" role="switch" aria-checked={growth} onclick={() => (growth = !growth)}>
      <span class="track" aria-hidden="true"><span class="knob"></span></span>
      Projected growth
    </button>
    <button class="pill map-sw sw" data-tour="map-layer" role="switch" aria-checked={layer === "tracts"} disabled={growth} data-hint={growth ? "Projections are for cities and counties, not tracts" : undefined} onclick={() => (layer = layer === "tracts" ? "areas" : "tracts")}>
      <span class="track" aria-hidden="true"><span class="knob"></span></span>
      Show census tracts
    </button>
    <button class="pill map-sw sw" role="switch" aria-checked={showCenters} onclick={() => (showCenters = !showCenters)}>
      <span class="track" aria-hidden="true"><span class="knob"></span></span>
      Wasatch Choice centers
    </button>
  </div>

  <div class="maplegend" aria-live="polite">
    {#if growth}
    <div class="vars" data-export-skip>
      <div class="vr"><span>Change in</span><Dropdown bind:value={gMeasure} options={G_MEASURES} label="Projected change in" /></div>
      <div class="vr"><span>as</span><Dropdown bind:value={gAs} options={[{ id: "pct", label: "Percent" }, { id: "num", label: "Number" }]} label="Show the change as" /></div>
    </div>
    {:else}
    <div class="vars" data-tour="map-vars" data-export-skip>
      <div class="vr"><span>Color by</span><Dropdown bind:value={idX} options={mapInds.map((i) => ({ id: i.id, label: i.label }))} label="Color the map by" /></div>
      <div class="vr"><span>and</span><Dropdown bind:value={idY} options={[{ id: "", label: "No second variable" }, ...mapInds.filter((i) => i.id !== idX).map((i) => ({ id: i.id, label: i.label }))]} label="Add a second variable for a bivariate map" /></div>
    </div>
    {/if}
    {#if legend}
      {#if legend.bi}
        <div class="bi">
          <div class="grid" style:opacity={showCenters ? 0.55 : 1}>
            {#each legend.bi.rows as row, r}{#each row as color, c}
              <i style="background:{color}" class:sel={selCell?.[0] === r && selCell?.[1] === c} class:cmp={cmpCell?.[0] === r && cmpCell?.[1] === c}></i>
            {/each}{/each}
          </div>
          <span class="ax y">{indY?.label} →</span>
          <span class="ax x">{indX.label} →</span>
        </div>
      {:else}
        <div class="title">{legend.title}</div>
        <div class="scale">
          {#if pos(marks.sel[0]) != null}<span class="mk sel" style="left:{pos(marks.sel[0])}%"></span>{/if}
          {#if pos(marks.cmp[0]) != null}<span class="mk cmp" style="left:{pos(marks.cmp[0])}%"></span>{/if}
          <div class="bar" style:opacity={showCenters ? 0.55 : 1}>{#each legend.colors as c}<i style="background:{c}"></i>{/each}</div>
          <div class="ends"><span>{growth ? signedShort(legend.edges[0]) : tick(legend.edges[0], indX.format, span)}</span><span>{growth ? signedShort(legend.edges[legend.edges.length - 1]) : tick(legend.edges[legend.edges.length - 1], indX.format, span)}</span></div>
        </div>
      {/if}
      <div class="tr" data-export-skip data-hint="Make the shading more see-through to read the map beneath it">
        <div class="tr-h"><label for="map-transparency">Transparency</label><output for="map-transparency">{transparency}%</output></div>
        <input id="map-transparency" type="range" min="0" max="100" step="5" bind:value={transparency} style:--p="{transparency}%" aria-valuetext="{transparency} percent" />
      </div>
      {#if showCenters}
        <div class="wc">
          {#if centersFailed}<span>Could not load the centers.</span>{:else}
            {#each ["Centers", "Districts"] as g}
              <div class="wc-g">{g}</div>
              {#each CENTER_TYPES.filter((t) => t.group === g) as t}<div class="wc-i"><i style="background:{t.color}"></i>{t.type.replace(/ (Center|District)$/, "")}</div>{/each}
            {/each}
            <div class="wc-src">Source: WFRC, <a href="https://services1.arcgis.com/taguadKoI1XFwivx/arcgis/rest/services/WCV_Centers_and_Regional_Land_Uses/FeatureServer/0" target="_blank" rel="noopener">Wasatch Choice Vision centers and regional land uses</a></div>
          {/if}
        </div>
      {/if}
      {#if layer === "areas" && app.selected}
        <div class="read">
          <div><i class="dot sel"></i><span>{app.selected.label}</span><b>{growth ? signed(marks.sel[0]) : fmtX(marks.sel[0])}</b></div>
          {#if app.compare}<div><i class="dot cmp"></i><span>{app.compare.label}</span><b>{growth ? signed(marks.cmp[0]) : fmtX(marks.cmp[0])}</b></div>{/if}
        </div>
      {/if}
    {/if}
  </div>
</div>

<style>
  .mapcard { position: relative; width: 100%; height: 100%; overflow: hidden; border-radius: inherit; background: var(--raised); }
  .canvas { position: absolute; inset: 0; }
  .top { position: absolute; left: 10px; top: 10px; display: flex; gap: 6px; align-items: center; z-index: 3; }
  .pill { display: flex; align-items: center; background: var(--surface); border: 1px solid var(--border); border-radius: 99px; box-shadow: var(--shadow); overflow: hidden; }
  .vars { display: grid; gap: 4px; margin-bottom: 8px; }
  .vr { min-width: 0; display: flex; align-items: center; gap: 6px; }
  .vr span { width: 52px; flex: none; font-size: 0.7rem; }
  /* Transparency: a name and its value above a slim track that fills with the accent as the shading fades. */
  .tr { margin-top: 8px; }
  .tr-h { display: flex; justify-content: space-between; align-items: baseline; font-size: 0.7rem; margin-bottom: 2px; }
  .tr-h output { color: var(--text); font-weight: 600; font-variant-numeric: tabular-nums; }
  .tr input { -webkit-appearance: none; appearance: none; display: block; width: 100%; height: 18px; margin: 0; background: transparent; cursor: pointer; }
  .tr input::-webkit-slider-runnable-track { height: 4px; border-radius: 99px; background: linear-gradient(to right, var(--accent) var(--p), var(--border) var(--p)); }
  .tr input::-moz-range-track { height: 4px; border-radius: 99px; background: var(--border); }
  .tr input::-moz-range-progress { height: 4px; border-radius: 99px; background: var(--accent); }
  .tr input::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; margin-top: -5px; border-radius: 50%; background: var(--surface); border: 2px solid var(--accent); box-shadow: 0 1px 3px rgb(0 0 0 / 0.3); transition: transform 0.12s; }
  .tr input::-moz-range-thumb { width: 10px; height: 10px; border-radius: 50%; background: var(--surface); border: 2px solid var(--accent); box-shadow: 0 1px 3px rgb(0 0 0 / 0.3); transition: transform 0.12s; }
  .tr input:hover::-webkit-slider-thumb, .tr input:active::-webkit-slider-thumb { transform: scale(1.18); }
  .tr input:hover::-moz-range-thumb, .tr input:active::-moz-range-thumb { transform: scale(1.18); }
  .tr input:focus-visible { outline: none; }
  .tr input:focus-visible::-webkit-slider-thumb { outline: 2px solid var(--accent); outline-offset: 2px; }
  .tr input:focus-visible::-moz-range-thumb { outline: 2px solid var(--accent); outline-offset: 2px; }
  .map-sw { padding: 7px 12px; font-size: 0.78rem; font-weight: 600; color: var(--text); cursor: pointer; }
  .sw { gap: 8px; padding: 6px 12px 6px 8px; }
  .track { position: relative; width: 28px; height: 16px; flex: none; border-radius: 99px; background: var(--border); transition: background 0.15s; }
  .knob { position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 50%; background: var(--surface); box-shadow: 0 1px 2px rgb(0 0 0 / 0.35); transition: transform 0.15s; }
  .sw[aria-checked="true"] .track { background: var(--accent); }
  .sw[aria-checked="true"] .knob { transform: translateX(12px); }
  .sw:disabled { opacity: 0.5; cursor: not-allowed; }
  .maplegend { position: absolute; left: 10px; bottom: 36px; width: min(250px, calc(100% - 20px)); max-height: calc(100% - 90px); z-index: 3; background: var(--surface); border: 1px solid var(--border); border-radius: 14px; box-shadow: var(--shadow); padding: 10px 12px; font-size: 0.75rem; color: var(--muted); }
  .title { font-weight: 600; color: var(--text); font-size: 0.78rem; margin-bottom: 6px; line-height: 1.25; }
  .scale { position: relative; padding-top: 9px; }
  .bar { display: flex; gap: 2px; }
  .bar i { flex: 1; height: 9px; border-radius: 3px; border: 1px solid var(--border); }
  .ends { display: flex; justify-content: space-between; margin-top: 3px; font-size: 0.68rem; font-variant-numeric: tabular-nums; }
  .mk { position: absolute; top: 0; width: 0; height: 0; translate: -5px 0; border-left: 5px solid transparent; border-right: 5px solid transparent; border-top: 8px solid; }
  .mk.sel { border-top-color: var(--sel); }
  .mk.cmp { border-top-color: var(--cmp); }
  .read { margin-top: 8px; display: grid; gap: 2px; }
  .read div { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .read span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .read b { margin-left: auto; color: var(--text); font-variant-numeric: tabular-nums; padding-left: 6px; }
  .wc { margin-top: 8px; padding-top: 6px; border-top: 1px solid var(--border); display: grid; grid-template-columns: 1fr 1fr; gap: 2px 8px; }
  .wc-g { grid-column: 1 / -1; font-weight: 600; color: var(--text); font-size: 0.7rem; margin-top: 2px; }
  .wc-i { display: flex; align-items: center; gap: 5px; font-size: 0.7rem; white-space: nowrap; }
  .wc-i i { width: 10px; height: 10px; border-radius: 2px; flex: none; border: 1px solid rgb(0 0 0 / 0.15); }
  .wc-src { grid-column: 1 / -1; font-size: 0.64rem; margin-top: 3px; }
  .wc-src a { color: inherit; }
  .dot { width: 8px; height: 8px; border-radius: 50%; flex: none; }
  .dot.sel { background: var(--sel); }
  .dot.cmp { background: var(--cmp); }
  .bi { position: relative; padding: 0 0 16px 16px; display: inline-block; }
  .grid { display: grid; grid-template-columns: repeat(3, 26px); grid-template-rows: repeat(3, 26px); gap: 2px; }
  .grid i { border-radius: 3px; }
  .grid i.sel { outline: 2px solid var(--sel); outline-offset: 1px; }
  .grid i.cmp { outline: 2px dashed var(--cmp); outline-offset: 1px; }
  .ax { position: absolute; font-size: 0.66rem; white-space: nowrap; }
  .ax.x { left: 16px; bottom: 0; }
  .ax.y { max-width: 78px; overflow: hidden; text-overflow: ellipsis; left: 0; bottom: 16px; transform-origin: left bottom; transform: rotate(-90deg) translateX(0); }
</style>
