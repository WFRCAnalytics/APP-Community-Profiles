<script lang="ts">
  // The loading screen, built from the app's own layout so the hand-off is seamless: the real rail (dimmed until ready), the Overview
  // plate with the WFRC region drawn exactly as the plate draws it (the default area, so the map stays put when the app arrives), a
  // row of figure placeholders where the key figures will be, and the Overview's panel grid. Only the headline and the load steps
  // are its own: the steps are ticks like the year timeline, and the line under them names the step under way.
  import { onMount } from "svelte";
  import { app, TABS } from "../lib/app.svelte";
  import { geojson } from "../lib/data";
  import { plate, type Plate } from "../lib/plate";
  import Icon from "./Icon.svelte";

  // The status line follows the real load; each entry is shown while that step is under way.
  const STEPS = [
    { id: "engine", text: "Starting the data engine" },
    { id: "site", text: "Reading the site settings" },
    { id: "areas", text: "Finding counties, cities and neighborhoods" },
    { id: "census", text: "Counting people" },
    { id: "jobs", text: "Following the commute" },
    { id: "wages", text: "Adding up jobs and wages" },
  ];
  const WORDS = ["communities", "neighborhoods", "places", "people"];
  const SHORT: Record<string, string> = { income: "Income", jobs: "Jobs" }; // as in RailNav

  let i = $state(0);
  let pic = $state.raw<Plate | null>(null);
  onMount(() => {
    const t = setInterval(() => (i = (i + 1) % WORDS.length), 1800);
    // The same picture the Overview plate draws for the region (ContextBar): same size, fit and neighbours.
    Promise.all([geojson("aog"), geojson("county")]).then(([aog, counties]) => {
      const region = aog.features.find((f: any) => f.properties.id === "aog-wfrc") ?? aog.features[0];
      if (region) pic = plate({ shape: region.geometry, neighbours: counties.features.map((f: any) => f.geometry), width: 720, height: 250, fill: 0.66, count: 0 });
    }).catch(() => {});
    return () => clearInterval(t);
  });

  const step = $derived(STEPS.find((s) => !app.loaded.includes(s.id)) ?? STEPS.at(-1)!);
</script>

