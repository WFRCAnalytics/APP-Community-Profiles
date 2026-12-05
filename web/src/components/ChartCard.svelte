<script lang="ts" generics="T">
  // A panel with a title, a chart that fills it, a source line and an accessible table view of the same numbers. `load` runs
  // again whenever the app state it reads changes (area, comparison, year).
  import type { Snippet } from "svelte";
  import { app } from "../lib/app.svelte";
  import Chart from "./Chart.svelte";
  import { cardSwitch } from "./CardSwitch.svelte";
  import DataTable, { type Column, type Row } from "./DataTable.svelte";
  import type { Palette } from "../lib/theme.svelte";
  import { slug, toCsv } from "../lib/format";
  import { easeInOut, lerp } from "../lib/tween";
  import { cardSvg, save, svgToPng } from "../lib/export";
  import Icon from "./Icon.svelte";
  import { layer } from "../lib/layer.svelte";

  interface Props {
    title: string;
    note?: string;
    source?: import("../lib/sources").Source;
    load: () => Promise<T>;
    draw: (data: T, width: number, height: number, pal: Palette) => Element;
    table?: (data: T) => { columns: Column[]; rows: Row[]; groupKey?: string };
    isEmpty?: (data: T) => boolean;
    emptyText?: string;
    controls?: Snippet;
    headerExtra?: Snippet;
    spread?: (() => void) | null; // adds "Across the region" to the panel's menu
    style?: string;
  }
  let { title, note, source, load, draw, table, isEmpty = (d) => d == null || (Array.isArray(d) && d.length === 0), emptyText = "Not published for this area or year.", controls, headerExtra, spread = null, style = "" }: Props = $props();
  const sw = cardSwitch();

  const promise = $derived(load());

  // What is on screen. A new year or area does not blank the panel: the old picture stays until the new data arrives, then the
  // numbers glide to it (bars grow, rings turn) instead of the chart being redrawn from nothing.
  let shown = $state.raw<{ data: T } | null>(null);
  let failed = $state.raw<string | null>(null);
  let frame = 0;
  const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  $effect(() => {
    const p = promise;
    let live = true;
    p.then((next) => {
      if (!live) return;
      failed = null;
      cancelAnimationFrame(frame);
      const from = shown?.data;
      if (from === undefined || still || isEmpty(from) || isEmpty(next)) { shown = { data: next }; return; }
      const t0 = performance.now(), span = 520;
      let last = 0;
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / span);
        if (t === 1) { shown = { data: next }; return; }
        if (now - last >= 40) { shown = { data: lerp(from, next, easeInOut(t)) }; last = now; }
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }).catch((e) => { if (live) failed = e instanceof Error ? e.message : String(e); });
    return () => { live = false; };
  });
  let view = $state<"chart" | "table">("chart");

  // The one source line under the chart: the dataset, its period and the table IDs it draws on. The method notes sit behind
  // "About this chart", and the variables and formula in the source sheet.
  let tables = $state<string[]>([]);
  $effect(() => {
    const parts = source?.parts;
    let live = true;
    const ids = (ps: import("../lib/sources").Part[]) => [...new Set(ps.flatMap((x) => [...x.num, ...(x.den ?? []), ...(x.minus ?? [])]).map((v) => v.split("_")[0]))];
    if (!parts) tables = [];
    else if (typeof parts === "function") parts().then((ps) => { if (live) tables = ids(ps); }).catch(() => {});
    else tables = ids(parts);
    return () => { live = false; };
  });
  const srcLine = $derived.by(() => {
    if (!source) return "";
    const base = source.kind === "lodes" ? "LEHD LODES8" : source.kind === "qcew" ? "BLS Quarterly Census of Employment and Wages" : `ACS 5-year estimates ${app.v - 4}–${app.v}${tables.length ? `, ${tables.join(", ")}` : ""}`;
    return source.projection ? `${base}; WFRC travel demand model, 2023 RTP` : base;
  });

  // The chart's entry in the Sources panel. Nothing about the source is drawn on screen; it is in the panel and in downloads.
  let entryId = $state<number | null>(null);
  $effect(() => {
    if (!source) return;
    const r = layer.add({ title, group: "chart", source, el: () => card });
    entryId = r.id;
    return () => { r.remove(); entryId = null; };
  });

  // Downloads: the numbers as CSV, or the card as drawn (title, chart, source line, area) as SVG or a 300 dpi PNG.
  let card: HTMLElement | undefined = $state();
  let menu = $state(false);
  let busy = $state(false);
  const fileName = () => slug(`${title} ${app.refs.map((r) => r.label).join(" ")}`);
  async function download(kind: "png" | "svg" | "csv") {
    menu = false;
    if (kind === "csv") {
      const t = table!(shown!.data);
      save(new Blob([toCsv(t.rows, t.columns.map((c) => c.key), t.columns.map((c) => c.label))], { type: "text/csv;charset=utf-8" }), `${fileName()}.csv`);
      return;
    }
    busy = true;
    try {
      const foot = `${app.refs.map((r) => r.label).join(" compared with ")}. WFRC Community Profiles.`;
      const { svg, width, height } = await cardSvg(card!, foot);
      save(kind === "svg" ? new Blob([svg], { type: "image/svg+xml" }) : await svgToPng(svg, width, height), `${fileName()}.${kind}`);
    } catch (e) {
      console.error(e);
      alert(`Could not make the ${kind.toUpperCase()}: ${e instanceof Error ? e.message : e}`);
    } finally {
      busy = false;
    }
  }
