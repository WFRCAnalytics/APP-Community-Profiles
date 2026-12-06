<script lang="ts">
  // The loading screen, drawn as the app it is about to become: the rail, an area plate for the WFRC region (drawn as on the Overview
  // plate: the region a raised tile among the counties, its outline drawing once while the counties fade in) and the white sheet with the panels still to come. The load steps are ticks,
  // like the year timeline, and the line under them names the step under way.
  import { onMount } from "svelte";
  import { app } from "../lib/app.svelte";
  import { geojson } from "../lib/data";
  import { plate, type Plate } from "../lib/plate";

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

  let i = $state(0);
  let pic = $state.raw<Plate | null>(null);
  onMount(() => {
    const t = setInterval(() => (i = (i + 1) % WORDS.length), 1800);
    Promise.all([geojson("aog"), geojson("county")]).then(([aog, counties]) => {
      const region = aog.features.find((f: any) => f.properties.id === "aog-wfrc") ?? aog.features[0];
      if (region) pic = plate({ shape: region.geometry, neighbours: counties.features.map((f: any) => f.geometry), width: 760, height: 360, fill: 0.78, count: 0 });
    }).catch(() => {});
    return () => clearInterval(t);
  });

  const step = $derived(STEPS.find((s) => !app.loaded.includes(s.id)) ?? STEPS.at(-1)!);
</script>

<div class="sp">
  <div class="rail-sk" aria-hidden="true">{#each Array(10) as _}<i></i>{/each}</div>
  <div class="col">
    <section class="sp-plate">
      {#if pic}
        <svg class="rings" viewBox="0 0 {pic.width} {pic.height}" preserveAspectRatio="xMaxYMid meet" aria-hidden="true" focusable="false">
          <defs>
            <filter id="sp-lift" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="7" stdDeviation="8" flood-color="#000" flood-opacity="0.45" /></filter>
          </defs>
          <g class="nbrs">{#each pic.others as d}<path {d} class="county" />{/each}</g>
          <path d={pic.shape} class="tile" />
          <path d={pic.shape} pathLength="1" class="shape" />
        </svg>
      {/if}
      <p class="hl" aria-hidden="true">
        <span class="lead">Getting to know your</span>
        {#key i}<span class="word">{WORDS[i]}</span>{/key}
      </p>
      <div class="steps" aria-hidden="true">
        {#each STEPS as s}<i class:on={app.loaded.includes(s.id)} class:now={s.id === step.id}></i>{/each}
      </div>
      <p class="step" role="status" aria-live="polite"><span class="sr-only">Loading the profiles. </span>{step.text}…</p>
    </section>
    <div class="sheet-sk" aria-hidden="true">
      <div class="pane wide"><b></b><span class="block"></span></div>
      <div class="stack">
        <div class="pane"><b></b><span class="block"></span></div>
        <div class="pane"><b></b><span class="block"></span></div>
      </div>
    </div>
  </div>
</div>

<style>
  .sp { display: grid; grid-template-columns: 88px minmax(0, 1fr); min-height: calc(100vh - 64px); }
  .rail-sk { display: flex; flex-direction: column; align-items: center; gap: 30px; padding: 22px 0; }
  .rail-sk i { width: 22px; height: 22px; border-radius: 7px; background: var(--salt-4); }
  .col { display: flex; flex-direction: column; min-width: 0; }

  .sp-plate { position: relative; isolation: isolate; overflow: hidden; padding: 30px 28px 34px 8px; color: var(--salt); min-height: 300px; }
  .rings { position: absolute; right: 24px; top: 0; width: min(58%, 760px); height: 100%; overflow: visible; z-index: -1; -webkit-mask-image: linear-gradient(to right, transparent, #000 34%); mask-image: linear-gradient(to right, transparent, #000 34%); }
  /* One entrance: the outline draws, then the tile fills and lifts while the counties fade in around it. */
  .rings path { stroke-linejoin: round; }
  .county { fill: rgb(255 255 255 / 11%); stroke: var(--frame); stroke-width: 1.6; }
  .nbrs { opacity: 0; animation: appear 0.9s ease-out 0.9s forwards; }
  .tile { fill: color-mix(in srgb, var(--sel) 34%, var(--frame)); stroke: none; opacity: 0; animation: lift 0.8s ease-out 0.8s forwards; }
  .shape { fill: none; stroke: #fff; stroke-opacity: 0.95; stroke-width: 2; stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 1.2s cubic-bezier(0.3, 0.7, 0.2, 1) forwards; }
  @keyframes draw { to { stroke-dashoffset: 0; } }
  @keyframes appear { to { opacity: 1; } }
  @keyframes lift { from { opacity: 0; filter: none; } to { opacity: 1; filter: url(#sp-lift); } }

  .hl { margin: 0; display: flex; flex-direction: column; gap: 6px; color: var(--salt); }
  .lead { font: 400 clamp(18px, 2vw, 22px)/1.2 var(--f-body); color: var(--salt-2); letter-spacing: 0; }
  .word { display: block; font: 800 clamp(44px, 6.2vw, 84px)/0.95 var(--f-display); letter-spacing: -0.03em; animation: rise 0.45s cubic-bezier(0.2, 0.8, 0.2, 1); }
  @keyframes rise { from { opacity: 0; transform: translateY(0.25em); } to { opacity: 1; transform: none; } }

  .steps { display: flex; align-items: flex-end; gap: 22px; height: 26px; margin-top: 34px; }
  .steps i { width: 3px; height: 12px; border-radius: 2px; background: var(--salt-3); transition: height 0.3s ease, background-color 0.3s ease; }
  .steps i.on { background: #fff; height: 18px; }
  .steps i.now { background: #fff; height: 24px; animation: pulse 1.2s ease-in-out infinite; }
  @keyframes pulse { 50% { opacity: 0.35; } }
  .step { margin: 12px 0 0; font-size: 15px; color: var(--salt-2); }

  .sheet-sk { flex: 1; display: grid; grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr); gap: 1px; background: var(--border); border-radius: 22px 0 0 0; overflow: hidden; min-height: 420px; }
  .stack { display: grid; grid-template-rows: 1fr 1fr; gap: 1px; }
  .pane { background: var(--surface); padding: 24px 28px; display: flex; flex-direction: column; gap: 18px; }
  .pane b { display: block; width: 46%; height: 20px; border-radius: 6px; background: var(--surface-2); }
  .pane .block { flex: 1; min-height: 120px; border-radius: 10px; background: linear-gradient(100deg, var(--surface-2) 30%, var(--raised) 50%, var(--surface-2) 70%); background-size: 300% 100%; animation: shimmer 1.6s linear infinite; }
  @keyframes shimmer { to { background-position: -300% 0; } }

  @media (max-width: 1000px) {
    .sp { grid-template-columns: minmax(0, 1fr); }
    .rail-sk { display: none; }
    .sp-plate { padding: 22px 16px 28px; min-height: 260px; }
    .rings { width: 100%; right: -30%; opacity: 0.7; }
    .sheet-sk { grid-template-columns: minmax(0, 1fr); border-radius: 18px 18px 0 0; }
    .stack { display: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .shape { animation: none; stroke-dashoffset: 0; }
    .nbrs, .tile { animation: none; opacity: 1; }
    .tile { filter: url(#sp-lift); }
    .word, .steps i.now, .pane .block { animation: none; }
  }
</style>
