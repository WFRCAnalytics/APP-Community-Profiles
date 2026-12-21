<script lang="ts">
  // "PDF report" in the top bar opens a modal to choose what goes in the report (a preset to start from, then each section on or off and
  // in the reader's order), the page orientation, or the one-page poster; then it builds and downloads the PDF of the chosen area
  // (and the compared one). The PDF code, its fonts and the layout are fetched on the first click, so none of it loads with the app.
  import { app } from "../lib/app.svelte";
  import { formatHash } from "../lib/hash";
  import { site } from "../lib/site";
  import Icon from "./Icon.svelte";
  import { profileBasis } from "../lib/sources";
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

  // The modal: a native dialog, so the keyboard stays inside it and Esc closes it. It cannot be closed while a report is building
  // (Cancel stops the build first).
  let dlg: HTMLDialogElement | undefined = $state();
  $effect(() => {
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    if (!open && dlg.open) dlg.close();
  });

  // The report's pages, for the preview strip: the cover, then each section's pages in order.
  const thumbs = $derived([
    { label: "Cover", n: 1, cover: true },
    ...chosen.map((id) => ({ label: label(id), n: SECTIONS.find((s) => s.id === id)!.pages(orientation, app.compare ? 2 : 1), cover: false })),
  ]);
</script>

<button class="btn-solid" data-tour="report" aria-label="PDF report" aria-haspopup="dialog" aria-expanded={open} {disabled} onclick={() => (open = true)} data-hint="Download a PDF profile of this area">
  <Icon name="file" size={18} /><span>PDF report</span>
</button>

