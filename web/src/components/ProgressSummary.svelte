<script lang="ts">
  // The overview's summary: every Wasatch Choice progress measure for the area, grouped by theme. Each row has the value for the year
  // shown and for 2050, and a small line on one shared 2019 to 2050 axis, so the rows read as one timeline. Group names open their tab.
  import { app } from "../lib/app.svelte";
  import { GROUPS, MEASURES, STAND_IN, at, progressData, seriesFor, type Point } from "../lib/progress";
  import Icon from "./Icon.svelte";
  import { layer } from "../lib/layer.svelte";
  import { WFRC } from "../lib/sources";

  // One entry in the Sources panel for the whole block: every field it shows.
  let el: HTMLElement | undefined = $state();
  $effect(() => {
    const fields = GROUPS.flatMap((g) => g.ids.map((id) => MEASURES[id].fields));
    return layer.add({ title: "Wasatch Choice progress", group: "chart", source: WFRC("Wasatch Choice progress", fields, "Modelled by WFRC. Projections run to 2050; housing and transportation costs to 2024."), el: () => el }).remove;
  });

  const X0 = 2019, X1 = 2050, W = 140, H = 28;
  const data = $derived(app.db ? progressData(app.db) : null);
  const sx = (x: number) => 3 + ((x - X0) / (X1 - X0)) * (W - 6);
  function spark(s: Point[], year: number) {
    const ys = s.map((p) => p.y), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const sy = (y: number) => H - 3 - ((y - y0) / (y1 - y0 || 1)) * (H - 6);
    const p = at(s, year);
    return { d: s.map((q, i) => `${i ? "L" : "M"}${sx(q.x).toFixed(1)},${sy(q.y).toFixed(1)}`).join(""), cx: sx(p.x), cy: sy(p.y), one: s.length < 2 };
  }
  const end = (s: Point[] | null) => (s && s.at(-1)!.x === 2050 ? s.at(-1)!.y : null);
  function open(tab?: string, sub?: string) {
    if (!tab) return;
    app.go(tab, sub);
  }
</script>

<section class="pn" aria-label="Wasatch Choice progress measures" style="grid-row:1 / span 2" bind:this={el}>
  <div class="pn-head"><h3>Wasatch Choice progress</h3></div>
  <div class="pn-body">
    {#await data then all}
      {#if all && app.selected}
        {@const sel = app.selected}
        {@const cmp = app.compare}
        {@const any = GROUPS.some((g) => g.ids.some((id) => seriesFor(all, sel.id, id)))}
        {#if !any}
          <p class="empty">WFRC publishes these measures for the cities and towns in its model area, Davis, Salt Lake, Utah and Weber counties, the WFRC MPO planning area and the workshop areas. {sel.label} is not one of them.</p>
        {:else}
          <div class="ps">
            <div class="hd"><span></span><span class="t">{X0} to {X1}</span><span class="n">{app.v}</span><span class="n">2050</span></div>
            {#each GROUPS as g}
              <div class="gh">
                {#if g.tab}<button onclick={() => open(g.tab, g.sub)}>{g.label}<Icon name="chevron" size={13} /></button>{:else}<span>{g.label}</span>{/if}
              </div>
              {#each g.ids as id}
                {@const m = MEASURES[id]}
                {@const s = seriesFor(all, sel.id, id)}
                {@const c = cmp ? seriesFor(all, cmp.id, id) : null}
                {#if s}
                  {@const sp = spark(s, app.v)}
                  {@const now = at(s, app.v)}
                  {@const mark = sx(Math.min(Math.max(app.v, X0), X1))}
                  <div class="row">
                    <span class="lab" title={m.note}>{id === "pop" ? "Residents" : id === "hh" ? "Households" : m.label}</span>
                    <svg class="t" viewBox="0 0 {W} {H}" width={W} height={H} aria-hidden="true">
                      <line class="axis" x1="3" x2={W - 3} y1={H - 1.5} y2={H - 1.5} />
                      <line class="now" x1={mark} x2={mark} y1="1" y2={H - 1.5} />
                      {#if !sp.one}<path d={sp.d} />{/if}
                      <circle cx={sp.cx} cy={sp.cy} r="2.4" />
                    </svg>
                    <span class="n"><b>{m.fmt(now.y)}</b>{#if now.x !== app.v}<small> ({now.x})</small>{/if}
                      {#if cmp}<span class="c"><i class="dot cmp"></i>{c ? m.fmt(at(c, app.v).y) : "–"}</span>{/if}</span>
                    <span class="n"><b>{end(s) == null ? "–" : m.fmt(end(s)!)}</b>
                      {#if cmp}<span class="c"><i class="dot cmp"></i>{end(c) == null ? "–" : m.fmt(end(c)!)}</span>{/if}</span>
                  </div>
                {/if}
              {/each}
            {/each}
          </div>
        {/if}
      {/if}
    {:catch e}
      <p class="error" role="alert">Could not load the progress measures: {e instanceof Error ? e.message : e}</p>
    {/await}
  </div>
</section>

<style>
  .ps { font-size: 15px; }
  .hd, .row { display: grid; grid-template-columns: minmax(0, 1fr) 144px 96px 88px; align-items: center; column-gap: 14px; }
  .hd { font-size: 13px; color: var(--muted); padding-bottom: 4px; }
  .row { padding: 7px 0; border-top: 1px solid var(--grid); }
  .lab { color: var(--text); cursor: help; }
  .n { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .n b { font-weight: 800; font-size: 17px; color: var(--text); letter-spacing: -0.01em; }
  .n small { color: var(--muted); font-size: 13px; font-weight: 400; }
  .n .c { display: block; font-size: 14px; font-weight: 600; color: var(--cmp-text); }
  .n .c .dot { display: none; }
  .gh { padding: 16px 0 4px; }
  .gh:first-of-type { padding-top: 4px; }
  .gh button, .gh span { font: 800 17px/1.2 var(--f-display); color: var(--text); letter-spacing: -0.01em; }
  .gh button { display: inline-flex; align-items: center; gap: 4px; border: 0; background: transparent; padding: 2px 6px 2px 0; border-radius: 6px; cursor: pointer; }
  .gh button :global(svg) { transform: rotate(-90deg); color: var(--muted); }
  .gh button:hover { color: var(--accent); }
  .gh button:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  svg path { fill: none; stroke: var(--sel); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  svg circle { fill: var(--sel); }
  svg .axis { stroke: var(--border); stroke-width: 1; }
  svg .now { stroke: var(--muted); stroke-width: 1; stroke-dasharray: 2 2; }
  .empty { color: var(--muted); font-size: 15px; max-width: 46ch; }
  @media (max-width: 600px) { .hd, .row { grid-template-columns: minmax(0, 1fr) 84px 76px; } .t { display: none; } }
</style>
