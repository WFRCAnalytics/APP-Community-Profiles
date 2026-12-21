<script lang="ts">
  // "Across the region": one measure for every comparable area as a dot strip, the chosen area and the compared one marked and named,
  // the county, region and state as reference lines. No ranks: the distribution shows where an area sits. Hover a dot for its name.
  import { app, displayName } from "../lib/app.svelte";
  import { GPI_TYPES, gpiProjectionsByType, indicatorValues, jobsAt, lodesTotals, pepByType, type Ref } from "../lib/data";
  import { FORMATS, fmtCompact, fmtInt, slug, toCsv } from "../lib/format";
  import { cardSvg, save, svgToPng } from "../lib/export";
  import { BY_ID } from "../lib/indicators";
  import { MEASURES, SOURCE, at, progressData, seriesFor } from "../lib/progress";
  import { isCount, logTicks, peersOf, referencesFor, scaler, swarm, useLog, viridis } from "../lib/spread";
  import Icon from "./Icon.svelte";

  let dlg: HTMLDialogElement | undefined = $state();
  let width = $state(760);
  let hover = $state<{ x: number; y: number; name: string; value: string } | null>(null);
  // The strip is always CH tall (a pile of dots with nearly the same value is squeezed to fit, not drawn taller), so the placeholder
  // shown while the values load is the same size as the chart that replaces it.
  const R = 5, PAD = 28, AXIS = 26, TOP = 54, CH = 240;
  const HALF = (CH - TOP - AXIS - 8) / 2;
  // The placeholder's dots: a bell-shaped pile, deterministic, laid out like the real swarm (columns of dots stacked about the middle).
  const ghost = $derived.by(() => {
    const cols = 24, step = (width - 2 * PAD) / (cols - 1), out: { x: number; y: number }[] = [];
    for (let j = 0; j < cols; j++) {
      const n = Math.round(1 + 5 * Math.exp(-((j - 8.5) ** 2) / 22));
      for (let k = 0; k < n; k++) out.push({ x: PAD + j * step, y: HALF + TOP + (k - (n - 1) / 2) * (2 * R + 1.2) });
    }
    return out;
  });

  $effect(() => {
    if (!dlg) return;
    if (app.spread && !dlg.open) dlg.showModal();
    if (!app.spread && dlg.open) dlg.close();
  });

  const meta = $derived.by(() => {
    const s = app.spread;
    if (!s) return null;
    if (s.kind === "acs") { const ind = BY_ID[s.id]; return { label: ind.label, fmt: FORMATS[ind.format], source: `${app.acs} 5-year estimates` }; }
    if (s.kind === "lodes") return s.id === "jobs"
      ? { label: "Jobs located here", fmt: fmtInt, source: "Census Bureau LEHD, LODES8 workplace area characteristics (all jobs, C000)" }
      : s.id === "workers"
      ? { label: "Worker population", fmt: fmtInt, source: "Census Bureau LEHD, LODES8 residence area characteristics (all jobs, C000)" }
      : { label: "Jobs per resident worker", fmt: (x: number) => x.toFixed(2), source: "Census Bureau LEHD, LODES8: jobs located here (WAC) divided by workers who live here (RAC), all jobs" };
    if (s.kind === "jobs") return GPI_TYPES.has(app.selected?.type ?? "")
      ? { label: "Jobs", fmt: fmtInt, source: "Bureau of Economic Analysis, CAEMP25N line 10: total full- and part-time employment by place of work" }
      : { label: "Jobs located here", fmt: fmtInt, source: "Census Bureau LEHD, LODES8 workplace area characteristics (all jobs, C000)" };
    if (s.kind === "gpi") return { label: s.id === "hh" ? "Households in 2050" : "Residents in 2050", fmt: fmtInt, source: "Kem C. Gardner Policy Institute State and County Projections 2025–2065, baseline" };
    if (s.kind === "pep") return { label: `Population, July 1, ${app.v}`, fmt: fmtInt, source: app.v >= 2020 ? "Utah Population Committee estimates, Kem C. Gardner Policy Institute" : "Census Bureau population estimates" };
    const m = MEASURES[s.id];
    // Opened from a 2050 figure it compares 2050 and keeps the figure's title; from the overview's rows, the year shown.
    return { label: m.lead === "2050" && !s.year ? m.label.replace(/ in 2050$/, "") : m.label, fmt: m.fmt, source: `${SOURCE}, ${m.fields}` };
  });

  const name = (id: string) => { const g = app.byId.get(id); return g ? displayName(g) : id; };

  const data = $derived.by(async () => {
    const s = app.spread, sel = app.selected, db = app.db, v = app.v;
    if (!s || !sel || !db) return null;
    const peers = await peersOf(db, sel.type, app.selectedGeo?.kind === "CDP", (id) => app.byId.get(id)?.kind);
    const refIds = referencesFor(peers, sel.id, isCount(s));
    const marked = [sel, app.compare].filter((r): r is NonNullable<typeof r> => !!r);
    const extra: Ref[] = [...refIds.map((id) => ({ id, type: app.byId.get(id)?.geo_type ?? "county" })), ...marked.filter((r) => r.type !== peers.type)];
    const vals = new Map<string, number>();
    let year = v;
    if (s.kind === "lodes") {
      // LODES for the year shown (up to its latest), for the peers and the reference and marked areas.
      year = Math.min(v, app.lodesLatest);
      const refs: Ref[] = [...peers.ids.map((id) => ({ id, type: peers.type })), ...extra];
      const t = await lodesTotals(db, refs, year);
      for (const r of refs) {
        const j = t.jobs.get(r.id), w = t.workers.get(r.id);
        const x = s.id === "jobs" ? j : s.id === "workers" ? w : j != null && w ? j / w : undefined;
        if (x != null) vals.set(r.id, x);
      }
    } else if (s.kind === "jobs") {
      // The figure's source and year: BEA's latest year up to the one shown (it ends in 2022), or LODES's (up to its latest).
      const ids = [...new Set([...peers.ids, ...marked.filter((r) => r.type === peers.type).map((r) => r.id)])];
      const j = await jobsAt(db, peers.type, ids, v, app.lodesLatest);
      year = j.year;
      for (const [id, x] of j.vals) vals.set(id, x);
    } else if (s.kind === "acs") {
      const ind = BY_ID[s.id];
      const [all, more] = await Promise.all([indicatorValues(db, ind, null, v, peers.type), extra.length ? indicatorValues(db, ind, extra, v) : new Map()]);
      for (const [id, x] of [...all, ...more]) if (x?.value != null) vals.set(id, x.value);
    } else if (s.kind === "gpi") {
      // GPI's baseline projection for the year the figure shows (2050), for every area of the peers' kind.
      year = s.year ?? 2050;
      const types = [...new Set([peers.type, ...extra.map((r) => r.type)])].filter((t) => GPI_TYPES.has(t));
      const maps = await Promise.all(types.map((t) => gpiProjectionsByType(db, s.id === "hh" ? "hh" : "pop", t)));
      for (const m of maps) for (const [id, pts] of m) { const p = pts.find((x) => x.x === year); if (p) vals.set(id, p.y); }
    } else if (s.kind === "pep") {
      // The annual estimate as of July 1 of the year shown, for the peers and for the reference and marked areas of other kinds.
      const types = [...new Set([peers.type, ...extra.map((r) => r.type)])];
      const maps = await Promise.all(types.map((t) => pepByType(db, t, [v])));
      for (const m of maps) for (const [key, x] of m) vals.set(key.split("|")[0], x);
    } else {
      const all = await progressData(db);
      year = s.year ?? v;
      for (const id of [...peers.ids, ...extra.map((r) => r.id)]) { const sr = seriesFor(all, id, s.id); if (sr) vals.set(id, at(sr, year).y); }
    }
    const dots = peers.ids.filter((id) => vals.has(id)).map((id) => ({ id, v: vals.get(id)! }));
    const refs = refIds.filter((id) => vals.has(id)).map((id) => ({ id, v: vals.get(id)! }));
    const marks = marked.filter((r) => vals.has(r.id) && (!isCount(s) || r.type === sel.type)).map((r, i) => ({ id: r.id, v: vals.get(r.id)!, cls: i ? "cmp" : "sel", inStrip: peers.ids.includes(r.id) }));
    return { noun: peers.noun, dots, refs, marks, year };
  });

  function ticks(lo: number, hi: number, n = 5) {
    const span = hi - lo || 1, step0 = span / n, mag = 10 ** Math.floor(Math.log10(step0)), err = step0 / mag;
    const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
    const out: number[] = [];
    for (let t = Math.ceil(lo / step) * step; t <= hi + step * 1e-9; t += step) out.push(+t.toFixed(10));
    return out;
  }

  // Counts are drawn on a log scale (lib/spread useLog), everything else on a linear one.
  const log = $derived(!!app.spread && useLog(app.spread));
  function layout(d: NonNullable<Awaited<typeof data>>) {
    const all = [...d.dots, ...d.refs, ...d.marks].map((x) => x.v);
    let lo = Math.min(...all), hi = Math.max(...all), tk: number[];
    if (log) {
      const t = logTicks(Math.min(...all.filter((v) => v > 0)), hi);
      tk = t.ticks; lo = t.lo; hi = t.hi;
    } else {
      if (lo === hi) { lo -= 1; hi += 1; }
      tk = ticks(lo, hi);
      lo = Math.min(lo, tk[0]); hi = Math.max(hi, tk.at(-1)!);
    }
    const at = scaler(lo, hi, log);
    const sx = (v: number) => PAD + at(v) * (width - 2 * PAD);
    const sw = swarm(d.dots.map((p) => ({ ...p, x: sx(p.v) })), R);
    // Squeeze a tall pile of dots into the fixed frame (they overlap, which the dots' outline keeps readable).
    const spread = Math.max(R * 2, ...sw.map((p) => Math.abs(p.dy) + R));
    const k = spread > HALF ? (HALF - R) / (spread - R) : 1;
    for (const p of sw) p.dy *= k;
    const top = TOP, mid = top + HALF, h = CH;
    const dv = d.dots.map((p) => p.v), vlo = Math.min(...dv.filter((v) => !log || v > 0)), vhi = Math.max(...dv);
    const cs = scaler(vlo, vhi, log);
    const col = (v: number) => viridis(vhi > vlo ? cs(v) : 0.5);
    return { sx, sw, tk, mid, h, top, col };
  }
  const close = () => (app.spread = null);

  // Downloads, as on the chart cards: the pop-up as drawn (title, areas, strip, key, source) as SVG or a 300 dpi PNG, or every
  // area's value as CSV.
  let menu = $state(false);
  let busy = $state(false);
  const fileName = () => slug(`${meta?.label ?? ""} across the region ${app.selected?.label ?? ""} ${app.v}`);
  async function download(kind: "png" | "svg" | "csv") {
    menu = false;
    const d = await data;
    if (!dlg || !meta || !d) return;
    if (kind === "csv") {
      const role = (id: string) => d.marks.find((m) => m.id === id)?.cls === "sel" ? "Selected" : d.marks.find((m) => m.id === id) ? "Compared" : "";
      const rows = [
        ...[...d.dots].sort((a, b) => b.v - a.v).map((p) => ({ area: name(p.id), kind: d.noun, marked: role(p.id), value: meta.fmt(p.v) })),
        ...d.marks.filter((m) => !m.inStrip).map((m) => ({ area: name(m.id), kind: "outside the strip", marked: role(m.id), value: meta.fmt(m.v) })),
        ...d.refs.map((r) => ({ area: name(r.id), kind: "reference line", marked: "", value: meta.fmt(r.v) })),
      ];
      save(new Blob([toCsv(rows, ["area", "kind", "marked", "value"], ["Area", "Shown as", "Marked", `${meta.label}, ${d.year}`])], { type: "text/csv;charset=utf-8" }), `${fileName()}.csv`);
      return;
    }
    busy = true;
    try {
      const foot = `${app.refs.map((r) => r.label).join(" compared with ")}. WFRC Community Profiles.`;
      const { svg, width, height } = await cardSvg(dlg, foot);
      save(kind === "svg" ? new Blob([svg], { type: "image/svg+xml" }) : await svgToPng(svg, width, height), `${fileName()}.${kind}`);
    } catch (e) {
      console.error(e);
      alert(`Could not make the ${kind.toUpperCase()}: ${e instanceof Error ? e.message : e}`);
    } finally {
      busy = false;
    }
  }
