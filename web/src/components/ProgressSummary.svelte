<script lang="ts">
  // The overview's summary: every Wasatch Choice progress measure for the area, grouped by theme. Each row has the value for the year
  // shown and for 2050, and a small line on one shared 2019 to 2050 axis, so the rows read as one timeline. Group names open their tab.
  // "Among peers" swaps every row's line for a strip of the same measure across the area's peers (the area and the compared one
  // marked), loaded only when asked for; a strip opens the Across the region pop-up for its measure.
  // Every measure has its row, with "–" where WFRC publishes nothing for the area. Residents and households fall back to the ACS
  // 5-year estimate (B01001, B25003) where WFRC has no figure (workshop areas, places outside its model), marked "ACS" on the row and
  // named in the Sources entry; they have no 2050 value then.
  import { app } from "../lib/app.svelte";
  import { GROUPS, MEASURES, STAND_IN, at, progressData, seriesFor, type Point } from "../lib/progress";
  import Icon from "./Icon.svelte";
  import { layer } from "../lib/layer.svelte";
  import { WFRC } from "../lib/sources";
  import { isCount, peersOf, scaler, spreadable, useLog } from "../lib/spread";
  import { indicatorSeries } from "../lib/data";
  import { BY_ID } from "../lib/indicators";

  const X0 = 2019, X1 = 2050, W = 140, H = 28;
  const data = $derived(app.db ? progressData(app.db) : null);

  // ACS stand-ins for residents and households, for the shown areas WFRC does not publish them for: "id|measure" -> points.
  const ACS_FOR: Record<string, string> = { pop: "pop", hh: "households" };
  let acs = $state.raw(new Map<string, Point[]>());
  $effect(() => {
    const db = app.db, refs = app.refs, d = data;
    let live = true;
    if (!db || !d) return;
    d.then(async (all) => {
      const out = new Map<string, Point[]>();
      await Promise.all(Object.entries(ACS_FOR).map(async ([m, ind]) => {
        const need = refs.filter((r) => !seriesFor(all, r.id, m));
        if (!need.length) return;
        const rows = await indicatorSeries(db, BY_ID[ind], need).catch(() => []);
        for (const r of need) { const pts = rows.filter((x) => x.id === r.id && x.value != null).map((x) => ({ x: x.vintage, y: x.value! })); if (pts.length) out.set(`${r.id}|${m}`, pts); }
      }));
      if (live) acs = out;
    }).catch(() => {});
    return () => { live = false; };
  });
  const usesAcs = $derived(!!app.selected && [...acs.keys()].some((k) => k.startsWith(`${app.selected!.id}|`)));

  // One entry in the Sources panel for the whole block: every field it shows, and the ACS tables when it borrows them.
  let el: HTMLElement | undefined = $state();
  $effect(() => {
    const fields = GROUPS.flatMap((g) => g.ids.map((id) => MEASURES[id].fields));
    const note = usesAcs ? `Residents and households for ${app.selected?.label}: American Community Survey 5-year estimates (tables B01001 and B25003), since WFRC does not publish them for this area; no 2050 value.` : undefined;
    return layer.add({ title: "Wasatch Choice progress", group: "chart", note, source: WFRC("Wasatch Choice progress", fields, "Modelled by WFRC. Projections run to 2050; housing and transportation costs to 2024."), el: () => el }).remove;
  });
  const sx = (x: number) => 3 + ((x - X0) / (X1 - X0)) * (W - 6);
  function spark(s: Point[], year: number) {
    const ys = s.map((p) => p.y), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const sy = (y: number) => H - 3 - ((y - y0) / (y1 - y0 || 1)) * (H - 6);
    const p = at(s, year);
    return { d: s.map((q, i) => `${i ? "L" : "M"}${sx(q.x).toFixed(1)},${sy(q.y).toFixed(1)}`).join(""), cx: sx(p.x), cy: sy(p.y), one: s.length < 2 };
  }
  const end = (s: Point[] | null) => (s && s.at(-1)!.x === 2050 ? s.at(-1)!.y : null);
  // Over time (the default) or among peers.
  let view = $state<"time" | "peers">("time");
  type PStrip = { ticks: number[]; sel: number | null; cmp: number | null; n: number; noun: string };
  const strips = $derived.by(async () => {
    if (view !== "peers") return null;
    const db = app.db, sel = app.selected, cmp = app.compare, v = app.v;
    if (!db || !sel) return null;
    const [all, peers] = await Promise.all([progressData(db), peersOf(db, sel.type, app.selectedGeo?.kind === "CDP", (id) => app.byId.get(id)?.kind)]);
    const out = new Map<string, PStrip>();
    for (const g of GROUPS) for (const id of g.ids) {
      const s = { kind: "wc" as const, id };
      // A count compares only with areas of its own kind, as on the figures.
      if (!spreadable(s, sel.type) || (isCount(s) && !peers.ids.includes(sel.id))) continue;
      const val = (a: string) => { const sr = seriesFor(all, a, id); return sr ? at(sr, v).y : null; };
      const vals = peers.ids.map(val).filter((x): x is number => x != null);
      if (vals.length < 3 || val(sel.id) == null) continue; // the four counties WFRC models still make a strip
      const log = useLog(s), lo = Math.min(...vals.filter((x) => !log || x > 0)), hi = Math.max(...vals), f = scaler(lo, hi, log);
      const pos = (x: number | null) => (x == null ? null : Math.min(100, Math.max(0, f(x) * 100)));
      out.set(id, { ticks: vals.map((x) => pos(x)!), sel: pos(val(sel.id)), cmp: cmp ? pos(val(cmp.id)) : null, n: vals.length, noun: peers.noun });
    }
    return out;
  });
  let shown = $state.raw<Map<string, PStrip> | null>(null);
  $effect(() => {
    const p = strips;
    let live = true;
    p.then((m) => { if (live) shown = m; }).catch(() => { if (live) shown = new Map(); });
    return () => { live = false; };
  });
  const noun = $derived(shown ? [...shown.values()][0]?.noun : null);

  function open(tab?: string, sub?: string) {
    if (!tab) return;
    app.go(tab, sub);
  }
