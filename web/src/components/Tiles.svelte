<script lang="ts">
  // A row (or grid) of key figures for the selected area and the compared one, for the chosen year.
  import { app } from "../lib/app.svelte";
  import { indicatorSeries, indicatorValues, lodesValues } from "../lib/data";
  import { FORMATS, fmtFlagged, fmtInt, lowReliability, type Method } from "../lib/format";
  import { BY_ID } from "../lib/indicators";
  import { spreadable } from "../lib/spread";
  import { MEASURES, SOURCE, STAND_IN, figure, progressData, seriesFor } from "../lib/progress";
  import Tile from "./Tile.svelte";

  // wc: Wasatch Choice progress measures shown first, when WFRC publishes them for the area.
  let { ids, wc = [], jobs = false, cols, style = "" }: { ids: string[]; wc?: string[]; jobs?: boolean; cols?: number; style?: string } = $props();

  interface T { label: string; value: string; meta: string; spark?: { x: number; y: number }[]; method: Method | null; compare: { label: string; value: string } | null; badge?: string; hint?: string; spread?: { kind: "acs" | "wc"; id: string } }

  const tiles = $derived.by(async (): Promise<T[]> => {
    const refs = app.refs, v = app.v, db = app.db!, sel = app.selected, cmp = app.compare, year = Math.min(v, app.lodesLatest);
    if (!sel) return [];
    const years = new Set(app.years);
    const [maps, wac, rac, hist, prog] = await Promise.all([
      Promise.all(ids.map((id) => indicatorValues(db, BY_ID[id], refs, v))),
      jobs ? lodesValues(db, "wac", refs, year) : null,
      jobs ? lodesValues(db, "rac", refs, year) : null,
      Promise.all(ids.map((id) => indicatorSeries(db, BY_ID[id], [sel]).catch(() => []))),
      wc.length ? progressData(db).catch(() => null) : null,
    ]);
    const lead: T[] = [];
    if (prog) for (const id of wc) {
      const m = MEASURES[id], s = seriesFor(prog, sel.id, id);
      if (!s) continue;
      const f = figure(m, s, v), c = cmp ? seriesFor(prog, cmp.id, id) : null;
      lead.push({ label: m.label, value: f.value, meta: f.meta, method: null, spark: s, badge: "Wasatch Choice", spread: { kind: "wc", id },
        hint: `${m.note}${STAND_IN[sel.id] ? " " + STAND_IN[sel.id].note : ""} Source: ${SOURCE}, ${m.fields}.`,
        compare: cmp ? { label: cmp.label, value: c ? figure(m, c, v).value : "–" } : null });
    }
    const out = ids.map((id, i): T => {
      const ind = BY_ID[id], f = FORMATS[ind.format];
      const a = maps[i].get(sel.id), b = cmp ? maps[i].get(cmp.id) : null;
      return {
        label: ind.label, value: fmtFlagged(f, a?.value, a?.flag),
        meta: a?.moe != null ? `±${f(a.moe)}${lowReliability(a.value, a.moe) ? " · use with caution" : ""}` : String(v), method: a?.value == null ? null : a.method,
        spark: hist[i].filter((p) => years.has(p.vintage) && p.vintage <= v).map((p) => ({ x: p.vintage, y: p.value! })),
        compare: cmp ? { label: cmp.label, value: fmtFlagged(f, b?.value, b?.flag) } : null,
        spread: { kind: "acs", id },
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
  const n = $derived(list ? list.length : ids.length + wc.length + (jobs ? 3 : 0));
</script>

<div class="tiles" style="grid-template-columns:repeat({cols ?? n},minmax(0,1fr));{style}" aria-label="Key figures">
  {#if failed}
    <p class="error" role="alert">Could not load the key figures: {failed}</p>
  {:else if !list}
    {#each Array(n) as _}<div class="tile"><div class="loading" style="height:72px"></div></div>{/each}
  {:else}
    {#each list as t (t.label)}<Tile label={t.label} value={t.value} meta={t.meta} method={t.method} compare={t.compare} spark={t.spark} badge={t.badge} hint={t.hint} onspread={t.spread && spreadable(t.spread, app.selected?.type) ? () => (app.spread = t.spread!) : undefined} />{/each}
  {/if}
</div>
