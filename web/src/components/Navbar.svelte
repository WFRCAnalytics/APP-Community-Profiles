<script lang="ts">
  // The top of the frame: the WFRC logo and name, the area search, the PDF report as the one filled button, a Help menu (tour and
  // documentation), the theme and the source code.
  import { app } from "../lib/app.svelte";
  import { theme } from "../lib/theme.svelte";
  import logoWhite from "../assets/wfrc-white.png";
  import tdmWhite from "../assets/wf-tdm-white.png";
  import tdmColor from "../assets/wf-tdm-color.png";
  import { TDM_ID, logoOn } from "../lib/brand";
  import Icon from "./Icon.svelte";
  import ReportButton from "./ReportButton.svelte";
  import { layer } from "../lib/layer.svelte";
  import { replayTour } from "../lib/tour";
  import { showDraft } from "../lib/release";

  const themeName = $derived(theme.pref === "system" ? "Auto" : theme.pref === "light" ? "Light" : "Dark");
  const themeIcon = $derived(theme.pref === "system" ? "monitor" : theme.pref === "light" ? "sun" : "moon");
  // The travel demand model region shows the model's own logo, in whichever version contrasts with the bar (the bar's color is the
  // theme's --frame).
  const tdm = $derived(app.selected?.id === TDM_ID);
  const tdmLogo = $derived.by(() => {
    theme.resolved; // the bar's color changes with the theme
    const bar = getComputedStyle(document.documentElement).getPropertyValue("--frame").trim();
    return /^#[0-9a-f]{6}$/i.test(bar) && logoOn(bar) === "color" ? tdmColor : tdmWhite;
  });
  let help = $state(false);
  let box: HTMLDivElement | undefined = $state();
  const pick = (f: () => void) => { help = false; f(); };
</script>

<svelte:window onpointerdown={(e) => { if (help && box && !box.contains(e.target as Node)) help = false; }} onkeydown={(e) => {
  if (help && e.key === "Escape") help = false;
  // "/" opens the area search, unless the reader is typing somewhere or a dialog is open.
  const t = e.target as HTMLElement | null;
  const typing = !!t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));
  if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !typing && !document.querySelector("dialog[open]") && app.picker !== "area") { e.preventDefault(); app.picker = "area"; }
}} />

<header class="nav">
  <a class="logo-link" href={tdm ? "https://wfrc.utah.gov/wftdm-docs" : "https://wfrc.utah.gov"} aria-label={tdm ? "WF-TDM, the Wasatch Front travel demand model (documentation at wfrc.utah.gov/wftdm-docs)" : "Wasatch Front Regional Council (wfrc.utah.gov)"}>
    {#if tdm}<img class="wfrc-logo" src={tdmLogo} alt="" width="124" height="30" />{:else}<img class="wfrc-logo" src={logoWhite} alt="" width="53" height="30" />{/if}
  </a>
  <h1 class="brand">Community Profiles</h1>
  {#if showDraft}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <span class="draft" tabindex="0" role="note" data-hint="Not every number has been checked yet" aria-label="Draft: not every number has been checked yet">Draft</span>
  {/if}
  <button class="field-btn" id="area-field" aria-keyshortcuts="/" data-tour="search" aria-haspopup="dialog" aria-expanded={app.picker === "area"} onclick={() => (app.picker = app.picker === "area" ? null : "area")}>
    <Icon name="search" size={18} />
    <span class="grow">Search or browse areas</span>
    <kbd class="kbd" aria-hidden="true">/</kbd>
  </button>
  <ReportButton />
  <div class="help" bind:this={box}>
    <button class="btn-ghost" aria-haspopup="menu" aria-expanded={help} onclick={() => (help = !help)}><Icon name="help" size={18} /><span>Help</span></button>
    {#if help}
      <div class="menu" role="menu">
        <button role="menuitem" onclick={() => pick(() => layer.show())}><Icon name="sources" size={16} />Sources for this page</button>
        <button role="menuitem" onclick={() => pick(replayTour)}><Icon name="help" size={16} />Take the tour</button>
        <button role="menuitem" onclick={() => pick(() => (app.page = app.page === "methods" ? "" : "methods"))}><Icon name="info" size={16} />{app.page === "methods" ? "Back to the data" : "Documentation"}</button>
      </div>
    {/if}
  </div>
  <button class="btn-ghost icon-btn" onclick={() => theme.cycle()} aria-label="Theme: {themeName}" data-hint="Theme: {themeName}. Click to change" data-hint-at="end"><Icon name={themeIcon} size={18} /></button>
  <a class="btn-ghost icon-btn gh" href="https://github.com/WFRCAnalytics/APP-Community-Profiles" target="_blank" rel="noopener" aria-label="Source code and data on GitHub" data-hint="Source code and data on GitHub" data-hint-at="end"><Icon name="github" size={18} /></a>
</header>

<style>
  .logo-link { flex: none; display: block; border-radius: 4px; }
  .logo-link:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
  .kbd { flex: none; display: inline-grid; place-items: center; min-width: 22px; height: 22px; padding: 0 6px; border-radius: 6px; border: 1px solid var(--salt-3); color: var(--salt-2); font: 600 12px/1 var(--f-body); }
  @media (max-width: 1000px) { .kbd { display: none; } }
  .help { position: relative; flex: none; }
  .menu { position: absolute; right: 0; top: calc(100% + 6px); z-index: 60; min-width: 220px; background: var(--surface); color: var(--text); border: 1px solid var(--border); border-radius: 12px; padding: 6px; box-shadow: var(--shadow); display: flex; flex-direction: column; }
  .menu button { display: flex; align-items: center; gap: 10px; border: 0; background: transparent; padding: 0 10px; min-height: 42px; border-radius: 8px; text-align: left; font-size: 15px; color: var(--text); }
  .menu button:hover, .menu button:focus-visible { background: var(--surface-2); outline: none; }
  .menu :global(svg) { color: var(--muted); }
  @media (max-width: 1000px) { .gh { display: none; } }
</style>
