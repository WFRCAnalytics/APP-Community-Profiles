<script lang="ts">
  // The map as its own tool: every area of one kind (or the census tracts) shaded by one variable, or by two as a 3 × 3 map.
  import Icon from "../components/Icon.svelte";
  import MapCard from "../components/MapCard.svelte";
  import { app } from "../lib/app.svelte";
  import { BY_ID } from "../lib/indicators";

  let mapVar = $state("median_income");
  let plural = $state("counties");
  let full = $state(false);
  let heading = $state("");
  let growth = $state(false);
</script>

<div class="tab">
  <section class="pn" class:full style="flex:1" aria-label="Area map" data-tour="map">
    <div class="pn-head"><h3>{heading || BY_ID[mapVar].label} across {plural}</h3>
      <button class="sq" data-tour="map-expand" onclick={() => (full = !full)} aria-label={full ? "Exit full screen" : "Expand the map to full screen"} title={full ? "Exit full screen" : "Full screen"}><Icon name={full ? "minimize" : "maximize"} size={14} /></button>
    </div>
    <div class="pn-body"><div style="position:absolute;inset:0;border-radius:10px;overflow:hidden"><MapCard bind:idX={mapVar} bind:plural bind:heading bind:growth /></div></div>
    {#if growth}
      <p class="src">Source: WFRC travel demand model projections, 2023 Regional Transportation Plan (city-area layers: residents of households, households, all jobs). A city takes the WFRC city area of its name, which can reach past the city limits; a county is the sum of the city areas in it. For residents and households of the cities and counties in WFRC's Wasatch Choice progress measures (Davis, Salt Lake, Utah and Weber counties and their cities), WFRC's published figures from the same model are used. Cities with no city area of their own have no data. Change from 2024 to 2050; the year control does not apply.</p>
    {:else}
      <p class="src">Source: {app.acs}. Pick one or two variables, or switch to tracts. Census redrew tracts in 2020, so before then a tract that was split or merged has no value. How to read it is in the documentation.</p>
    {/if}
  </section>
</div>

<svelte:window onkeydown={(e) => { if (e.key === "Escape" && full) full = false; }} />

<style>
  .sq { border: 0; background: transparent; color: var(--muted); padding: 4px; border-radius: 6px; display: inline-flex; cursor: pointer; }
  .sq:hover { color: var(--text); }
  .sq:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .pn.full { position: fixed; inset: 0; z-index: 50; border-radius: 0; padding: 14px 18px; }
  @media (max-width: 1000px) { .pn { min-height: 560px; } }
</style>
