<script lang="ts">
  // The Sources panel: everything on the page, key figures first and then charts, each with the tables or dataset it comes from.
  // An entry opens to its tables, formula and links, and to the full source sheet. Pointing at an entry lights up what it describes.
  // It opens from the Help menu (the whole page) or from a chart's menu (that chart, already open). The page stays usable beside it.
  import { tick } from "svelte";
  import { app, TABS } from "../lib/app.svelte";
  import { variableInfo } from "../lib/data";
  import { layer, type Entry } from "../lib/layer.svelte";
  import { LODES_COVERAGE, LODES_COVERAGE_URL, tablesOf, type Part, type Source } from "../lib/sources";
  import { site } from "../lib/site";
  import { STAND_IN } from "../lib/progress";
  import { METHODS } from "../lib/format";
  import { acsTableUrl, censusGeo, datasetIds, datasets } from "../lib/registry";
  import Icon from "./Icon.svelte";

  let exp = $state<number | null>(null);
  let copied = $state(false);
  let list: HTMLElement | undefined = $state();

  // Page order, so the list reads the way the page does.
  const ordered = $derived.by(() => {
    const at = (e: Entry) => e.el();
    return [...layer.entries].sort((a, b) => {
      const x = at(a), y = at(b);
      if (!x || !y) return 0;
      return x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
  });
  const figures = $derived(ordered.filter((e) => e.group === "figure"));
  const charts = $derived(ordered.filter((e) => e.group === "chart"));

  $effect(() => {
    if (!layer.open) { exp = null; copied = false; return; }
    const f = layer.focus;
    exp = f;
    if (f != null) tick().then(() => list?.querySelector(`[data-entry="${f}"]`)?.scrollIntoView({ block: "nearest" }));
  });

  const acsYears = $derived(`${app.v - 4}–${app.v}`);
  const lodesYear = $derived(Math.min(app.v, app.lodesLatest));
  const qcewYear = $derived(Math.min(app.v, app.qcewLatest));
  function short(s: Source) {
    if (s.kind === "pep") return "Annual estimates: GPI from 2020, Census Bureau before";
    if (s.kind === "gpi") return "GPI projections, 2025–2065";
    if (s.kind === "hui") return "WFRC Housing Unit Inventory, 2024";
    if (s.kind === "bea") return "BEA total employment, 2001–2022";
    if (s.kind === "lodes") return `LEHD LODES 8, ${lodesYear}`;
    if (s.kind === "qcew") return `BLS QCEW, ${qcewYear}, county`;
    if (s.kind === "wfrc") return `WFRC progress measures${s.fields?.length ? (s.fields.length > 1 ? `, ${s.fields.length} fields` : `, ${s.fields[0]}`) : ""}`;
    const t = tablesOf(s);
    const proj = !s.projection ? "" : s.projectionBy === "gpi" ? "; GPI projection" : s.projectionBy === "both" ? "; GPI and WFRC projections" : "; WFRC projection";
    return `${t.length ? t.join(", ") + " " : ""}ACS 5-year ${acsYears}${proj}`;
  }

  // The tables behind an ACS entry, with their Census titles, loaded when the entry opens.
  async function detail(s: Source) {
    if (s.kind !== "acs" || !s.parts || !app.db) return null;
    const parts: Part[] = typeof s.parts === "function" ? await s.parts() : s.parts;
    if (s.fixed) return s.fixed.tables;
    const vars = [...new Set(parts.flatMap((p) => [...p.num, ...(p.den ?? []), ...(p.minus ?? [])]))];
    const info = await variableInfo(app.db, vars, app.v);
    return [...new Map(info.rows.map((r) => [r.table, r.concept])).entries()].sort(([a], [b]) => a.localeCompare(b)) as [string, string][];
  }
  const sentence = (s: string) => { const t = (s ?? "").toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };
  // Each table opens on data.census.gov for the year shown and the areas shown (lib/registry censusGeo).
  let geo = $state("");
  $effect(() => {
    const db = app.db, refs = app.refs;
    let live = true;
    if (db) censusGeo(db, refs).then((g) => { if (live) geo = g; }).catch(() => {});
    return () => { live = false; };
  });
  const tableUrl = (t: string) => acsTableUrl(t, app.v, geo);

  function citeOf(s: Source) {
    if (s.kind === "hui") return "Wasatch Front Regional Council, Housing Unit Inventory (hui_for_web2_gdb).";
    if (s.kind === "bea") return "U.S. Bureau of Economic Analysis, CAEMP25N Total full-time and part-time employment by NAICS industry, 2001–2022.";
    if (s.kind === "gpi") return "Kem C. Gardner Policy Institute, State and County Projections 2025–2065, baseline.";
    if (s.kind === "pep") return "Utah Population Committee, Kem C. Gardner Policy Institute, subcounty population estimates 2020–2025; U.S. Census Bureau, Population Estimates Program, 2010–2019.";
    if (s.kind === "lodes") return `U.S. Census Bureau, LEHD Origin-Destination Employment Statistics (LODES) version 8, ${lodesYear}.`;
    if (s.kind === "qcew") return `U.S. Bureau of Labor Statistics, Quarterly Census of Employment and Wages, ${qcewYear}.`;
    if (s.kind === "wfrc") return `Wasatch Front Regional Council, Wasatch Choice progress measures${s.fields?.length ? `, ${s.fields.join(", ")}` : ""}.`;
    const t = tablesOf(s);
    return `U.S. Census Bureau, American Community Survey 5-year estimates, ${acsYears}${t.length ? `, table${t.length > 1 ? "s" : ""} ${t.join(", ")}` : ""}.`;
  }
  async function copyAll() {
    const lines = [...new Set(ordered.map((e) => citeOf(e.source)))];
    const text = `${lines.join("\n")}\nRetrieved from ${site.title}, ${location.href}`;
    try { await navigator.clipboard.writeText(text); copied = true; } catch { copied = false; }
  }

  // The method's note without its own lead-in ("A WFRC estimate: split from…" reads "Split from…" after the bold label).
  const howNote = (m: keyof typeof METHODS) => { const t = METHODS[m].note.replace(/^an? WFRC estimate:\s*/i, ""); return t.charAt(0).toUpperCase() + t.slice(1); };
  const custom = $derived(!!app.selected && site.custom_types.includes(app.selected.type));
  const lit = (e: Entry, on: boolean) => e.el()?.classList.toggle("src-lit", on);
  const tabName = $derived(TABS.find((t) => t.id === app.tab)?.label ?? "");
</script>

<svelte:window onkeydown={(e) => { if (layer.open && e.key === "Escape" && !document.querySelector("dialog[open]")) layer.open = false; }} />

{#if layer.open}
  <aside class="srcp" aria-label="Sources for this page">
    <div class="srcp-head">
      <div>
        <h2>Sources</h2>
        <p>{tabName ? `${tabName}, ` : ""}{app.selected?.label ?? ""}, {acsYears}</p>
      </div>
      <button class="x" onclick={() => (layer.open = false)} aria-label="Close sources"><Icon name="x" size={18} /></button>
    </div>
    <div class="srcp-list" bind:this={list}>
      {#each [["Key figures", figures], ["Charts", charts]] as [head, items]}
        {#if (items as Entry[]).length}
          <h3>{head}</h3>
          {#each items as Entry[] as e (e.id)}
            {@const open = exp === e.id}
            <div class="ent" class:open data-entry={e.id}>
              <button class="ent-btn" aria-expanded={open} onclick={() => (exp = open ? null : e.id)} onmouseenter={() => lit(e, true)} onmouseleave={() => lit(e, false)} onfocus={() => lit(e, true)} onblur={() => lit(e, false)}>
                <span class="t">{e.title}</span>
                <span class="s">{short(e.source)}{e.method ? `, ${METHODS[e.method].label}` : ""}</span>
              </button>
              {#if open}
                {@const s = e.source}
                <div class="ent-body">
                  {#if e.note}<p class="note">{e.note}</p>{/if}
                  {#if e.method}<p class="how"><b>{METHODS[e.method].label}.</b> {howNote(e.method)}</p>
                  {:else if e.group === "chart" && e.source.kind === "acs" && custom}<p class="how"><b>Built by WFRC.</b> {app.selected?.label} is not a Census area, so its figures are summed from the block groups inside it or split from those that cross its edge; medians are interpolated from the bracket counts.</p>{/if}
                  {#if s.kind === "acs"}
                    <p><a href="https://www.census.gov/programs-surveys/acs" target="_blank" rel="noopener">American Community Survey</a> 5-year estimates, {acsYears}, U.S. Census Bureau.</p>
                    {#await detail(s)}
                      <p class="muted">Loading the tables…</p>
                    {:then tables}
                      {#if tables?.length}
                        <ul>{#each tables as [t, concept]}<li><a href={tableUrl(t)} target="_blank" rel="noopener"><b>{t}</b></a> {sentence(concept)}</li>{/each}</ul>
                      {/if}
                    {:catch}
                      <p class="muted">Could not load the table titles.</p>
                    {/await}
                    {#if s.formula}<p class="muted">{s.formula}</p>{/if}
                  {:else if s.kind === "pep"}
                    <p>Population as of July 1 each year. From 2020: the Utah Population Committee's <a href="https://d36oiwf74r1rap.cloudfront.net/wp-content/uploads/2026/05/2025-UPC-subcounty-table-May-2026.xlsx" target="_blank" rel="noopener">subcounty estimates</a>, published by the Kem C. Gardner Policy Institute (a county is the sum of its cities and unincorporated area). Before 2020: the Census Bureau's <a href="https://www.census.gov/programs-surveys/popest.html" target="_blank" rel="noopener">Population Estimates Program</a>.</p>
                    {#if s.note}<p class="muted">{s.note}</p>{/if}
                    <p class="muted">Areas with no annual estimate (the MPO, workshop areas, tracts) use the American Community Survey 5-year estimate, table B01001.</p>
                  {:else if s.kind === "gpi"}
                    {#if s.note}<p>{s.note}</p>{/if}
                  {:else if s.kind === "bea"}
                    <p>U.S. Bureau of Economic Analysis, <a href="https://bea.gov/products/employment-county-metro-and-other-areas" target="_blank" rel="noopener">employment by county</a> (table CAEMP25N, <a href="https://apps.bea.gov/regional/zip/CAEMP25N.zip" target="_blank" rel="noopener">download</a>): every job, wage and salary and self-employed, including farm and military, 2001 to 2022. BEA discontinued the county table in 2024, so 2022 is the last year. The AOG and Morgan RPO are the sums of their counties.</p>
                    <p class="muted">The same count as the Gardner Policy Institute's job projections. Cities and workshop areas, which BEA does not cover, use LEHD LODES.</p>
                  {:else if s.kind === "hui"}
                    <p>Wasatch Front Regional Council, <a href="https://www.arcgis.com/home/item.html?id=a518a7248bc64ad1a231ef82fcb1e0d9" target="_blank" rel="noopener">Housing Unit Inventory</a>: every residential parcel with its housing type, unit count and approximate year built, mostly as of 2024. Summed over the parcels whose center point is inside the area.</p>
                    <p class="muted">Shown where the inventory holds at least 90% of the homes the ACS counts in every area shown; elsewhere this chart uses the American Community Survey.</p>
                  {:else if s.kind === "lodes"}
                    <p><a href="https://lehd.ces.census.gov/data/#lodes" target="_blank" rel="noopener">LEHD Origin-Destination Employment Statistics</a> version 8, {lodesYear}, U.S. Census Bureau. All jobs, summed from census blocks.</p>
                    <p class="muted">{LODES_COVERAGE} <a href={LODES_COVERAGE_URL} target="_blank" rel="noopener">How federal jobs are counted</a></p>
                    {#if s.note}<p class="muted">{s.note}</p>{/if}
                  {:else if s.kind === "qcew"}
                    <p><a href="https://www.bls.gov/cew/" target="_blank" rel="noopener">Quarterly Census of Employment and Wages</a>, {qcewYear}, U.S. Bureau of Labor Statistics. County annual averages.</p>
                    {#if s.note}<p class="muted">{s.note}</p>{/if}
                  {:else}
                    <p>Wasatch Front Regional Council, Wasatch Choice progress measures (ArcGIS item a7274c, layer 0).</p>
                    {#if s.fields?.length}<ul>{#each s.fields as f}<li><b>{f}</b></li>{/each}</ul>{/if}
                    {#if s.note}<p class="muted">{s.note}</p>{/if}
                    {#if app.selected && STAND_IN[app.selected.id]}<p class="muted">{STAND_IN[app.selected.id].note}</p>{/if}
                  {/if}
                  {#if s.projection && s.projectionBy !== "wfrc"}<p class="muted">Projection: <a href="https://d36oiwf74r1rap.cloudfront.net/wp-content/uploads/2026/08/Gardner-Policy-Institute-State-and-County-Projections-2025-2065-Data.xlsx" target="_blank" rel="noopener">Kem C. Gardner Policy Institute State and County Projections 2025–2065</a>, baseline, with the low and high <a href="https://d36oiwf74r1rap.cloudfront.net/wp-content/uploads/2026/08/Gardner-Policy-Institute-State-and-County-Projection-Scenarios-2030-2065.xlsx" target="_blank" rel="noopener">scenarios</a> from 2030.</p>{/if}
                  {#if s.projection && s.projectionBy !== "gpi"}<p class="muted">Projection: WFRC's travel demand model, 2023 Regional Transportation Plan.</p>{/if}
                  {#await datasets() then reg}
                    {@const ds = datasetIds(s, custom).map((id) => reg.get(id)).filter((d) => d?.links?.length)}
                    {#if ds.length}
                      <div class="orig">
                        <p class="orig-h">Original source</p>
                        <ul>
                          {#each ds as d}{#each d!.links! as l}<li><a href={l.url.replaceAll("{year}", String(app.v))} target="_blank" rel="noopener">{l.label.replaceAll("{year}", String(app.v))}</a><span class="muted">, {d!.publisher}</span></li>{/each}{/each}
                        </ul>
                      </div>
                    {/if}
                  {/await}
                  <div class="acts">
                    {#if s.kind !== "wfrc" && s.kind !== "pep" && s.kind !== "hui" && s.kind !== "bea"}<button class="link" onclick={() => (app.source = s)}>Full sheet: variables, formula and citation</button>{/if}
                    {#if e.group === "chart"}<button class="link" onclick={() => layer.reveal(e)}>Show on the page</button>{/if}
                  </div>
                </div>
              {/if}
            </div>
          {/each}
        {/if}
      {/each}
      {#if !ordered.length}<p class="muted pad">Nothing on this page draws on a dataset.</p>{/if}
      <div class="foot">
        <button class="link" onclick={copyAll}>{copied ? "Copied" : "Copy all citations for this page"}</button>
        <button class="link" onclick={() => { layer.open = false; app.page = "methods"; }}>Every dataset in the app</button>
      </div>
    </div>
  </aside>
{/if}

<style>
  .srcp { position: fixed; top: 0; right: 0; bottom: 0; width: min(440px, 100vw); z-index: 900; background: var(--surface); color: var(--text); box-shadow: -14px 0 34px rgb(8 25 33 / 22%); display: flex; flex-direction: column; animation: slide 0.22s cubic-bezier(0.2, 0.8, 0.2, 1); }
  @keyframes slide { from { transform: translateX(24px); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .srcp { animation: none; } }
  .srcp-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding: 20px 22px 14px; border-bottom: 1px solid var(--border); }
  h2 { font: 650 20px/1.2 var(--f-display); margin: 0; }
  .srcp-head p { margin: 3px 0 0; font-size: 14px; color: var(--muted); }
  .x { border: 0; background: transparent; color: var(--muted); width: 36px; height: 36px; border-radius: 18px; display: grid; place-items: center; cursor: pointer; flex: none; }
  .x:hover { background: var(--raised); color: var(--text); }
  .srcp-list { overflow: auto; padding: 6px 12px 20px; flex: 1; }
  h3 { font: 600 13px/1.3 var(--f-body); color: var(--muted); margin: 14px 10px 4px; }
  .ent { border-radius: 10px; }
  .ent.open { background: color-mix(in srgb, var(--accent) 7%, transparent); }
  .ent-btn { width: 100%; border: 0; background: transparent; text-align: left; padding: 11px 10px; border-radius: 10px; display: flex; flex-direction: column; gap: 3px; color: var(--text); cursor: pointer; font: inherit; }
  .ent-btn:hover { background: var(--raised); }
  .ent.open .ent-btn:hover { background: transparent; }
  .t { font-size: 15px; font-weight: 600; line-height: 1.3; }
  .s { font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; word-break: break-word; }
  .ent-body { padding: 0 10px 12px; font-size: 14px; line-height: 1.5; }
  .ent-body p { margin: 0 0 8px; }
  .orig { margin: 4px 0 10px; padding-top: 8px; border-top: 1px solid var(--grid); }
  .orig-h { font-size: 13px; font-weight: 700; color: var(--muted); margin: 0 0 4px !important; }
  .orig ul { margin: 0; padding-left: 18px; }
  .orig li { margin: 2px 0; }
  .orig a { overflow-wrap: anywhere; }
  ul { margin: 0 0 8px; padding: 0; list-style: none; display: grid; gap: 4px; }
  li b { font-variant-numeric: tabular-nums; margin-right: 6px; }
  a { color: var(--accent); }
  .muted { color: var(--muted); font-size: 13.5px; }
  .how { padding: 8px 10px; border-radius: 8px; background: var(--raised); font-size: 13.5px; }
  .pad { padding: 10px; }
  .acts { display: flex; flex-wrap: wrap; gap: 6px 16px; }
  .link { border: 0; background: transparent; padding: 4px 0; font: inherit; font-size: 14px; color: var(--accent); cursor: pointer; text-align: left; }
  .link:hover { text-decoration: underline; text-underline-offset: 3px; }
  .foot { border-top: 1px solid var(--border); margin-top: 14px; padding: 12px 10px 0; display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
  button:focus-visible, a:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
</style>
