<script lang="ts">
  // The map as its own tool: every area of one kind (or the census tracts) shaded by one variable, or by two as a 3 × 3 map.
  import Icon from "../components/Icon.svelte";
  import MapCard from "../components/MapCard.svelte";
  import { app } from "../lib/app.svelte";
  import { BY_ID } from "../lib/indicators";
  import { EXPORT_DPI, cardSvg, save, svgToPng } from "../lib/export";
  import { slug } from "../lib/format";

  let mapVar = $state("median_income");
  let plural = $state("counties");
  let full = $state(false);
  let heading = $state("");
  let growth = $state(false);
  let card: HTMLElement | undefined = $state();
  let mapCard: ReturnType<typeof MapCard> | undefined = $state();
  let busy = $state(false);
  // Downloads of the panel as shown (title, map, legend, scale, attribution, source): a PNG with the map rendered afresh at 300 dpi;
  // an SVG with the areas as vector shapes and no basemap (editable in Illustrator, Inkscape or PowerPoint); or every area's value
  // as CSV.
  let menu = $state(false);
  async function download(kind: "png" | "svg" | "csv") {
    menu = false;
    if (!card || !mapCard) return;
    const name = slug(`${heading || BY_ID[mapVar].label} ${plural} ${app.selected?.label ?? ""}`);
    if (kind === "csv") { save(new Blob([mapCard.csv()], { type: "text/csv;charset=utf-8" }), `${name}.csv`); return; }
    busy = true;
    try {
      const images = kind === "png" ? await mapCard.snapshot(EXPORT_DPI / 96) : mapCard.vector();
      const foot = `${app.refs.map((r) => r.label).join(" compared with ")}. WFRC Community Profiles.${kind === "svg" ? " Basemap not included." : ""}`;
      // The SVG has no basemap, so it carries no basemap credit either.
      if (kind === "svg") card.classList.add("no-basemap");
      const { svg, width, height } = await cardSvg(card, foot, images).finally(() => card?.classList.remove("no-basemap"));
      save(kind === "png" ? await svgToPng(svg, width, height) : new Blob([svg], { type: "image/svg+xml" }), `${name}.${kind}`);
    } catch (e) {
      console.error(e);
      alert(`Could not make the image: ${e instanceof Error ? e.message : e}`);
    } finally {
      busy = false;
    }
  }
</script>

<div class="tab">
  <section class="pn" class:full style="flex:1" aria-label="Area map" data-tour="map" bind:this={card}>
    <div class="pn-head"><h3>{heading || BY_ID[mapVar].label} across {plural}</h3>
      <span class="acts">
      <span class="dl">
        <button class="sq" onclick={() => (menu = !menu)} disabled={busy} aria-haspopup="menu" aria-expanded={menu} aria-label="Download the map" data-hint={busy ? "Making the image…" : "Download"}><Icon name="download" size={14} /></button>
        {#if menu}
          <div class="dl-menu" role="menu">
            <button role="menuitem" onclick={() => download("png")}>PNG <span>image, 300 dpi</span></button>
            <button role="menuitem" onclick={() => download("svg")}>SVG <span>areas as shapes, no basemap</span></button>
            <button role="menuitem" onclick={() => download("csv")}>CSV <span>every area's value</span></button>
          </div>
        {/if}
      </span>
      <button class="sq" data-tour="map-expand" onclick={() => (full = !full)} aria-label={full ? "Exit full screen" : "Expand the map to full screen"} data-hint={full ? "Exit full screen" : "Full screen"}><Icon name={full ? "minimize" : "maximize"} size={14} /></button></span>
    </div>
    <div class="pn-body"><div style="position:absolute;inset:0;border-radius:10px;overflow:hidden"><MapCard bind:this={mapCard} bind:idX={mapVar} bind:plural bind:heading bind:growth /></div></div>
    {#if growth && app.selected?.type !== "place"}
      <p class="src">Source: Kem C. Gardner Policy Institute, State and County Projections 2025–2065, baseline (total population, households, total jobs). Change from 2025 to 2065; the year control does not apply.</p>
    {:else if growth}
      <p class="src">Source: WFRC travel demand model projections, 2023 Regional Transportation Plan (traffic analysis zone layers: residents of households, households, all jobs). A city takes the zones of the WFRC city area of its name, which can reach past the city limits, or, with no city area of its name, the zones whose center lies in it; a county is the sum of the zones in it. For residents and households of the cities and counties in WFRC's Wasatch Choice progress measures (Davis, Salt Lake, Utah and Weber counties and their cities), WFRC's published figures from the same model are used. Cities with too few zones have no data. Change from 2024 to 2050; the year control does not apply.</p>
    {:else}
      <p class="src">Source: {app.acs}. <span data-export-skip>Pick one or two variables, or switch to tracts.{" "}</span>Census redrew tracts in 2020, so before then a tract that was split or merged has no value.<span data-export-skip>{" "}How to read it is in the documentation.</span></p>
    {/if}
  </section>
</div>

<svelte:window onkeydown={(e) => { if (e.key === "Escape") { if (menu) menu = false; else if (full) full = false; } }} onclick={(e) => { if (menu && !(e.target as Element).closest?.(".dl")) menu = false; }} />

<style>
  .sq { border: 0; background: transparent; color: var(--muted); padding: 4px; border-radius: 6px; display: inline-flex; cursor: pointer; }
  .sq:hover { color: var(--text); }
  .sq:disabled { opacity: 0.5; cursor: progress; }
  .acts { display: inline-flex; gap: 2px; }
  .sq:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  /* height: auto overrides the fixed panel height (app.css, !important), so the full-screen map fills the window. */
  .pn.full { position: fixed; inset: 0; z-index: 50; border-radius: 0; padding: 14px 18px; height: auto !important; }
  @media (max-width: 1000px) { .pn { min-height: 560px; } }
</style>
