<script lang="ts">
  // The key figures for the selected area and the compared one, for the chosen year, drawn on the area plate (moved there from the
  // tab, so each tab still chooses its own figures). Each ACS figure has its margin, its change since the last 5-year period that does
  // not overlap (the Census Bureau's advice for comparing 5-year estimates), and where the area sits among its peers.
  import { app } from "../lib/app.svelte";
  import { indicatorSeries, indicatorValues, lodesValues } from "../lib/data";
  import { FORMATS, fmtFlagged, fmtInt, lowReliability, type Method } from "../lib/format";
  import { BY_ID } from "../lib/indicators";
  import { isCount, peersOf, spreadable } from "../lib/spread";
  import { MEASURES, SOURCE, STAND_IN, figure, progressData, seriesFor } from "../lib/progress";
  import Tile, { type Strip } from "./Tile.svelte";
  import Chip from "./Chip.svelte";

  // wc: Wasatch Choice progress measures shown first, when WFRC publishes them for the area.
  let { ids, wc = [], jobs = false, cols, style = "" }: { ids: string[]; wc?: string[]; jobs?: boolean; cols?: number; style?: string } = $props();

  interface T { label: string; value: string; moe?: string; change?: { text: string; since: string }; meta?: string; caution?: boolean; method: Method | null; compare: { label: string; value: string } | null; badge?: string; hint?: string; spread?: { kind: "acs" | "wc"; id: string }; strip?: Strip | null }

  // Moves the figures onto the plate, keeping them in the tab's component tree.
  function toPlate(node: HTMLElement) {
    document.getElementById("plate-figs")?.appendChild(node);
    return { destroy() { node.remove(); } };
  }

  function change(id: string, now: number | null | undefined, then: number | null | undefined) {
    const ind = BY_ID[id];
    if (now == null || then == null) return undefined;
    const d = now - then, sign = d >= 0 ? "+" : "−", since = `since ${app.v - 9}–${String(app.v - 5).slice(2)}`;
    if (ind.format === "pct") return { text: `${sign}${Math.abs(d * 100).toFixed(1)} points`, since };
    if (ind.format === "one") return { text: `${sign}${Math.abs(d).toFixed(1)}${id === "median_age" ? " years" : ""}`, since };
    if (!then) return undefined;
    return { text: `${sign}${Math.abs((d / then) * 100).toFixed(1)}%`, since };
  }

  const tiles = $derived.by(async (): Promise<T[]> => {
    const refs = app.refs, v = app.v, db = app.db!, sel = app.selected, cmp = app.compare, year = Math.min(v, app.lodesLatest);
    if (!sel) return [];
    const geo = app.selectedGeo;
    const [maps, wac, rac, hist, prog, peers] = await Promise.all([
      Promise.all(ids.map((id) => indicatorValues(db, BY_ID[id], refs, v))),
      jobs ? lodesValues(db, "wac", refs, year) : null,
      jobs ? lodesValues(db, "rac", refs, year) : null,
      Promise.all(ids.map((id) => indicatorSeries(db, BY_ID[id], [sel]).catch(() => []))),
      wc.length ? progressData(db).catch(() => null) : null,
      peersOf(db, sel.type, geo?.kind === "CDP", (id) => app.byId.get(id)?.kind).catch(() => null),
    ]);
    // Every peer's value, for the strip under each figure.
    const strips = await Promise.all(ids.map(async (id): Promise<Strip | null> => {
      const s = { kind: "acs" as const, id };
      if (!peers || !spreadable(s, sel.type) || (isCount(s) && !peers.ids.includes(sel.id))) return null;
      const all = await indicatorValues(db, BY_ID[id], null, v, peers.type).catch(() => null);
      if (!all) return null;
      const vals = peers.ids.map((p) => all.get(p)?.value).filter((x): x is number => x != null);
      if (vals.length < 5) return null;
      const lo = Math.min(...vals), hi = Math.max(...vals), pos = (x: number | null | undefined) => (x == null ? null : ((x - lo) / (hi - lo || 1)) * 100);
      return { ticks: vals.map((x) => pos(x)!), sel: pos(all.get(sel.id)?.value), cmp: cmp ? pos(all.get(cmp.id)?.value) : null, n: vals.length, noun: peers.noun };
    }));
    const lead: T[] = [];
    if (prog) for (const id of wc) {
      const m = MEASURES[id], s = seriesFor(prog, sel.id, id);
      if (!s) continue;
      const f = figure(m, s, v), c = cmp ? seriesFor(prog, cmp.id, id) : null;
      lead.push({ label: m.label, value: f.value, meta: f.meta, method: null, badge: "Wasatch Choice", spread: { kind: "wc", id },
        hint: `${m.note}${STAND_IN[sel.id] ? " " + STAND_IN[sel.id].note : ""} Source: ${SOURCE}, ${m.fields}.`,
        compare: cmp ? { label: cmp.label, value: c ? figure(m, c, v).value : "–" } : null });
    }
    const out = ids.map((id, i): T => {
      const ind = BY_ID[id], f = FORMATS[ind.format];
      const a = maps[i].get(sel.id), b = cmp ? maps[i].get(cmp.id) : null;
      const then = hist[i].find((p) => p.vintage === v - 5)?.value;
      return {
        label: ind.label, value: fmtFlagged(f, a?.value, a?.flag),
        moe: a?.moe != null ? `±${f(a.moe)}` : undefined, caution: lowReliability(a?.value, a?.moe),
        change: change(id, a?.value, then),
        method: a?.value == null || a.method === "direct" ? null : a.method,
        compare: cmp ? { label: cmp.label, value: fmtFlagged(f, b?.value, b?.flag) } : null,
        spread: { kind: "acs", id }, strip: strips[i],
      };
    });
    if (wac) out.push({
      label: "Jobs located here", value: fmtInt(wac.get(`${sel.id}|C000`)), meta: `LODES8 ${year}`, method: "aggregated",
      compare: cmp ? { label: cmp.label, value: fmtInt(wac.get(`${cmp.id}|C000`)) } : null,
    });
    if (rac) {
      const w = (id: string) => rac.get(`${id}|C000`) ?? 0, j = (id: string) => wac?.get(`${id}|C000`) ?? 0;
      out.push({ label: "Workers who live here", value: fmtInt(w(sel.id)), meta: `LODES8 ${year}`, method: "aggregated", compare: cmp ? { label: cmp.label, value: fmtInt(w(cmp.id)) } : null });
      out.push({ label: "Jobs per resident worker", value: w(sel.id) ? (j(sel.id) / w(sel.id)).toFixed(2) : "–", meta: `LODES8 ${year}`, method: "derived", compare: cmp ? { label: cmp.label, value: w(cmp.id) ? (j(cmp.id) / w(cmp.id)).toFixed(2) : "–" } : null });
    }
    return [...lead, ...out];
  });
  // Keep the figures on screen while the next year loads, so Play does not flash a skeleton on every step.
  let list = $state.raw<T[] | null>(null);
  let failed = $state("");
  $effect(() => {
    const p = tiles;
    let live = true;
    p.then((l) => { if (live) { list = l; failed = ""; } }).catch((e) => { if (live) failed = e instanceof Error ? e.message : String(e); });
    return () => { live = false; };
  });
  // When every figure (apart from the Wasatch Choice ones) has the same method, the plate shows its chip once, not on each figure.
  const shared = $derived.by((): Method | null => {
    const own = (list ?? []).filter((t) => !t.badge);
    const m = own[0]?.method ?? null;
    return own.length > 1 && m && own.every((t) => t.method === m) ? m : null;
  });
  const n = $derived(list ? list.length : ids.length + wc.length + (jobs ? 3 : 0));
  const across = $derived(cols ?? (n > 6 ? Math.ceil(n / 2) : n));
</script>

<div class="tiles" use:toPlate style="grid-template-columns:repeat({across},minmax(0,1fr));--n:{across};{style}" aria-label="Key figures">
  {#if failed}
    <p class="error" role="alert">Could not load the key figures: {failed}</p>
  {:else if !list}
    {#each Array(n) as _}<div class="tile"><div class="sk"></div></div>{/each}
  {:else}
    {#each list as t (t.label)}<Tile {...t} method={shared ? null : t.method} onspread={t.spread && spreadable(t.spread, app.selected?.type) ? () => (app.spread = t.spread!) : undefined} />{/each}
    {#if shared}<p class="common">{list.some((t) => t.badge) ? "The other figures:" : "All figures here:"} <Chip method={shared} /></p>{/if}
  {/if}
</div>

<style>
  .sk { height: 120px; border-radius: 8px; background: var(--salt-4); margin: 14px 0 4px; }
  .common { grid-column: 1 / -1; margin: 0; padding: 4px 18px 0; display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--salt-2); }
  .common :global(.chip) { font-size: 12px; background: transparent; color: var(--salt-2); border-color: var(--salt-3); }
  .error { color: var(--brine-on-frame); }
  @media (max-width: 1240px) and (min-width: 1001px) { .tiles { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; } }
</style>
