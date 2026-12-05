<script lang="ts">
  // The area plate, at the head of every tab on the frame: the area's name, large, with its kind and county; the area it is compared
  // with; its own boundary with contour rings and its neighbours behind; the year as a timeline of every 5-year estimate with Play; and
  // the tab's key figures (Tiles moves them here).
  import { onDestroy } from "svelte";
  import { app } from "../lib/app.svelte";
  import { areaCounties, geojson } from "../lib/data";
  import { peersOf } from "../lib/spread";
  import { TYPE_LABEL } from "../lib/indicators";
  import { plate, type Plate } from "../lib/plate";
  import Icon from "./Icon.svelte";

  let pic = $state.raw<Plate | null>(null);
  $effect(() => {
    const sel = app.selected, cmp = app.compare;
    let live = true;
    if (!sel) { pic = null; return; }
    Promise.all([geojson(sel.type), cmp && cmp.type !== "state" ? geojson(cmp.type) : null]).then(([shapes, others]) => {
      if (!live) return;
      const one = (fc: any, id: string) => fc?.features.find((f: any) => f.properties.id === id) ?? null;
      const shape = one(shapes, sel.id);
      // Neighbours of the same kind, except the catch-all "rest of" areas and anything too fine to read (block groups, tracts).
      const neighbours = ["place", "county", "fws", "center"].includes(sel.type) ? shapes.features.filter((f: any) => f.properties.id !== sel.id && !String(f.properties.id).startsWith("other")).map((f: any) => f.geometry) : [];
      pic = shape ? plate({ shape: shape.geometry, neighbours, compare: cmp ? one(others, cmp.id)?.geometry : null }) : null;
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
</script>

<section class="ctx" aria-label="Area">
  <div class="who-row">
    {#if pic}
      <svg class="rings" viewBox="0 0 {pic.width} {pic.height}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        {#each pic.rings as r}<path d={r.d} stroke="#fff" stroke-opacity={(0.2 - r.i * 0.011).toFixed(3)} stroke-width={r.i % 4 === 3 ? 1.4 : 0.8} />{/each}
        {#each pic.others as d}<path {d} stroke="#fff" stroke-opacity="0.16" stroke-width="0.8" />{/each}
        {#if pic.compare}<path d={pic.compare} style="fill:rgb(255 154 140 / 10%)" stroke="#ff9a8c" stroke-opacity="0.85" stroke-width="1.5" />{/if}
        <path d={pic.shape} style="fill:rgb(255 255 255 / 7%)" stroke="#fff" stroke-opacity="0.85" stroke-width="2" stroke-linejoin="round" />
      </svg>
    {/if}
    <div class="who">
      <h2 class="ctx-name">{app.selected?.label}</h2>
      {#if kind}<span class="ctx-kind">{kind}</span>{/if}
    </div>
    {#if app.compare}
      <span class="cmp-pill" data-tour="compare"><i class="dot cmp"></i>Compared with <b>{app.compare.label}</b>
        <button onclick={() => (app.picker = "compare")} aria-label="Change the area to compare with"><Icon name="chevron" size={16} /></button>
        <button onclick={() => app.setCompare("")} aria-label="Stop comparing"><Icon name="x" size={16} /></button>
      </span>
    {:else}
      <button class="cmp-pill" data-tour="compare" onclick={() => (app.picker = "compare")}><Icon name="plus" size={16} />Compare with another area</button>
    {/if}
  </div>
  <div class="yr" data-tour="year">
    <button class="yr-play" onclick={toggle} aria-label={playing ? "Pause" : "Play through the years"} data-hint={playing ? "Pause" : "Play through the years"}><Icon name={playing ? "pause" : "play"} size={16} /></button>
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div class="tl" role="group" aria-label="Year of the 5-year estimate" onkeydown={key}>
      {#each app.years as y}
        <button id="yr-{y}" class:lab={(last - y) % 2 === 0 && y !== last} class:l4={(last - y) % 4 === 0 && y !== last} aria-pressed={y === app.v} aria-label="{y - 4} to {y}" tabindex={y === app.v ? 0 : -1} onclick={() => { stop(); app.v = y; }}><span>{y}</span></button>
      {/each}
    </div>
    <div class="yr-lab">5-year estimate<b>{app.v - 4}–<output>{app.v}</output></b></div>
  </div>
  <div class="plate-figs" id="plate-figs"></div>
</section>