</script>

<section class="pn" aria-label="Wasatch Choice progress measures" style="grid-row:1 / span 2" bind:this={el}>
  <div class="pn-head"><h3>Wasatch Choice progress</h3>
    <div class="seg" role="group" aria-label="Show each measure">
      <button aria-pressed={view === "time"} onclick={() => (view = "time")}>Over time</button>
      <button aria-pressed={view === "peers"} onclick={() => (view = "peers")}>Among peers</button>
    </div>
  </div>
  <div class="pn-body">
    {#await data then all}
      {#if all && app.selected}
        {@const sel = app.selected}
        {@const cmp = app.compare}
        <div class="plist">
          <div class="hd"><span></span><span class="t" data-hint={view === "peers" && noun ? `Among ${noun}, ${app.v}` : undefined}>{view === "time" ? `${X0} to ${X1}` : !shown ? "" : noun ? `Low to high, ${app.v}` : "No comparable areas"}</span><span class="n">{app.v}</span><span class="n">2050</span></div>
          {#each GROUPS as g}
            <div class="gh">
              {#if g.tab}<button onclick={() => open(g.tab, g.sub)}>{g.label}<Icon name="chevron" size={13} /></button>{:else}<span>{g.label}</span>{/if}
            </div>
            {#each g.ids as id}
              {@const m = MEASURES[id]}
              {@const w = seriesFor(all, sel.id, id)}
              {@const s = w ?? acs.get(`${sel.id}|${id}`) ?? null}
              {@const wc = cmp ? seriesFor(all, cmp.id, id) : null}
              {@const c = cmp ? (wc ?? acs.get(`${cmp.id}|${id}`) ?? null) : null}
              {@const sp = s ? spark(s.filter((p) => p.x >= X0), app.v) : null}
              {@const now = s ? at(s, app.v) : null}
              {@const mark = sx(Math.min(Math.max(app.v, X0), X1))}
              <div class="row">
                <span class="lab" data-hint={m.note}>{id === "pop" ? "Residents" : id === "hh" ? "Households" : m.label}</span>
                {#if view === "time"}
                  <svg class="t" viewBox="0 0 {W} {H}" width={W} height={H} aria-hidden="true">
                    <line class="axis" x1="3" x2={W - 3} y1={H - 1.5} y2={H - 1.5} />
                    {#if sp}
                      <line class="now" x1={mark} x2={mark} y1="1" y2={H - 1.5} />
                      {#if !sp.one}<path d={sp.d} class:acs={!w} />{/if}
                      <circle cx={sp.cx} cy={sp.cy} r="2.4" />
                    {/if}
                  </svg>
                {:else}
                  {@const st = shown?.get(id)}
                  {#if st}
                    <button class="t strip" onclick={() => (app.spread = { kind: "wc", id })} data-hint="Among {st.n} {st.noun}, lowest to highest. Open the full view."
                      aria-label="{m.label}: where {cmp ? "the two areas sit" : "this area sits"} among {st.n} {st.noun}. Open the full view.">
                      {#each st.ticks as t}<i style="left:{t}%"></i>{/each}
                      {#if st.cmp != null}<span class="dcmp" style="left:{st.cmp}%"></span>{/if}
                      {#if st.sel != null}<span class="dsel" style="left:{st.sel}%"></span>{/if}
                    </button>
                  {:else}<span class="t none">{shown ? "–" : ""}</span>{/if}
                {/if}
                <span class="n">{#if s && !w}<em data-hint="American Community Survey 5-year estimate; WFRC does not publish this for {sel.label}">ACS</em>{/if}<b>{now ? m.fmt(now.y) : "–"}</b>{#if now && now.x !== app.v}<small> ({now.x})</small>{/if}
                  {#if cmp}<span class="c"><i class="dot cmp"></i>{c ? m.fmt(at(c, app.v).y) : "–"}</span>{/if}</span>
                <span class="n"><b>{w && end(w) != null ? m.fmt(end(w)!) : "–"}</b>
                  {#if cmp}<span class="c"><i class="dot cmp"></i>{wc && end(wc) != null ? m.fmt(end(wc)!) : "–"}</span>{/if}</span>
              </div>
            {/each}
          {/each}
        </div>
      {/if}
    {:catch e}
      <p class="error" role="alert">Could not load the progress measures: {e instanceof Error ? e.message : e}</p>
    {/await}
  </div>
</section>

<style>
  /* The rows spread over the card's height when there is room, and pack tight when there is not, so the card scrolls only on
     short screens. */
  .plist { font-size: 15px; display: flex; flex-direction: column; justify-content: space-between; min-height: 100%; }
  .hd, .row { display: grid; grid-template-columns: minmax(0, 1fr) 144px 96px 88px; align-items: center; column-gap: 14px; }
  .hd { font-size: 13px; color: var(--muted); padding-bottom: 2px; }
  .row { padding: 4px 0; border-top: 1px solid var(--grid); }
  .lab { color: var(--text); cursor: help; }
  .n { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; line-height: 1.15; }
  .n b { font-weight: 800; font-size: 17px; color: var(--text); letter-spacing: -0.01em; }
  .n small { color: var(--muted); font-size: 13px; font-weight: 400; }
  .n .c { display: block; font-size: 13px; font-weight: 600; color: var(--cmp-text); line-height: 1.15; }
  .n .c .dot { display: none; }
  .gh { padding: 8px 0 1px; }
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
  .strip { position: relative; display: block; width: 144px; height: 28px; border: 0; background: transparent; padding: 0; cursor: pointer; border-radius: 6px; animation: strip-in 0.25s ease-out backwards; }
  .strip i { position: absolute; top: 9px; width: 1.5px; height: 10px; background: var(--border); transform: translateX(-50%); }
  .strip:hover i { background: var(--muted); }
  .strip:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .strip .dsel, .strip .dcmp { position: absolute; top: 7px; width: 14px; height: 14px; border-radius: 50%; transform: translateX(-50%); }
  .strip .dsel { background: var(--sel); box-shadow: 0 0 0 2px var(--surface); }
  .strip .dcmp { border: 3px solid var(--cmp); background: var(--surface); }
  .none { color: var(--muted); text-align: center; }
  @keyframes strip-in { from { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .strip { animation: none; } }
  .n em { font-style: normal; font-size: 11px; font-weight: 700; color: var(--muted); border: 1px solid var(--border); border-radius: 4px; padding: 0 4px; margin-right: 6px; vertical-align: 2px; cursor: help; }
  svg path.acs { stroke: var(--muted); }
  /* Phones have no room for the line or the strip column, so the switch goes too; the figures' strips still open the pop-up. */
  @media (max-width: 600px) { .hd, .row { grid-template-columns: minmax(0, 1fr) 84px 76px; } .t, .seg { display: none; } }
</style>
