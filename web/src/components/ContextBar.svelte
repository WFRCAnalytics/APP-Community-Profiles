<script lang="ts">
  // One line above every tab: a small map of the area within the state, its name and kind, the area it is compared with, and a
  // compact year control. The year is a button that opens the slider, with Play beside it, so time stays at hand without taking the
  // page's attention.
  import { onDestroy } from "svelte";
  import { app } from "../lib/app.svelte";
  import { geojson } from "../lib/data";
  import { TYPE_LABEL } from "../lib/indicators";
  import { silhouette } from "../lib/place";
  import Icon from "./Icon.svelte";

  const mark = $derived.by(async () => {
    const sel = app.selected, cmp = app.compare;
    if (!sel) return null;
    const [state, shapes, others] = await Promise.all([geojson("state"), geojson(sel.type), cmp ? geojson(cmp.type) : null]);
    const one = (fc: any, id: string) => fc?.features.find((f: any) => f.properties.id === id) ?? null;
    return silhouette({ state: state.features[0], shape: one(shapes, sel.id), other: cmp && cmp.type !== "state" ? one(others, cmp.id) : null, width: 34, height: 44 });
  });

  const first = $derived(app.years[0] ?? 2009);
  const last = $derived(app.years.at(-1) ?? 2024);
  let playing = $state(false);
  let open = $state(false);
  let box: HTMLDivElement | undefined = $state();
  let timer: ReturnType<typeof setInterval> | undefined;
  function stop() { clearInterval(timer); playing = false; }
  function toggle() {
    if (playing) return stop();
    playing = true;
    if (app.v >= last) app.v = first;
    timer = setInterval(() => { if (app.v >= last) stop(); else app.v += 1; }, 900);
  }
  onDestroy(stop);
  const ticks = $derived([0, 1, 2, 3, 4, 5].map((i) => Math.round(first + ((last - first) * i) / 5)));
  const outside = (e: PointerEvent) => { if (open && box && !box.contains(e.target as Node)) open = false; };
  const esc = (e: KeyboardEvent) => { if (open && e.key === "Escape") { open = false; box?.querySelector<HTMLButtonElement>(".yr-btn")?.focus(); } };
</script>

<svelte:window onpointerdown={outside} onkeydown={esc} />

<div class="card ctx">
  {#await mark then m}
    {#if m}
      <svg class="mark" class:solo={!app.compare} viewBox="0 0 {m.width} {m.height}" aria-hidden="true" focusable="false">
        <path class="state" d={m.state} />
        {#if m.other}<path class="other" d={m.other} />{/if}
        {#if m.shape}<path class="shape" d={m.shape} />{/if}
        {#if m.ring}<circle class="ring" cx={m.ring.cx} cy={m.ring.cy} r="5" />{/if}
      </svg>
    {/if}
  {/await}
  <h2 class="ctx-name">{app.selected?.label}{#if app.selectedGeo}<span class="ctx-kind">{TYPE_LABEL[app.selectedGeo.geo_type]}{#if app.selectedGeo.organization}, {app.selectedGeo.organization}{/if}</span>{/if}</h2>
  {#if app.compare}
    <span class="cmp-pill" data-tour="compare"><i class="dot cmp"></i>Compared with <b>{app.compare.label}</b>
      <button onclick={() => (app.picker = "compare")} aria-label="Change the area to compare with"><Icon name="chevron" size={14} /></button>
      <button onclick={() => app.setCompare("")} aria-label="Stop comparing"><Icon name="x" size={14} /></button>
    </span>
  {:else}
    <button class="cmp-pill" data-tour="compare" onclick={() => (app.picker = "compare")}><Icon name="plus" size={14} />Compare with another area</button>
  {/if}
  <div style="flex:1"></div>
  <div class="yr" data-tour="year" bind:this={box}>
    <button class="yr-btn" aria-expanded={open} aria-controls="yr-pop" onclick={() => (open = !open)} title="Change the year">
      <span class="yr-lab">Year</span><b>{app.v}</b><Icon name="chevron" size={14} />
    </button>
    <button class="yr-play" onclick={toggle} aria-label={playing ? "Pause" : "Play through the years"} title={playing ? "Pause" : "Play through the years"}><Icon name={playing ? "pause" : "play"} size={13} /></button>
    {#if open}
      <div class="yr-pop" id="yr-pop">
        <label for="year">American Community Survey 5-year estimate ending in <b>{app.v}</b></label>
        <input id="year" type="range" min={first} max={last} step="1" value={app.v} oninput={(e) => (app.v = +e.currentTarget.value)} />
        <div class="ticks">{#each ticks as t}<span>{t}</span>{/each}</div>
      </div>
    {/if}
  </div>
</div>
