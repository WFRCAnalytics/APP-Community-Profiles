<script lang="ts">
  // The area header, on the frame. Overview has the full plate: the area's name, large, with its kind and county, the compared area,
  // the year (every 5-year estimate as a tick, with Play), and on the right, in its own space, the area's boundary with contour rings
  // and its neighbours, the compared area outlined and named in brine. Every other tab has the compact bar instead: a small map of
  // Utah marking the area, the name, the compared area and the year in one row, held at the top of the window as the page scrolls.
  // On Overview the same bar slides in once the plate has scrolled away. The tab's key figures follow (Tiles moves them here).
  import { onDestroy } from "svelte";
  import { app } from "../lib/app.svelte";
  import { areaCounties, geojson } from "../lib/data";
  import { peersOf } from "../lib/spread";
  import { TYPE_LABEL } from "../lib/indicators";
  import { plate, type Plate } from "../lib/plate";
  import { silhouette, type Silhouette } from "../lib/place";
  import Icon from "./Icon.svelte";

  let pic = $state.raw<Plate | null>(null);
  $effect(() => {
    const sel = app.selected, cmp = app.compare;
    let live = true;
    if (!sel) { pic = null; return; }
    // Areas of one or two polygons (the region, the MPO, the RPOs) sit among the counties, as on the map.
    const wide = ["aog", "mpo", "rpo"].includes(sel.type);
    Promise.all([geojson(sel.type), cmp && cmp.type !== "state" ? geojson(cmp.type) : null, wide ? geojson("county") : null]).then(([shapes, others, counties]) => {
      if (!live) return;
      const one = (fc: any, id: string) => fc?.features.find((f: any) => f.properties.id === id) ?? null;
      const shape = one(shapes, sel.id);
      // Neighbours of the same kind, except the catch-all "rest of" areas and anything too fine to read (block groups, tracts).
      const neighbours = wide ? counties.features.map((f: any) => f.geometry)
        : ["place", "county", "fws", "center"].includes(sel.type) ? shapes.features.filter((f: any) => f.properties.id !== sel.id && !String(f.properties.id).startsWith("other")).map((f: any) => f.geometry) : [];
      pic = shape ? plate({ shape: shape.geometry, neighbours, compare: cmp ? one(others, cmp.id)?.geometry : null, width: 720, height: 250, fill: 0.66, count: 0 }) : null;
    }).catch(() => { if (live) pic = null; });
    return () => { live = false; };
  });

  const first = $derived(app.years[0] ?? 2009);
  const last = $derived(app.years.at(-1) ?? 2024);
  let playing = $state(false);
  let timer: ReturnType<typeof setInterval> | undefined;
  function stop() { clearInterval(timer); playing = false; }
  function toggle() {
    if (playing) return stop();
    playing = true;
    if (app.v >= last) app.v = first;
    timer = setInterval(() => { if (app.v >= last) stop(); else app.v += 1; }, 900);
  }
  onDestroy(stop);
  // Play runs on the topic tabs only; going to Overview stops it.
  $effect(() => { if (app.tab === "overview") stop(); });
  function key(e: KeyboardEvent) {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    stop();
    app.v = Math.max(first, Math.min(last, app.v + d));
    document.getElementById(`yr-${app.v}`)?.focus();
  }
  // The subtitle: the kind of area, then where it sits. A city or town names its county; an area made of whole counties names them.
  // The organization is added only when the name and kind do not already say it.
  let where = $state("");
  $effect(() => {
    const g = app.selectedGeo, db = app.db;
    let live = true;
    where = "";
    if (!g || !db) return;
    const name = (id: string) => app.byId.get(id)?.geo_name?.replace(/ County$/, "") ?? null;
    const list = (xs: string[]) => (xs.length < 3 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
    if (g.geo_type === "place") {
      peersOf(db, "place", g.kind === "CDP", (id) => app.byId.get(id)?.kind).then((p) => {
        const c = p.countyOf.get(g.geo_id);
        if (live && c && name(c)) where = `${name(c)} County`;
      }).catch(() => {});
    } else if (g.geo_type !== "county" && g.geo_type !== "state") {
      areaCounties(db, g.geo_id).then((ids) => {
        const ns = ids.map(name).filter((x): x is string => !!x);
        if (live && ns.length) where = `${list(ns)} ${ns.length > 1 ? "counties" : "County"}`;
      }).catch(() => {});
    }
    return () => { live = false; };
  });
  const kind = $derived.by(() => {
    const g = app.selectedGeo;
    if (!g) return "";
    const label = TYPE_LABEL[g.geo_type].replace(/^WFRC region \((.*)\)$/, "$1");
    const org = g.organization && !`${g.geo_name} ${label}`.includes(g.organization) ? g.organization : "";
    return [label, where, org].filter(Boolean).join(", ");
  });

  // Where the compared area's name goes on the plate: just right of its outline, level with its middle.
  const cmpLabel = $derived.by(() => {
    if (!pic?.compare) return null;
    const n = pic.compare.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    const xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
    if (!xs.length) return null;
    return { x: Math.max(...xs) + 8, y: ys.reduce((a, b) => a + b, 0) / ys.length + 4 };
  });

  // The small map of Utah in the compact bar (version 1's mark): the area, ringed when it is too small to see, and the compared
  // area as a brine dot when it is far enough away to tell apart.
  let mark = $state.raw<Silhouette | null>(null);
  let markCmp = $state.raw<{ cx: number; cy: number } | null>(null);
  $effect(() => {
    const sel = app.selected, cmp = app.compare;
    let live = true;
    if (!sel) { mark = null; return; }
    Promise.all([geojson("state"), geojson(sel.type), cmp && cmp.type !== "state" ? geojson(cmp.type) : null]).then(([state, shapes, others]) => {
      if (!live) return;
      const one = (fc: any, id: string) => fc?.features.find((f: any) => f.properties.id === id) ?? null;
      const m = silhouette({ state: state.features[0], shape: one(shapes, sel.id), other: cmp ? one(others, cmp.id) : null, width: 34, height: 42 });
      mark = m;
      // The compared area's centre, from its drawn outline.
      const n = m.other?.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
      const xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
      const c = xs.length ? { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2 } : null;
      const self = m.ring ?? null;
      markCmp = c && self && Math.hypot(c.cx - self.cx, c.cy - self.cy) > 7 ? c : c && !self ? c : null;
    }).catch(() => { if (live) mark = null; });
    return () => { live = false; };
  });

  // Overview: scrolling turns the plate into the compact bar. `p` runs from 0 (the plate fully in view) to 1 (scrolled up under the
  // bar); the plate shrinks and fades with it and the bar fades in over the last stretch (app.css, --p), so the two read as one.
  const over = $derived(app.tab === "overview");
  let plateEl: HTMLElement | undefined = $state();
  let p = $state(0);
  const pinned = $derived(p > 0.7);
  $effect(() => {
    const el = plateEl;
    if (!over || !el) { p = 0; return; }
    let raf = 0;
    const calc = () => { raf = 0; const r = el.getBoundingClientRect(); p = Math.min(1, Math.max(0, 1 - (r.bottom - 66) / Math.max(1, r.height))); };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    calc();
    addEventListener("scroll", on, { passive: true, capture: true });
    addEventListener("resize", on);
    return () => { removeEventListener("scroll", on, { capture: true }); removeEventListener("resize", on); cancelAnimationFrame(raf); };
  });
</script>

{#snippet years(primary: boolean)}
  {#if over}
    <!-- Overview always shows the latest data, so it has no year control: only the period of the latest 5-year estimate. -->
    <div class="yr yr-static" style={primary ? "view-transition-name:ctx-year" : ""}>
      <div class="yr-lab">Latest data, 5-year estimate<b>{app.v - 4}–{app.v}</b></div>
    </div>
  {:else}
  <div class="yr" data-tour={primary ? "year" : undefined} style={primary ? "view-transition-name:ctx-year" : ""}>
    <button class="yr-play" onclick={toggle} aria-label={playing ? "Pause" : "Play through the years"} data-hint={playing ? "Pause" : "Play through the years"}><Icon name={playing ? "pause" : "play"} size={16} /></button>
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div class="tl" role="group" aria-label="Year of the 5-year estimate" onkeydown={key}>
      {#each app.years as y}
        <button id={primary ? `yr-${y}` : undefined} class:lab={(last - y) % 2 === 0 && y !== last} class:l4={(last - y) % 4 === 0 && y !== last} aria-pressed={y === app.v} aria-label="{y - 4} to {y}" tabindex={y === app.v ? 0 : -1} onclick={() => { stop(); app.v = y; }}><span>{y}</span></button>
      {/each}
    </div>
    <div class="yr-lab">5-year estimate<b>{app.v - 4}–<output>{app.v}</output></b></div>
  </div>
  {/if}
{/snippet}

{#snippet comparePill(primary: boolean)}
  {#if app.compare}
    <span class="cmp-pill" data-tour={primary ? "compare" : undefined}><i class="dot cmp"></i>Compared with <b>{app.compare.label}</b>
      <button onclick={() => (app.picker = "compare")} aria-label="Change the area to compare with"><Icon name="chevron" size={16} /></button>
      <button onclick={() => app.setCompare("")} aria-label="Stop comparing"><Icon name="x" size={16} /></button>
    </span>
  {:else}
    <button class="cmp-pill" data-tour={primary ? "compare" : undefined} onclick={() => (app.picker = "compare")}><Icon name="plus" size={16} />Compare with another area</button>
  {/if}
{/snippet}

<!-- The compact bar: the header of every tab but Overview, and on Overview a copy that slides in once the plate has scrolled away. -->
<div class="ctx-bar" class:pin={over} class:show={!over || pinned} style={over ? `--p:${p.toFixed(3)}` : undefined} inert={over && !pinned} aria-hidden={over && !pinned ? "true" : undefined}>
  {#if mark}
    <svg class="ctx-mark" viewBox="0 0 {mark.width} {mark.height}" width={mark.width} height={mark.height} aria-hidden="true" focusable="false" style={over ? "" : "view-transition-name:ctx-mark"}>
      <path class="state" d={mark.state} />
      {#if markCmp}<circle class="other" cx={markCmp.cx} cy={markCmp.cy} r="2.4" />{/if}
      {#if mark.ring}<circle class="here" cx={mark.ring.cx} cy={mark.ring.cy} r="2.4" /><circle class="ring" cx={mark.ring.cx} cy={mark.ring.cy} r="5" />{:else if mark.shape}<path class="shape" d={mark.shape} />{/if}
    </svg>
  {/if}
  <div class="ctx-bar-who">
    {#if over}<p class="ctx-bar-name">{app.selected?.label}</p>{:else}<h2 class="ctx-bar-name" style="view-transition-name:ctx-name">{app.selected?.label}</h2>{/if}
    {#if kind}<span class="ctx-bar-kind">{kind}</span>{/if}
  </div>
  {@render comparePill(!over)}
  {@render years(!over)}
</div>

<section class="ctx" class:full={over} aria-label="Area" style={over ? `--p:${p.toFixed(3)}` : undefined}>
  {#if over}
    <div class="plate" bind:this={plateEl}>
      <div class="plate-who">
        <h2 class="ctx-name" style="view-transition-name:ctx-name">{app.selected?.label}</h2>
        <!-- The subtitle and the compare control share a row (wrapping on a narrow screen). -->
        <div class="plate-sub">
          {#if kind}<span class="ctx-kind">{kind}</span>{/if}
          {@render comparePill(true)}
        </div>
        {@render years(true)}
      </div>
      <!-- The map has its own space, so nothing sits over it; it is fitted whole and fades out at its edge. -->
      <div class="plate-art" aria-hidden="true">
        {#if pic}
          <!-- A raised tile: the neighbours are faint tiles parted by thin gaps of the frame colour, the area itself a solid tile lifted
               above them on a soft shadow. -->
          <!-- Drawn wide enough to fill its column (slice crops a little top or bottom rather than leave empty sides). -->
          <svg viewBox="0 0 {pic.width} {pic.height}" preserveAspectRatio="xMidYMid slice" focusable="false">
            <defs><filter id="plate-lift" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#000" flood-opacity="0.45" /></filter></defs>
            {#each pic.others as d}<path {d} class="nbr" />{/each}
            {#if pic.compare}<path d={pic.compare} class="cmp-tile" />{/if}
            <path d={pic.shape} class="tile" filter="url(#plate-lift)" />
            {#if cmpLabel && app.compare}<text x={cmpLabel.x} y={cmpLabel.y} class="cmp-name">{app.compare.label}</text>{/if}
          </svg>
        {/if}
      </div>
    </div>
  {/if}
  <div class="plate-figs" id="plate-figs"></div>
</section>