<dialog bind:this={dlg} class="rep" aria-label="Download a PDF report" onclose={() => (open = false)} oncancel={(e) => { if (busy) e.preventDefault(); }} onclick={(e) => { if (e.target === dlg && !busy) open = false; }}>
  {#if open}
    <div class="top">
      <div>
        <h2>PDF report</h2>
        <p class="sub">{app.selected?.label}{app.compare ? ` compared with ${app.compare.label}` : ""} · {profileBasis(app.v)}</p>
      </div>
      <button class="x" type="button" aria-label="Close" disabled={busy} onclick={() => (open = false)}><Icon name="x" size={20} /></button>
    </div>

    <div class="body">
      <div class="side">
        <div class="field">
          <p class="group-label">Format</p>
          <div class="seg" role="group" aria-label="Format">
            <button type="button" aria-pressed={format === "document"} disabled={busy} onclick={() => chooseFormat("document")}>Document</button>
            <button type="button" aria-pressed={format === "poster"} disabled={busy} onclick={() => chooseFormat("poster")}>Poster</button>
          </div>
        </div>
        <div class="field">
          <p class="group-label">Pages</p>
          <div class="seg" role="group" aria-label="Page orientation">
            <button type="button" aria-pressed={orientation === "portrait"} disabled={busy} onclick={() => pick("portrait")}><i class="pg portrait"></i>Portrait</button>
            <button type="button" aria-pressed={orientation === "landscape"} disabled={busy} onclick={() => pick("landscape")}><i class="pg landscape"></i>Landscape</button>
          </div>
        </div>
        {#if format === "document"}
          <fieldset class="presets" disabled={busy}>
            <legend class="group-label">Start from</legend>
            {#each PRESETS as pr}
              <button type="button" class="preset" aria-pressed={preset === pr.id} onclick={() => usePreset(pr.id)}>
                <b>{pr.label}</b><span class="pp">{pageCount(pr.sections, orientation, app.compare ? 2 : 1)} pages</span>
                <span class="pd">{pr.detail}</span>
              </button>
            {/each}
          </fieldset>
        {/if}
      </div>

      <div class="main">
        {#if format === "poster"}
          <div class="poster">
            <div class="sheet {orientation}"><i class="band"></i><i class="row"></i><i class="row"></i><i class="cells"></i></div>
            <p>One 24 × 36 inch page for the wall: the key figures, the main charts, two tract maps and the commute flow map of {app.selected?.label}{app.compare ? ` and ${app.compare.label}` : ""}, with a QR code to the live profile.</p>
          </div>
        {:else}
          <p class="group-label">Sections <span>{preset ? "" : "your own choice, "}in this order</span></p>
          <ol class="list" aria-label="Sections in the report">
            <li class="fixed"><input type="checkbox" checked disabled id="sec-cover" /><label for="sec-cover">Cover<span>Key figures; contents and sources follow</span></label></li>
            {#each chosen as id, i (id)}
              <li>
                <input type="checkbox" checked id="sec-{id}" disabled={busy} onchange={() => toggle(id)} />
                <label for="sec-{id}">{label(id)}</label>
                <button type="button" class="mv" id="sec-{id}-up" disabled={busy || i === 0} onclick={() => move(i, -1)} aria-label="Move {label(id)} earlier"><Icon name="up" size={16} /></button>
                <button type="button" class="mv" id="sec-{id}-down" disabled={busy || i === chosen.length - 1} onclick={() => move(i, 1)} aria-label="Move {label(id)} later"><Icon name="down" size={16} /></button>
              </li>
            {/each}
          </ol>
          {#if rest.length}
            <p class="group-label sub-legend">Add a section</p>
            <ul class="list off" aria-label="Sections not in the report">
              {#each rest as s (s.id)}
                <li><input type="checkbox" id="sec-{s.id}" disabled={busy} onchange={() => toggle(s.id)} /><label for="sec-{s.id}">{s.label}<span>{s.group}</span></label></li>
              {/each}
            </ul>
          {/if}
        {/if}
      </div>
    </div>

    {#if format === "document"}
      <!-- The shape of the report before it is built: one thumbnail per page, the cover in the frame color. -->
      <ol class="strip" aria-label="Pages of the report">
        {#each thumbs as t, k}
          {#each Array(t.n) as _, j}
            <li class="th {orientation}" class:cover={t.cover} data-hint={t.label}>
              <i></i><span>{j === 0 ? t.label : ""}</span>
            </li>
          {/each}
        {/each}
      </ol>
    {/if}

    <div class="foot">
      {#if busy}
        <div class="prog">
          <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax={progress.total} aria-valuenow={progress.done} aria-label="Building the report"><i style="width:{(100 * progress.done) / progress.total}%"></i></div>
          <p class="status" aria-live="polite">{progress.label}…</p>
        </div>
        <button class="rep-btn ghost" type="button" onclick={() => abort?.abort()}>Cancel</button>
      {:else}
        <p class="size">{#if failed}<span class="err" role="alert">The report could not be built: {failed}</span>{:else}{#if format === "poster"}24 × 36 in, 1 page{:else}<span class="long">US Letter, {orientation},</span>{" "}{pages} pages{/if}{/if}</p>
        <button class="rep-btn ghost" type="button" onclick={() => (open = false)}>Close</button>
        <button class="rep-btn go" type="button" onclick={build}>{failed ? "Try again" : "Download PDF"}</button>
      {/if}
    </div>
  {/if}
</dialog>

<style>
  .rep { width: min(920px, calc(100vw - 32px)); max-height: calc(100vh - 40px); padding: 0; border: 0; border-radius: 18px; background: var(--surface); color: var(--text); box-shadow: var(--shadow); overflow: hidden; }
  .rep[open] { display: flex; flex-direction: column; }
  .rep::backdrop { background: color-mix(in srgb, #08161c 55%, transparent); }
  p { margin: 0; color: var(--muted); line-height: 1.45; }
  .top, .strip, .foot { flex: none; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding: 22px 24px 16px; border-bottom: 1px solid var(--border); }
  h2 { font: 800 24px/1.1 var(--f-display); letter-spacing: -0.015em; margin: 0; }
  .sub { font-size: 14px; margin-top: 4px; }
  .x { border: 0; background: transparent; color: var(--muted); border-radius: 10px; width: 38px; height: 38px; display: grid; place-items: center; cursor: pointer; }
  .x:hover:not(:disabled) { background: var(--surface-2); color: var(--text); }
  .body { display: grid; grid-template-columns: 300px minmax(0, 1fr); min-height: 0; flex: 1; overflow: hidden; }
  .side { padding: 18px 24px; border-right: 1px solid var(--border); display: flex; flex-direction: column; gap: 16px; overflow-y: auto; }
  .main { padding: 18px 24px; overflow-y: auto; min-height: 0; }
  .group-label { font-size: 14px; font-weight: 700; color: var(--text); margin: 0 0 8px; padding: 0; }
  .group-label span { font-weight: 400; color: var(--muted); }
  .sub-legend { margin-top: 18px; }
  fieldset { border: 0; margin: 0; padding: 0; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
  .preset { text-align: left; display: grid; grid-template-columns: 1fr auto; gap: 2px 8px; padding: 10px 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); color: var(--text); cursor: pointer; font: inherit; }
  .preset b { font-size: 14px; font-weight: 700; }
  .preset .pp { font-size: 12px; color: var(--muted); white-space: nowrap; }
  .preset .pd { grid-column: 1 / -1; font-size: 12.5px; line-height: 1.35; color: var(--muted); }
  .preset:hover { border-color: color-mix(in srgb, var(--sel) 40%, var(--border)); }
  .preset[aria-pressed="true"] { border-color: var(--sel); box-shadow: inset 0 0 0 1px var(--sel); background: color-mix(in srgb, var(--sel) 6%, var(--surface)); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
  .list li { display: flex; align-items: center; gap: 10px; min-height: 40px; border-bottom: 1px solid var(--border); font-size: 15px; }
  .list li:last-child { border-bottom: 0; }
  .list input { width: 17px; height: 17px; margin: 0; accent-color: var(--sel); flex: none; }
  .list label { flex: 1; min-width: 0; cursor: pointer; display: flex; justify-content: space-between; gap: 8px; align-items: baseline; }
  .list label span { color: var(--muted); font-size: 13px; white-space: nowrap; }
  .list li.fixed label { cursor: default; }
  .list.off li { min-height: 34px; color: var(--muted); font-size: 14px; }
  .mv { width: 30px; height: 30px; display: inline-flex; align-items: center; justify-content: center; border: 0; border-radius: 8px; background: transparent; color: var(--muted); cursor: pointer; flex: none; }
  .mv:hover:not(:disabled) { background: var(--surface-2); color: var(--text); }
  .mv:disabled { opacity: 0.3; cursor: default; }
  /* The switches fill the column, each option taking an equal share. */
  .seg { display: flex; gap: 2px; padding: 3px; border-radius: 10px; background: var(--surface-2); }
  .seg button { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 0 12px; min-height: 34px; border: 0; border-radius: 8px; background: transparent; color: var(--muted); font: 600 14px/1 var(--f-body); cursor: pointer; }
  .seg button[aria-pressed="true"] { background: var(--surface); color: var(--text); box-shadow: 0 1px 2px rgb(8 25 33 / 12%), 0 0 0 1px var(--border); }
  .pg { display: block; border: 1.5px solid currentColor; border-radius: 2px; }
  .pg.portrait { width: 11px; height: 14px; }
  .pg.landscape { width: 14px; height: 11px; }
  .strip { list-style: none; margin: 0; padding: 14px 24px 12px; display: flex; gap: 10px; overflow-x: auto; border-top: 1px solid var(--border); background: var(--surface-2); }
  .th { flex: none; display: flex; flex-direction: column; gap: 5px; width: 62px; }
  .th.landscape { width: 80px; }
  .th i { display: block; aspect-ratio: 8.5 / 11; border-radius: 3px; background: var(--surface) linear-gradient(var(--frame) 0 0) top / 100% 9% no-repeat; box-shadow: 0 0 0 1px var(--border), 0 1px 2px rgb(8 25 33 / 8%); }
  .th.landscape i { aspect-ratio: 11 / 8.5; }
  .th.cover i { background: var(--surface) linear-gradient(var(--frame) 0 0) top / 100% 38% no-repeat; }
  .th span { font-size: 11.5px; line-height: 1.25; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 2.5em; }
  .poster { display: flex; gap: 22px; align-items: flex-start; }
  .poster p { font-size: 15px; max-width: 42ch; }
  .sheet { flex: none; width: 150px; aspect-ratio: 2 / 3; border-radius: 4px; background: var(--surface-2); box-shadow: 0 0 0 1px var(--border); display: grid; grid-template-rows: 9% 7% 7% 1fr; gap: 4%; padding: 0 0 8px; overflow: hidden; }
  .sheet.landscape { width: 210px; aspect-ratio: 3 / 2; }
  .sheet i { display: block; margin: 0 8px; border-radius: 2px; background: var(--raised); }
  .sheet .band { margin: 0; border-radius: 0; background: var(--frame); }
  .sheet .cells { background: repeating-linear-gradient(90deg, var(--raised) 0 30%, transparent 30% 35%); }
  .foot { display: flex; align-items: center; gap: 10px; padding: 14px 24px; border-top: 1px solid var(--border); }
  .size { flex: 1; font-size: 14px; }
  .rep-btn { border: 0; font: 700 15px/1 var(--f-body); padding: 12px 18px; border-radius: 10px; cursor: pointer; }
  .go { background: var(--sel); color: #fff; }
  .go:hover { filter: brightness(1.08); }
  :global([data-theme="dark"]) .go { color: #0b1a20; }
  .ghost { background: transparent; color: var(--text); box-shadow: inset 0 0 0 1px var(--border); }
  .ghost:hover { background: var(--surface-2); }
  .prog { flex: 1; display: flex; flex-direction: column; gap: 6px; }
  .bar { height: 6px; border-radius: 99px; background: var(--raised); overflow: hidden; }
  .bar i { display: block; height: 100%; background: var(--sel); transition: width 0.2s; }
  .status { font-size: 13px; }
  .err { color: var(--cmp-text); }
  @media (max-width: 760px) {
    .body { grid-template-columns: minmax(0, 1fr); overflow-y: auto; }
    .side { border-right: 0; border-bottom: 1px solid var(--border); overflow: visible; }
    .main { overflow: visible; }
    .rep { max-height: calc(100vh - 16px); width: calc(100vw - 16px); }
    .strip { display: none; }
    .top, .side, .main, .foot { padding-left: 18px; padding-right: 18px; }
    .size .long { display: none; }
  }
</style>
