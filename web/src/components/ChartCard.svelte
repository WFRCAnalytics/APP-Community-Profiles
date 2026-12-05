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
    style?: string;
  }
  let { title, note, source, load, draw, table, isEmpty = (d) => d == null || (Array.isArray(d) && d.length === 0), emptyText = "Not published for this area or year.", controls, headerExtra, style = "" }: Props = $props();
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
    {#if sw && sw.items.length > 1}
      <div class="card-switch" role="tablist" aria-label="Show">
        {#each sw.items as it}<button role="tab" aria-selected={sw.active === it.id} onclick={() => sw.set(it.id)}>{it.label}</button>{/each}
      </div>
    {/if}
    {#if shown && table && !isEmpty(shown.data)}
      <div class="pn-actions">
        {#if headerExtra && view === "chart"}{@render headerExtra()}{/if}
        <button class="mini-btn" aria-pressed={view === "table"} onclick={() => (view = view === "table" ? "chart" : "table")}>{view === "table" ? "Chart" : "Table"}</button>
        <div class="dl">
          <button class="mini-btn dl-btn" aria-haspopup="menu" aria-expanded={menu} aria-label="Download {title}" title="Download" disabled={busy} onclick={() => (menu = !menu)}><Icon name="download" size={13} /></button>
          {#if menu}
            <div class="dl-menu" role="menu">
              <button role="menuitem" onclick={() => download("png")}>PNG <span>image, 300 dpi</span></button>
              <button role="menuitem" onclick={() => download("svg")}>SVG <span>editable vector</span></button>
              <button role="menuitem" onclick={() => download("csv")}>CSV <span>the numbers</span></button>
            </div>
          {/if}
        </div>
      </div>
    {/if}
  </div>
  {#if controls}{@render controls()}{/if}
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
    {#if (note || source) && !isEmpty(data)}<p class="src">{note}{#if source}{" "}<button class="src-link" onclick={() => (app.source = source)}>Tables and formula</button>{/if}</p>{/if}
  {/if}
</section>
