<script lang="ts">
  // The source sheet: for one chart, the dataset and release, every ACS table with a link to it on data.census.gov, each variable
  // with its Census label, how the variables combine, and a citation to copy. Opened from "Tables and formula" on a card.
  import { app } from "../lib/app.svelte";
  import { variableInfo } from "../lib/data";
  import { site } from "../lib/site";
  import { LODES_COVERAGE, LODES_COVERAGE_URL, type Part } from "../lib/sources";
  import Icon from "./Icon.svelte";
  import { acsTableUrl, censusGeo } from "../lib/registry";

  // Table links open on data.census.gov for the areas shown.
  let geo = $state("");
  $effect(() => {
    const db = app.db, refs = app.refs;
    let live = true;
    if (db) censusGeo(db, refs).then((g) => { if (live) geo = g; }).catch(() => {});
    return () => { live = false; };
  });

  let dlg: HTMLDialogElement | undefined = $state();
  let copied = $state(false);
  $effect(() => {
    if (!dlg) return;
    if (app.source && !dlg.open) { copied = false; dlg.showModal(); }
    if (!app.source && dlg.open) dlg.close();
  });
  const close = () => (app.source = null);

  const sentence = (s: string) => { const t = s.toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };
  const data = $derived.by(async () => {
    const s = app.source, db = app.db;
    if (!s || !db || s.kind !== "acs" || !s.parts) return null;
    const parts: Part[] = typeof s.parts === "function" ? await s.parts() : s.parts;
    if (s.fixed) {
      const byVar = new Map(Object.entries(s.fixed.labels).map(([variable, label]) => [variable, { variable, label }]));
      return { parts, byVar, tables: s.fixed.tables, vintage: app.v };
    }
    const vars = [...new Set(parts.flatMap((p) => [...p.num, ...(p.den ?? []), ...(p.minus ?? [])]))];
    const info = await variableInfo(db, vars, app.v);
    const byVar = new Map(info.rows.map((r) => [r.variable, r]));
    const tables = [...new Map(info.rows.map((r) => [r.table, r.concept])).entries()].sort(([a], [b]) => a.localeCompare(b));
    return { parts, byVar, tables, vintage: info.vintage };
  });
  const custom = $derived(!!app.selected && site.custom_types.includes(app.selected.type));
  const lodesYear = $derived(Math.min(app.v, app.lodesLatest));
  const qcewYear = $derived(Math.min(app.v, app.qcewLatest));

  function citation(tables: string[], vintage: number) {
    const s = app.source!;
    const what = s.kind === "acs" ? `U.S. Census Bureau, American Community Survey 5-year estimates, ${vintage - 4}–${vintage}${tables.length ? `, table${tables.length > 1 ? "s" : ""} ${tables.join(", ")}` : ""}`
      : s.kind === "lodes" ? `U.S. Census Bureau, LEHD Origin-Destination Employment Statistics (LODES) version 8, ${lodesYear}`
      : `U.S. Bureau of Labor Statistics, Quarterly Census of Employment and Wages, ${qcewYear}`;
    return `${what}. Retrieved from ${site.title}, ${location.href}`;
  }
  const PROJ_LAYER = {
    pop: { name: "Population_Projections_TAZ_RTP_2023", field: "HHPOP", what: "residents of households, not counting group quarters" },
    hh: { name: "Household_Projections_TAZ_RTP_2023", field: "TOTHH", what: "households" },
    jobs: { name: "All_Jobs_Projections_TAZ_RTP_2023", field: "ALLEMP", what: "all jobs" },
  };
  const gpiCite = $derived(`Kem C. Gardner Policy Institute, State and County Projections 2025–2065 and Projection Scenarios 2030–2065. Retrieved from ${site.title}, ${location.href}`);
  const projCite = (layer: string) => `Wasatch Front Regional Council, travel demand model projections for the 2023 Regional Transportation Plan, ${layer}. Retrieved from ${site.title}, ${location.href}`;
  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); copied = true; } catch { copied = false; }
  }
</script>