</script>

<svelte:window onclick={(e) => { if (menu && !(e.target as Element).closest?.(".dl")) menu = false; }} onkeydown={(e) => { if (menu && e.key === "Escape") menu = false; }} />

<section class="pn" aria-label={title} {style} bind:this={card}>
  <div class="pn-head">
    <h3>{title}</h3>
    <div class="pn-tools">
      {#if shown && table && !isEmpty(shown.data)}
        <div class="dl">
          <button class="more-btn" aria-haspopup="menu" aria-expanded={menu} aria-label="More for {title}" data-hint="Table, downloads and sources" data-hint-at="end" disabled={busy} onclick={() => (menu = !menu)}><Icon name="more" size={20} /></button>
          {#if menu}
            <div class="dl-menu" role="menu">
              <button role="menuitem" onclick={() => { menu = false; view = view === "table" ? "chart" : "table"; }}>{view === "table" ? "Show the chart" : "Show as a table"}</button>
              {#if spread}<button role="menuitem" onclick={() => { menu = false; spread?.(); }}>Across the region</button>{/if}
              <hr />
              <button role="menuitem" onclick={() => download("png")}>Download PNG <span>300 dpi</span></button>
              <button role="menuitem" onclick={() => download("svg")}>Download SVG <span>editable</span></button>
              <button role="menuitem" onclick={() => download("csv")}>Download CSV <span>the numbers</span></button>
              {#if source}<hr /><button role="menuitem" onclick={() => { menu = false; layer.show(entryId); }}>Sources</button>{/if}
            </div>
          {/if}
        </div>
      {/if}
    </div>
  </div>
  {#if controls || (sw && sw.items.length > 1) || (shown && !isEmpty(shown.data) && headerExtra && view === "chart")}
    <!-- The switches sit on their own row under the title, left-aligned, so every panel's header reads the same way. -->
    <div class="pn-ctl">
      {#if sw && sw.items.length > 1}
        <div class="seg card-switch" role="tablist" aria-label="Show">
          {#each sw.items as it}<button role="tab" aria-selected={sw.active === it.id} onclick={() => sw.set(it.id)}>{it.label}</button>{/each}
        </div>
      {/if}
      {#if controls}{@render controls()}{/if}
      {#if shown && !isEmpty(shown.data) && headerExtra && view === "chart"}{@render headerExtra()}{/if}
    </div>
  {/if}
  {#if failed}
    <div class="pn-body"><div class="empty error" role="alert">Could not load this chart: {failed}</div></div>
  {:else if !shown}
    <div class="pn-body"><div class="loading" aria-busy="true"></div></div>
  {:else}
    {@const data = shown.data}
    <div class="pn-body">
      {#if isEmpty(data)}
        <div class="empty">{emptyText}</div>
      {:else if view === "table" && table}
        {@const t = table(data)}
        <DataTable columns={t.columns} rows={t.rows} groupKey={t.groupKey ?? null} caption={title} />
      {:else}
        <Chart label={title} draw={(w, h, pal) => draw(data, w, h, pal)} />
      {/if}
    </div>
    {#if (note || source) && !isEmpty(data)}
      <div class="src" class:export-only={!note}>
        {#if srcLine}<span class="export-only">{srcLine}</span>{/if}
        {#if note}<details class="about" data-export-skip><summary><Icon name="info" size={15} />About this chart</summary><p>{note}</p></details>
          <span class="export-only">{note}</span>{/if}
      </div>
    {/if}
  {/if}
</section>