</script>

<svelte:window onclick={(e) => { if (menu && !(e.target as Element).closest?.(".dl")) menu = false; }} />

<dialog bind:this={dlg} class="spread" onclose={close} onclick={(e) => { if (e.target === dlg) close(); }} aria-labelledby="spread-title">
  {#if meta}
    <div class="head">
      <div>
        <h2 id="spread-title">{meta.label}</h2>
        {#await data}<p class="sub" aria-hidden="true">&nbsp;</p>{:then d}{#if d}<p class="sub">{app.selected?.label} among {d.dots.length} {d.noun}, {d.year}</p>{/if}{/await}
      </div>
      <div class="acts">
        <div class="dl">
          <button class="x dl-btn" aria-haspopup="menu" aria-expanded={menu} aria-label="Download {meta.label} across the region" data-hint="Download" data-hint-at="end" disabled={busy} onclick={() => (menu = !menu)}><Icon name="download" size={16} /></button>
          {#if menu}
            <div class="dl-menu" role="menu">
              <button role="menuitem" onclick={() => download("png")}>PNG <span>image, 300 dpi</span></button>
              <button role="menuitem" onclick={() => download("svg")}>SVG <span>editable vector</span></button>
              <button role="menuitem" onclick={() => download("csv")}>CSV <span>the numbers</span></button>
            </div>
          {/if}
        </div>
        <button class="x" onclick={close} aria-label="Close"><Icon name="x" size={16} /></button>
      </div>
    </div>
    <div class="body" bind:clientWidth={width}>
      {#await data}
        <svg class="ghost" width={width} height={CH} aria-busy="true" role="img" aria-label="Loading the areas">
          {#each [0.1, 0.3, 0.5, 0.7, 0.9] as f}
            <line class="grid" x1={PAD + f * (width - 2 * PAD)} x2={PAD + f * (width - 2 * PAD)} y1={TOP - 40} y2={CH - AXIS} />
            <rect class="bar" x={PAD + f * (width - 2 * PAD) - 14} y={CH - 16} width="28" height="8" rx="4" />
          {/each}
          {#each ghost as g}<circle class="gd" cx={g.x} cy={g.y} r={R} />{/each}
        </svg>
        <div class="ghost-keys" aria-hidden="true"><i></i><i></i><i style="width:150px"></i></div>
      {:then d}
        {#if d && d.dots.length}
          {@const L = layout(d)}
          <svg width={width} height={L.h} role="img" aria-label="{meta.label} for {d.dots.length} {d.noun}">
            {#each L.tk as t}
              <line class="grid" x1={L.sx(t)} x2={L.sx(t)} y1={L.top - 40} y2={L.h - AXIS} />
              <text class="tick" x={L.sx(t)} y={L.h - 8} text-anchor="middle">{log ? fmtCompact(t) : meta.fmt(t)}</text>
            {/each}
            {#each d.refs as r, i}
              <line class="ref" x1={L.sx(r.v)} x2={L.sx(r.v)} y1={L.top - 40 + i * 13} y2={L.h - AXIS} />
              {@const right = L.sx(r.v) > width - 150}
              <text class="reflab" x={L.sx(r.v) + (right ? -4 : 4)} y={L.top - 32 + i * 13} text-anchor={right ? "end" : "start"}>{name(r.id)} {meta.fmt(r.v)}</text>
            {/each}
            {#each L.sw as p (p.id)}
              {@const m = d.marks.find((k) => k.id === p.id)}
              {#if !m}
                <circle class="dot" cx={p.x} cy={L.mid + p.dy} r={R} fill={L.col(p.v)} role="presentation"
                  onpointerenter={() => (hover = { x: p.x, y: L.mid + p.dy, name: name(p.id), value: meta.fmt(p.v) })} onpointerleave={() => (hover = null)} />
              {/if}
            {/each}
            {#each d.marks as m}
              {@const p = L.sw.find((q) => q.id === m.id)}
              {@const cx = L.sx(m.v)}
              {@const cy = p ? L.mid + p.dy : L.mid}
              <line class="lead {m.cls}" x1={cx} x2={cx} y1={cy} y2={L.h - AXIS} />
              <circle class="mark" {cx} {cy} r={R + 1} fill={p ? L.col(m.v) : "var(--surface)"} />
              <circle class="ring {m.cls}" {cx} {cy} r={R + 4} />
            {/each}
            {#if hover}
              <g class="hov" transform="translate({hover.x},{hover.y - 12})"><text text-anchor={hover.x < 130 ? "start" : hover.x > width - 130 ? "end" : "middle"} x={hover.x < 130 ? -6 : hover.x > width - 130 ? 6 : 0}>{hover.name}: {hover.value}</text></g>
            {/if}
          </svg>
          <ul class="keys">
            {#each d.marks as m}<li><i class="dot {m.cls}"></i><b>{name(m.id)}</b> {meta.fmt(m.v)}</li>{/each}
            <li><i class="dot peer"></i><span>Other {d.noun}, low to high<span data-export-skip>; hover a dot for its name</span></span></li>
          </ul>
        {:else}
          <p class="empty">Not published for these areas in {app.v}.</p>
        {/if}
      {:catch e}
        <p class="error" role="alert">Could not load the areas: {e instanceof Error ? e.message : e}</p>
      {/await}
    </div>
    <p class="src">Source: {meta.source}.{#await data then d}{#if d?.refs.length}{" "}Dashed lines are the county, region and state.{/if}{/await}</p>
  {/if}
</dialog>

<style>
  .spread { width: min(860px, calc(100vw - 32px)); max-height: calc(100vh - 32px); border: 1px solid var(--border); border-radius: 16px; background: var(--surface); color: var(--text); box-shadow: var(--shadow); padding: 18px 20px 14px; }
  .spread::backdrop { background: color-mix(in srgb, var(--text) 35%, transparent); }
  .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 8px; }
  h2 { font: 700 1.15rem/1.2 var(--f-display); }
  .sub { margin: 2px 0 0; font-size: 0.8rem; color: var(--muted); }
  .x { border: 0; background: transparent; color: var(--muted); border-radius: 8px; padding: 6px; display: grid; place-items: center; cursor: pointer; }
  .x:hover { background: var(--surface-2); color: var(--text); }
  .x:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  svg { display: block; overflow: visible; }
  .grid { stroke: var(--border); }
  .tick { font-size: 11px; fill: var(--muted); font-variant-numeric: tabular-nums; }
  .ref { stroke: var(--muted); stroke-dasharray: 3 3; }
  .reflab { font-size: 11px; fill: var(--muted); }
  .ghost .gd, .ghost .bar { fill: color-mix(in srgb, var(--muted) 30%, transparent); animation: pulse 1.4s ease-in-out infinite; }
  .ghost-keys { display: flex; gap: 6px 18px; margin: 10px 0 0; height: 21px; align-items: center; }
  .ghost-keys i { display: block; width: 90px; height: 11px; border-radius: 6px; background: color-mix(in srgb, var(--muted) 30%, transparent); animation: pulse 1.4s ease-in-out infinite; }
  @keyframes pulse { 50% { opacity: 0.45; } }
  @media (prefers-reduced-motion: reduce) { .ghost .gd, .ghost .bar, .ghost-keys i { animation: none; } }
  .dot { stroke: var(--surface); stroke-width: 1; cursor: default; }
  .dot:hover { stroke: var(--text); stroke-width: 2; }
  .mark { stroke: var(--surface); stroke-width: 1.5; }
  .ring { fill: none; stroke-width: 2.5; }
  .ring.sel { stroke: var(--text); }
  .ring.cmp { stroke: var(--cmp); }
  .lead { stroke-width: 1.5; }
  .lead.sel { stroke: var(--text); }
  .lead.cmp { stroke: var(--cmp); }
  .hov text { font: 600 12px var(--f-body); fill: var(--text); paint-order: stroke; stroke: var(--surface); stroke-width: 4px; }
  .keys { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 0.8rem; color: var(--muted); }
  .keys li { display: inline-flex; align-items: center; gap: 6px; }
  .keys b { color: var(--text); font-weight: 600; }
  .keys .dot.sel { background: transparent; border: 2.5px solid var(--text); box-sizing: border-box; }
  .keys .dot.cmp { background: transparent; border: 2.5px solid var(--cmp); box-sizing: border-box; }
  .acts { display: flex; align-items: center; gap: 4px; }
  .keys .dot.peer { width: 48px; border-radius: 99px; background: linear-gradient(90deg, #440154, #3b528b, #21918c, #5ec962, #fde725); }
  .src { margin: 10px 0 0; font-size: 0.72rem; color: var(--muted); }
  .empty { color: var(--muted); }
</style>