<div class="shell-body sp">
  <nav class="rail short sp-rail" aria-hidden="true" inert>
    {#each TABS as t, k}<button class:later={k >= 4} tabindex="-1"><Icon name={t.icon} size={20} /><span>{SHORT[t.id] ?? t.label}</span></button>{/each}
    <button class="more" tabindex="-1"><Icon name="more" size={20} /><span>More</span></button>
  </nav>
  <main class="work">
    <section class="ctx full" aria-label="Loading">
      <div class="plate">
        <div class="plate-who">
          <p class="hl" aria-hidden="true">
            <span class="lead">Getting to know your</span>
            {#key i}<span class="word">{WORDS[i]}</span>{/key}
          </p>
          <div class="steps" aria-hidden="true">
            {#each STEPS as s}<i class:on={app.loaded.includes(s.id)} class:now={s.id === step.id}></i>{/each}
          </div>
          <p class="step" role="status" aria-live="polite"><span class="sr-only">Loading the profiles. </span>{step.text}…</p>
        </div>
        <div class="plate-art" aria-hidden="true">
          {#if pic}
            <svg viewBox="0 0 {pic.width} {pic.height}" preserveAspectRatio="xMidYMid slice" focusable="false">
              <defs><filter id="sp-lift" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#000" flood-opacity="0.45" /></filter></defs>
              <g class="enter-nbrs">{#each pic.others as d}<path {d} class="nbr" />{/each}</g>
              <path d={pic.shape} class="enter-tile" />
              <path d={pic.shape} pathLength="1" class="enter-line" />
            </svg>
          {/if}
        </div>
      </div>
      <div class="plate-figs">
        <div class="tiles sp-tiles" aria-hidden="true">{#each Array(6) as _}<div class="tile"><b></b><i></i><s></s></div>{/each}</div>
      </div>
    </section>
    <div class="screen" aria-hidden="true">
      <div class="tab">
        <div class="g sp-g" style="grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) minmax(0,1fr)">
          <div class="pn pane tall"><b></b><span class="block"></span></div>
          <div class="pn pane"><b></b><span class="block"></span></div>
          <div class="pn pane"><b></b><span class="block"></span></div>
        </div>
      </div>
    </div>
  </main>
</div>

<style>
  /* The rail is the real one, dimmed and inert until the app is ready. */
  .sp-rail { opacity: 0.55; }

  /* The map: drawn as on the Overview plate (app.css .plate-art), with one entrance: the outline draws, then the tile fills and lifts
     while the counties fade in. */
  .enter-nbrs { opacity: 0; animation: appear 0.9s ease-out 0.9s forwards; }
  .enter-tile { fill: color-mix(in srgb, var(--sel) 34%, var(--frame)); opacity: 0; animation: lift 0.8s ease-out 0.8s forwards; }
  .enter-line { fill: none; stroke: #fff; stroke-opacity: 0.95; stroke-width: 2; stroke-linejoin: round; stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 1.2s cubic-bezier(0.3, 0.7, 0.2, 1) forwards; }
  @keyframes draw { to { stroke-dashoffset: 0; } }
  @keyframes appear { to { opacity: 1; } }
  @keyframes lift { from { opacity: 0; filter: none; } to { opacity: 1; filter: url(#sp-lift); } }

  /* The headline sits where the area's name will, at the same size. */
  .hl { margin: 0; display: flex; flex-direction: column; gap: 6px; color: var(--salt); }
  .lead { font: 400 clamp(18px, 2vw, 22px)/1.2 var(--f-body); color: var(--salt-2); }
  .word { display: block; font: 800 clamp(40px, 5vw, 68px)/0.96 var(--f-display); letter-spacing: -0.03em; animation: rise 0.45s cubic-bezier(0.2, 0.8, 0.2, 1); }
  @keyframes rise { from { opacity: 0; transform: translateY(0.25em); } to { opacity: 1; transform: none; } }
  .steps { display: flex; align-items: flex-end; gap: 22px; height: 26px; margin-top: 30px; }
  .steps i { width: 3px; height: 12px; border-radius: 2px; background: var(--salt-3); transition: height 0.3s ease, background-color 0.3s ease; }
  .steps i.on { background: #fff; height: 18px; }
  .steps i.now { background: #fff; height: 24px; animation: pulse 1.2s ease-in-out infinite; }
  @keyframes pulse { 50% { opacity: 0.35; } }
  .step { margin: 12px 0 0; font-size: 15px; color: var(--salt-2); }

  /* Placeholders where the six key figures will be: label, value, change, on the same grid as the figures. */
  .sp-tiles { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .sp-tiles .tile { display: flex; flex-direction: column; gap: 10px; padding: 16px 18px 18px; }
  .sp-tiles b, .sp-tiles i, .sp-tiles s { display: block; border-radius: 6px; background: var(--salt-4); }
  .sp-tiles b { width: 55%; height: 13px; }
  .sp-tiles i { width: 75%; height: 30px; }
  .sp-tiles s { width: 62%; height: 12px; margin-bottom: 26px; }
  @media (max-width: 1240px) and (min-width: 1001px) { .sp-tiles { grid-template-columns: repeat(3, minmax(0, 1fr)); } }

  /* The Overview's panels, still to come. */
  .pane { gap: 18px; }
  .pane b { display: block; width: 46%; height: 20px; border-radius: 6px; background: var(--surface-2); }
  .pane .block { flex: 1; min-height: 120px; border-radius: 10px; background: linear-gradient(100deg, var(--surface-2) 30%, var(--raised) 50%, var(--surface-2) 70%); background-size: 300% 100%; animation: shimmer 1.6s linear infinite; }
  .tall { grid-row: 1 / span 2; }
  @keyframes shimmer { to { background-position: -300% 0; } }

  /* The plate is as tall as its content: here, as tall as the default view's (the WFRC region, whose subtitle and compare control
     take two lines on a desktop and three between 1001 and 1240 px), so the figures do not move when the app arrives. */
  .plate-who { min-height: 211px; box-sizing: border-box; }
  @media (max-width: 1240px) and (min-width: 1001px) { .plate-who { min-height: 220px; } .sp-tiles .tile { height: 128px; box-sizing: border-box; } .sp-tiles .tile:nth-child(-n + 3) { height: 101px; } } /* the first row (population, households, housing units) has no peer strip for the region */
  @media (min-width: 1600px) { .plate-who { min-height: 200px; } } /* wide enough for the region's subtitle and compare on one line */

  /* On a phone the area's header (name, type, compare, latest-data line) and the figures are taller: match them so nothing jumps. */
  @media (max-width: 1000px) {
    .plate-who { min-height: 172px; box-sizing: border-box; }
    .sp-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .sp-tiles .tile { min-height: 141px; box-sizing: border-box; }
  }
  @media (prefers-reduced-motion: reduce) {
    .enter-line { animation: none; stroke-dashoffset: 0; }
    .enter-nbrs, .enter-tile { animation: none; opacity: 1; }
    .enter-tile { filter: url(#sp-lift); }
    .word, .steps i.now, .pane .block { animation: none; }
  }
</style>
