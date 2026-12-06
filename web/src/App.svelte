<script lang="ts">
  import { onMount } from "svelte";
  import { site } from "./lib/site";
  import AreaPicker from "./components/AreaPicker.svelte";
  import ContextBar from "./components/ContextBar.svelte";
  import Methods from "./components/Methods.svelte";
  import Navbar from "./components/Navbar.svelte";
  import RailNav from "./components/RailNav.svelte";
  import Splash from "./components/Splash.svelte";
  import SourceSheet from "./components/SourceSheet.svelte";
  import SourcesPanel from "./components/SourcesPanel.svelte";
  import SpreadDialog from "./components/SpreadDialog.svelte";
  import { app } from "./lib/app.svelte";
  import { autoStartTour } from "./lib/tour";
  import Around from "./tabs/Around.svelte";
  import Economy from "./tabs/Economy.svelte";
  import Housing from "./tabs/Housing.svelte";
  import Indicators from "./tabs/Indicators.svelte";
  import MapTab from "./tabs/Map.svelte";
  import Overview from "./tabs/Overview.svelte";
  import People from "./tabs/People.svelte";

  onMount(() => { app.init(); });

  // Keep the address bar in step with the chosen area, comparison, year and tab.
  $effect(() => {
    if (!app.ready) return;
    app.type; app.id; app.cmp; app.v; app.tab; app.sub; app.page;
    app.writeHash();
  });
  // Where the cards start on the page (--g-top), so a topic tab's cards can take the rest of the window and the page fits on one
  // screen (app.css). Measured from the top of the document, so scrolling does not change it; re-measured when the header or the
  // figures change height, and on resize.
  $effect(() => {
    if (!app.ready) return;
    app.tab; app.sub; app.id; app.cmp;
    const set = () => {
      const g = document.querySelector(".tab > .g, .tab > .pn, .screen > .pn");
      if (g) document.documentElement.style.setProperty("--g-top", `${Math.round(g.getBoundingClientRect().top + scrollY)}px`);
    };
    const ro = new ResizeObserver(set);
    const ctx = document.querySelector("section.ctx");
    if (ctx) ro.observe(ctx);
    const raf = requestAnimationFrame(set);
    addEventListener("resize", set);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); removeEventListener("resize", set); };
  });
  // The tour offers itself on the homepage (the overview, with no documentation page open) once the data has loaded.
  $effect(() => { if (app.ready) return autoStartTour(); });
  $effect(() => { document.title = app.selected ? `${app.selected.label} · ${site.title}` : site.title; });
</script>

<a class="skip" href="#screen">Skip to the profile</a>
<div class="app">
  <Navbar />
  {#if app.error}
    <div class="splash"><p class="error" role="alert">The data could not be loaded: {app.error}</p></div>
  {:else if !app.ready}
    <Splash />
  {:else}
    <div class="shell-body">
      <RailNav />
      <main class="work">
        <ContextBar />
        <div class="screen" id="screen" role="tabpanel" aria-labelledby="tab-{app.tab}" data-tab={app.tab}>
          {#if app.tab === "overview"}<Overview />
          {:else if app.tab === "people"}<People />
          {:else if app.tab === "housing"}<Housing />
          {:else if app.tab === "economy"}<Economy />
          {:else if app.tab === "around"}<Around />
          {:else if app.tab === "map"}<MapTab />
          {:else}<Indicators />{/if}
        </div>
      </main>
      <AreaPicker />
      <SpreadDialog />
      <SourceSheet />
      <SourcesPanel />
      {#if app.page === "methods"}<Methods />{/if}
    </div>
  {/if}
</div>