<dialog bind:this={dlg} class="sheet" onclose={close} onclick={(e) => { if (e.target === dlg) close(); }} aria-labelledby="sheet-title">
  {#if app.source}
    {@const s = app.source}
    <div class="head">
      <div><h2 id="sheet-title">{s.title}</h2><p class="sub">Where this chart comes from and how it is calculated</p></div>
      <button class="x" onclick={close} aria-label="Close"><Icon name="x" size={16} /></button>
    </div>
    <div class="body">
      {#if s.kind === "acs"}
        {#await data}
          <div class="loading" style="height:120px" aria-busy="true"></div>
        {:then d}
          {#if d}
            <section>
              <h3>Dataset</h3>
              <p><a href="https://www.census.gov/programs-surveys/acs" target="_blank" rel="noopener">American Community Survey</a> 5-year estimates, {d.vintage - 4}–{d.vintage}, U.S. Census Bureau. Each figure pools five years of survey responses, so it describes the period, not a single year.</p>
            </section>
            <section>
              <h3>Table{d.tables.length > 1 ? "s" : ""}</h3>
              <ul class="tables">
                {#each d.tables as [table, concept]}
                  <li><a href={acsTableUrl(table, d.vintage, geo)} target="_blank" rel="noopener"><b>{table}</b></a> {sentence(concept ?? "")}</li>
                {/each}
              </ul>
            </section>
            <section>
              <h3>Calculation</h3>
              {#if s.formula}<p>{s.formula}</p>{/if}
              {#each d.parts as p}
                <details>
                  <summary><b>{p.label}</b>: {p.num.join(" + ")}{#if p.minus?.length} − {p.minus.join(" − ")}{/if}{#if p.den?.length} ÷ ({p.den.length > 4 ? `${p.den[0]} … ${p.den.at(-1)}, ${p.den.length} variables` : p.den.join(" + ")}){/if}</summary>
                  <table>
                    <tbody>
                      {#each p.num as v}<tr><th>{v}</th><td>{d.byVar.get(v)?.label ?? "not in this release"}</td></tr>{/each}
                      {#each p.minus ?? [] as v}<tr><th>− {v}</th><td>{d.byVar.get(v)?.label ?? "not in this release"}</td></tr>{/each}
                      {#each p.den ?? [] as v}<tr class="den"><th>÷ {v}</th><td>{d.byVar.get(v)?.label ?? "not in this release"}</td></tr>{/each}
                    </tbody>
                  </table>
                </details>
              {/each}
            </section>
            {#if custom}
              <section><h3>{app.selected?.label}</h3><p>WFRC planning areas are not Census geographies. Their figures are summed from the block groups (or tracts) inside them, or allocated from those that straddle the edge; medians are interpolated from the bracket counts. The chip beside each key figure says which.</p></section>
            {/if}
            <section class="cite">
              <h3>Cite</h3>
              <p>{citation(d.tables.map(([t]) => t), d.vintage)}</p>
              <button class="mini-btn" onclick={() => copy(citation(d.tables.map(([t]) => t), d.vintage))}>{copied ? "Copied" : "Copy citation"}</button>
            </section>
          {/if}
        {:catch e}
          <p class="error" role="alert">Could not load the table details: {e instanceof Error ? e.message : e}</p>
        {/await}
      {:else if s.kind === "lodes"}
        <section>
          <h3>Dataset</h3>
          <p><a href="https://lehd.ces.census.gov/data/#lodes" target="_blank" rel="noopener">LEHD Origin-Destination Employment Statistics (LODES)</a> version 8, U.S. Census Bureau, {lodesYear}. Jobs are counted where the job is (workplace area characteristics, WAC) or where the worker lives (residence area characteristics, RAC); commute flows come from the origin-destination files (OD). All jobs (JT00), summed from census blocks to each area.</p>
          {#if s.note}<p>{s.note}</p>{/if}
          <p>{LODES_COVERAGE} <a href={LODES_COVERAGE_URL} target="_blank" rel="noopener">How federal jobs are counted</a></p>
          <p>Block counts have noise added by the Census to protect workers' privacy, so small areas are approximate.</p>
        </section>
        <section class="cite"><h3>Cite</h3><p>{citation([], app.v)}</p><button class="mini-btn" onclick={() => copy(citation([], app.v))}>{copied ? "Copied" : "Copy citation"}</button></section>
      {:else}
        <section>
          <h3>Dataset</h3>
          <p><a href="https://www.bls.gov/cew/" target="_blank" rel="noopener">Quarterly Census of Employment and Wages (QCEW)</a>, U.S. Bureau of Labor Statistics, {qcewYear}: annual averages by county, ownership and industry, from employers' unemployment insurance reports. Sectors BLS withholds to protect an employer's data are left out.</p>
          {#if s.note}<p>{s.note}</p>{/if}
        </section>
        <section class="cite"><h3>Cite</h3><p>{citation([], app.v)}</p><button class="mini-btn" onclick={() => copy(citation([], app.v))}>{copied ? "Copied" : "Copy citation"}</button></section>
      {/if}
      {#if s.projection && s.projectionBy && s.projectionBy !== "wfrc"}
        <section>
          <h3>Projection (dashed line{s.projectionBy === "both" ? ", state, counties and whole-county areas" : ""})</h3>
          <p>Kem C. Gardner Policy Institute, <a href="https://d36oiwf74r1rap.cloudfront.net/wp-content/uploads/2026/08/Gardner-Policy-Institute-State-and-County-Projections-2025-2065-Data.xlsx" target="_blank" rel="noopener">State and County Projections 2025–2065</a>: the baseline, one value a year. The band is the low and high series of the <a href="https://d36oiwf74r1rap.cloudfront.net/wp-content/uploads/2026/08/Gardner-Policy-Institute-State-and-County-Projection-Scenarios-2030-2065.xlsx" target="_blank" rel="noopener">Projection Scenarios 2030–2065</a>. The AOG and Morgan RPO are the sums of their counties.</p>
        </section>
        <section class="cite"><h3>Cite the projection</h3><p>{gpiCite}</p><button class="mini-btn" onclick={() => copy(gpiCite)}>{copied ? "Copied" : "Copy citation"}</button></section>
      {/if}
      {#if s.projection && s.projectionBy !== "gpi"}
        {@const layer = PROJ_LAYER[s.projection]}
        <section>
          <h3>Projection (dashed line)</h3>
          <p>Wasatch Front Regional Council travel demand model, 2023 Regional Transportation Plan: <a href="https://services1.arcgis.com/taguadKoI1XFwivx/arcgis/rest/services/{layer.name}/FeatureServer/0" target="_blank" rel="noopener">{layer.name}</a> (field SECategory = {layer.field}: {layer.what}), one value a year from 2019 to 2050.</p>
          <p>The layer is by traffic analysis zone (9,815 statewide), each with the WFRC city area it belongs to; the city areas can take in land just outside the city limits. A city takes the zones of the city area of its name; a city with no city area of its name takes the zones whose center lies in it, when there are at least three. Counties, the AOG, the Travel Demand Model Boundary, workshop areas and the state are the sums of the zones whose center lies inside them. For the MPO planning area, its counties and cities, residents and households are WFRC's own figures from the Wasatch Choice progress measures, which come from the same model. Tracts have no projection.</p>
        </section>
        <section class="cite"><h3>Cite the projection</h3><p>{projCite(layer.name)}</p><button class="mini-btn" onclick={() => copy(projCite(layer.name))}>{copied ? "Copied" : "Copy citation"}</button></section>
      {/if}
    </div>
  {/if}
</dialog>

<style>
  .sheet { width: min(680px, calc(100vw - 32px)); max-height: calc(100vh - 48px); border: 1px solid var(--border); border-radius: 16px; background: var(--surface); color: var(--text); box-shadow: var(--shadow); padding: 18px 20px 16px; }
  .sheet::backdrop { background: color-mix(in srgb, var(--text) 35%, transparent); }
  .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 6px; }
  h2 { font: 700 1.15rem/1.2 var(--f-display); }
  .sub { margin: 2px 0 0; font-size: 0.8rem; color: var(--muted); }
  .x { border: 0; background: transparent; color: var(--muted); border-radius: 8px; padding: 6px; display: grid; place-items: center; cursor: pointer; }
  .x:hover { background: var(--surface-2); color: var(--text); }
  .x:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  section { padding: 10px 0; border-top: 1px solid var(--border); }
  h3 { font: 600 0.85rem/1.3 var(--f-display); margin-bottom: 4px; }
  p { margin: 0 0 6px; font-size: 0.84rem; line-height: 1.5; max-width: 70ch; }
  a { color: var(--accent); }
  a:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .tables { margin: 0; padding: 0; list-style: none; font-size: 0.84rem; display: grid; gap: 3px; }
  .tables b { font-variant-numeric: tabular-nums; margin-right: 6px; }
  details { font-size: 0.8rem; margin: 4px 0; }
  summary { cursor: pointer; line-height: 1.45; word-break: break-word; }
  summary:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  table { border-collapse: collapse; margin: 4px 0 6px 14px; font-size: 0.76rem; }
  th { text-align: left; font-weight: 600; padding: 1px 12px 1px 0; white-space: nowrap; font-variant-numeric: tabular-nums; vertical-align: top; }
  td { color: var(--muted); padding: 1px 0; }
  tr.den th { color: var(--muted); }
  .cite p { color: var(--muted); font-size: 0.78rem; }
</style>
