<script lang="ts">
  // "PDF report" in the top bar: a panel to choose what goes in the report (a preset to start from, then each section on or off and
  // in the reader's order), the page orientation, or the one-page poster; then it builds and downloads the PDF of the chosen area
  // (and the compared one). The PDF code, its fonts and the layout are fetched on the first click, so none of it loads with the app.
  import { app } from "../lib/app.svelte";
  import { formatHash } from "../lib/hash";
  import { site } from "../lib/site";
  import Icon from "./Icon.svelte";
  import { DEFAULT_SECTIONS, PRESETS, SECTIONS, pageCount } from "../report/sections";

  const KEY = "wfrc-profiles-report-orientation", FORMAT_KEY = "wfrc-profiles-report-format", SECTIONS_KEY = "wfrc-profiles-report-sections";
  type Orientation = "portrait" | "landscape";
  type Format = "document" | "poster";
  const saved = (): Orientation => {
    try { return localStorage.getItem(KEY) === "landscape" ? "landscape" : "portrait"; } catch { return "portrait"; }
  };

  const savedFormat = (): Format => {
    try { return localStorage.getItem(FORMAT_KEY) === "poster" ? "poster" : "document"; } catch { return "document"; }
  };

  let open = $state(false);
  let format = $state<Format>(savedFormat());
  let orientation = $state<Orientation>(saved());
  let busy = $state(false);
  let failed = $state("");
  let progress = $state({ done: 0, total: 1, label: "" });
  let abort: AbortController | undefined;
  let root: HTMLDivElement | undefined = $state();
  const disabled = $derived(!app.ready || !app.selected || app.page === "methods");

  // The sections chosen, in order. Saved, so the next report starts from the same choice.
  const savedSections = (): string[] => {
    try {
      const v = JSON.parse(localStorage.getItem(SECTIONS_KEY) ?? "null");
      if (Array.isArray(v)) { const ok = v.filter((id) => SECTIONS.some((s) => s.id === id)); if (ok.length) return ok; }
    } catch { /* ignore */ }
    return [...DEFAULT_SECTIONS];
  };
  let chosen = $state<string[]>(savedSections());
  const keep = () => { try { localStorage.setItem(SECTIONS_KEY, JSON.stringify(chosen)); } catch { /* ignore */ } };
  const preset = $derived(PRESETS.find((pr) => pr.sections.length === chosen.length && pr.sections.every((id, i) => chosen[i] === id))?.id ?? null);
  const rest = $derived(SECTIONS.filter((s) => !chosen.includes(s.id)));
  const label = (id: string) => SECTIONS.find((s) => s.id === id)?.label ?? id;
  const pages = $derived(pageCount(chosen, orientation, app.compare ? 2 : 1));
  function usePreset(id: string) { chosen = [...PRESETS.find((pr) => pr.id === id)!.sections]; keep(); }
  function toggle(id: string) { chosen = chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]; keep(); }
  function move(i: number, d: -1 | 1) {
    const j = i + d;
    if (j < 0 || j >= chosen.length) return;
    const next = [...chosen];
    [next[i], next[j]] = [next[j], next[i]];
    chosen = next;
    keep();
    // Keep the keyboard on the row that moved.
    requestAnimationFrame(() => document.getElementById(`sec-${chosen[j]}-${d < 0 ? "up" : "down"}`)?.focus());
  }


  function pick(o: Orientation) {
    orientation = o;
    try { localStorage.setItem(KEY, o); } catch { /* ignore */ }
  }

  function chooseFormat(f: Format) {
    format = f;
    try { localStorage.setItem(FORMAT_KEY, f); } catch { /* ignore */ }
  }

  async function build() {
    if (busy || !app.selected || !app.db) return;
    busy = true;
    failed = "";
    progress = { done: 0, total: 1, label: "Starting" };
    abort = new AbortController();
    try {
      const { generateReport } = await import("../report/generate");
      const link = `${location.origin}${location.pathname}${formatHash({ type: app.type, id: app.id, cmp: app.cmp, v: app.v })}`;
      const { blob, filename } = await generateReport({
        db: app.db, sel: app.selected, cmp: app.compare, refs: app.refs, v: app.v, years: app.years, latestVintage: app.latestVintage,
        lodes: Math.min(app.v, app.lodesLatest), qcew: Math.min(app.v, app.qcewLatest), acs: app.acs, names: app.names,
        state: site.state, outsideId: site.outside_id, url: link, signal: abort.signal,
      }, { orientation, format, sections: $state.snapshot(chosen), progress: (done, total, label) => (progress = { done, total, label }) });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      open = false;
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") {
        console.error("PDF report failed", e);
        failed = e instanceof Error ? e.message : String(e);
      }
    } finally {
      busy = false;
      abort = undefined;
    }
  }

  $effect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (!busy && root && !root.contains(e.target as Node)) open = false; };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  });
</script>

<div class="report" bind:this={root}>
  <button class="btn-solid" data-tour="report" aria-haspopup="dialog" aria-expanded={open} {disabled} onclick={() => (open = !open)} data-hint="Download a PDF profile of this area">
    <Icon name="file" size={18} /><span>PDF report</span>
  </button>
  {#if open}
    <div class="pop" role="dialog" tabindex="-1" aria-label="Download a PDF report" onkeydown={(e) => { if (e.key === "Escape" && !busy) open = false; }}>
      <div class="row">
        <p class="head">PDF report</p>
        <div class="seg" role="group" aria-label="Format">
          <button type="button" aria-pressed={format === "document"} disabled={busy} onclick={() => chooseFormat("document")}>Document</button>
          <button type="button" aria-pressed={format === "poster"} disabled={busy} onclick={() => chooseFormat("poster")}>Poster</button>
        </div>
      </div>
      {#if format === "poster"}
        <p class="what">One 24 × 36 inch page for the wall: the key figures, the main charts, two tract maps and the commute flow map of {app.selected?.label}{app.compare ? ` and ${app.compare.label}` : ""}, with a QR code to the live profile.</p>
      {:else}
        <fieldset class="presets" disabled={busy}>
          <legend>Start from</legend>
          {#each PRESETS as pr}
            <button type="button" class="preset" aria-pressed={preset === pr.id} onclick={() => usePreset(pr.id)}>
              <b>{pr.label}</b><span class="pp">{pageCount(pr.sections, orientation, app.compare ? 2 : 1)} pages</span>
              <span class="pd">{pr.detail}</span>
            </button>
          {/each}
        </fieldset>
        <div class="secs">
          <p class="legend">Sections <span>{preset ? "" : "your own choice, "}in this order</span></p>
          <ol class="list" aria-label="Sections in the report">
            <li class="fixed"><input type="checkbox" checked disabled id="sec-cover" /><label for="sec-cover">Cover: key figures, how to read, contents</label></li>
            {#each chosen as id, i (id)}
              <li>
                <input type="checkbox" checked id="sec-{id}" disabled={busy} onchange={() => toggle(id)} />
                <label for="sec-{id}">{label(id)}</label>
                <button type="button" class="mv" id="sec-{id}-up" disabled={busy || i === 0} onclick={() => move(i, -1)} aria-label="Move {label(id)} earlier"><Icon name="up" size={15} /></button>
                <button type="button" class="mv" id="sec-{id}-down" disabled={busy || i === chosen.length - 1} onclick={() => move(i, 1)} aria-label="Move {label(id)} later"><Icon name="down" size={15} /></button>
              </li>
            {/each}
          </ol>
          {#if rest.length}
            <p class="legend sub">Add</p>
            <ul class="list off" aria-label="Sections not in the report">
              {#each rest as s (s.id)}
                <li><input type="checkbox" id="sec-{s.id}" disabled={busy} onchange={() => toggle(s.id)} /><label for="sec-{s.id}">{s.label}<span>{s.group}</span></label></li>
              {/each}
            </ul>
          {/if}
        </div>
      {/if}
      <div class="row">
        <div class="seg" role="group" aria-label="Page orientation">
          <button type="button" aria-pressed={orientation === "portrait"} disabled={busy} onclick={() => pick("portrait")}><i class="pg portrait"></i>Portrait</button>
          <button type="button" aria-pressed={orientation === "landscape"} disabled={busy} onclick={() => pick("landscape")}><i class="pg landscape"></i>Landscape</button>
        </div>
        <p class="size">{format === "poster" ? "24 × 36 in, 1 page" : `US Letter, ${pages} pages`}</p>
      </div>
      {#if busy}
        <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax={progress.total} aria-valuenow={progress.done} aria-label="Building the report"><i style="width:{(100 * progress.done) / progress.total}%"></i></div>
        <p class="status" aria-live="polite">{progress.label}…</p>
        <button class="go ghost" type="button" onclick={() => abort?.abort()}>Cancel</button>
      {:else}
        {#if failed}<p class="err" role="alert">The report could not be built: {failed}</p>{/if}
        <button class="go" type="button" onclick={build}>{failed ? "Try again" : "Download PDF"}</button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .report { position: relative; }
  .pop { position: absolute; right: 0; top: calc(100% + 8px); z-index: 60; width: min(420px, calc(100vw - 24px)); max-height: calc(100vh - 90px); overflow-y: auto; background: var(--surface); color: var(--text); border: 0; border-radius: 16px; box-shadow: var(--shadow); padding: 18px; display: flex; flex-direction: column; gap: 14px; }
  p { margin: 0; font-size: 14px; color: var(--muted); line-height: 1.45; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
  .head { font: 800 20px/1.1 var(--f-display); color: var(--text); letter-spacing: -0.01em; }
  .size { font-size: 13px; }
  fieldset { border: 0; margin: 0; padding: 0; min-width: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  legend, .legend { font-size: 14px; font-weight: 700; color: var(--text); margin-bottom: 8px; padding: 0; }
  .legend span { font-weight: 400; color: var(--muted); }
  .legend.sub { margin: 10px 0 4px; }
  .preset { text-align: left; display: grid; grid-template-columns: 1fr auto; gap: 2px 8px; align-content: start; padding: 10px 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); color: var(--text); cursor: pointer; font: inherit; }
  .preset b { font-size: 14px; font-weight: 700; }
  .preset .pp { font-size: 12px; color: var(--muted); white-space: nowrap; }
  .preset .pd { grid-column: 1 / -1; font-size: 12.5px; line-height: 1.35; color: var(--muted); }
  .preset:hover { border-color: color-mix(in srgb, var(--sel) 40%, var(--border)); }
  .preset[aria-pressed="true"] { border-color: var(--sel); box-shadow: inset 0 0 0 1px var(--sel); background: color-mix(in srgb, var(--sel) 6%, var(--surface)); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
  .list li { display: flex; align-items: center; gap: 10px; min-height: 36px; border-bottom: 1px solid var(--border); font-size: 14px; }
  .list li:last-child { border-bottom: 0; }
  .list input { width: 16px; height: 16px; margin: 0; accent-color: var(--sel); flex: none; }
  .list label { flex: 1; min-width: 0; cursor: pointer; display: flex; justify-content: space-between; gap: 8px; }
  .list label span { color: var(--muted); font-size: 12.5px; white-space: nowrap; }
  .list li.fixed label { color: var(--muted); cursor: default; }
  .list.off li { min-height: 32px; color: var(--muted); }
  .mv { width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; border: 0; border-radius: 7px; background: transparent; color: var(--muted); cursor: pointer; flex: none; }
  .mv:hover:not(:disabled) { background: var(--surface-2); color: var(--text); }
  .mv:disabled { opacity: 0.3; cursor: default; }
  .seg { display: inline-flex; gap: 2px; padding: 3px; border-radius: 10px; background: var(--surface-2); }
  .seg button { display: inline-flex; align-items: center; gap: 7px; padding: 0 12px; min-height: 32px; border: 0; border-radius: 8px; background: transparent; color: var(--muted); font: 600 14px/1 var(--f-body); cursor: pointer; }
  .seg button[aria-pressed="true"] { background: var(--surface); color: var(--text); box-shadow: 0 1px 2px rgb(8 25 33 / 12%), 0 0 0 1px var(--border); }
  .pg { display: block; border: 1.5px solid currentColor; border-radius: 2px; }
  .pg.portrait { width: 11px; height: 14px; }
  .pg.landscape { width: 14px; height: 11px; }
  .go { border: 0; background: var(--sel); color: #fff; font: 700 15px/1 var(--f-body); padding: 13px 14px; border-radius: 10px; cursor: pointer; }
  .go:hover { filter: brightness(1.08); }
  .go.ghost { background: transparent; color: var(--text); border: 1px solid var(--border); }
  .bar { height: 6px; border-radius: 99px; background: var(--raised); overflow: hidden; }
  .bar i { display: block; height: 100%; background: var(--sel); transition: width 0.2s; }
  .status { font-size: 13px; }
  .err { color: var(--cmp-text); }
  :global([data-theme="dark"]) .go { color: #0b1a20; }
</style>
