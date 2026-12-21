<script lang="ts">
  // The key figures for the selected area and the compared one, for the chosen year, drawn on the area plate (moved there from the
  // tab, so each tab still chooses its own figures). Each ACS figure has its margin, its change since the last 5-year period that does
  // not overlap (the Census Bureau's advice for comparing 5-year estimates), and where the area sits among its peers.
  import { app } from "../lib/app.svelte";
  import { GPI_TYPES, beaJobsSeries, odFlows, gpiProjectionSeries, gpiProjectionsByType, hasPep, huiRows, indicatorSeries, indicatorValues, jobsAt, lodesTotals, lodesValues, pepByType } from "../lib/data";
  import { FORMATS, fmtFlagged, fmtInt, fmtPct, lowReliability, type Method } from "../lib/format";
  import { BY_ID, changeSince } from "../lib/indicators";
  import { summarizeFlows } from "../lib/flows";
  import { isCount, peersOf, scaler, spreadable, useLog, type Spread } from "../lib/spread";
  import { MEASURES, STAND_IN, at, figure, progressData, seriesFor } from "../lib/progress";
  import Tile, { type Strip } from "./Tile.svelte";
  import { BEA, GPI, HUI, LODES, PEP, WFRC, fromIndicator, type Source } from "../lib/sources";
  import { site } from "../lib/site";

  const OD_TYPES = ["aog", "mpo", "tdm", "rpo", "fws", "county", "place"];

  // wc: Wasatch Choice progress measures shown first, when WFRC publishes them for the area. "jobs" in ids is the one jobs figure
  // (BEA total employment where BEA publishes the area, as the growth chart's history; LODES jobs located here elsewhere).
  // jobs adds jobs located here, workers who live here (unless workers is false) and jobs per resident worker. A row holds at most
  // six figures, as on Overview. order lists figure labels in the order to show them (any not named follow). stay adds the share of resident workers who also work in the area (LEHD origin-destination flows).
  let { ids, wc = [], jobs = false, workers = true, stay = false, order, cols, style = "" }: { ids: string[]; wc?: string[]; jobs?: boolean; workers?: boolean; stay?: boolean; order?: string[]; cols?: number; style?: string } = $props();

  interface T { label: string; value: string; moe?: string; change?: { text: string; since: string }; meta?: string; caution?: boolean; method: Method | null; compare: { label: string; value: string } | null; hint?: string; spread?: Spread; strip?: Strip | null; source?: Source; fid?: string }

  // Moves the figures onto the plate, keeping them in the tab's component tree.
  function toPlate(node: HTMLElement) {
    document.getElementById("plate-figs")?.appendChild(node);
    return { destroy() { node.remove(); } };
  }

  const change = (id: string, now: number | null | undefined, then: number | null | undefined) => changeSince(id, now, then, app.v);

  const tiles = $derived.by(async (): Promise<T[]> => {
    const refs = app.refs, v = app.v, db = app.db!, sel = app.selected, cmp = app.compare, year = Math.min(v, app.lodesLatest);
    if (!sel) return [];
    const geo = app.selectedGeo;
    const acs = ids.filter((id) => id !== "jobs");
    const [maps, wac, rac, hist, prog, peers, jobsFig] = await Promise.all([
      Promise.all(acs.map((id) => indicatorValues(db, BY_ID[id], refs, v))),
      jobs ? lodesValues(db, "wac", refs, year) : null,
      jobs ? lodesValues(db, "rac", refs, year) : null,
      Promise.all(acs.map((id) => indicatorSeries(db, BY_ID[id], [sel]).catch(() => []))),
      wc.length ? progressData(db).catch(() => null) : null,
      peersOf(db, sel.type, geo?.kind === "CDP", (id) => app.byId.get(id)?.kind).catch(() => null),
      ids.includes("jobs") ? jobsFigure(db, sel, cmp, v, year).catch(() => null) : null,
    ]);
    // Share of resident workers who work in their own area, from the area's origin-destination flows (areas with no flows get no figure).
    const stayOf = async (r: { id: string; type: string }) => {
      if (!OD_TYPES.includes(r.type)) return null;
      return summarizeFlows(await odFlows(db, r.type, r.id, year), r.id).liveShare;
    };
    const [stayNow, stayCmp] = stay ? await Promise.all([stayOf(sel).catch(() => null), cmp ? stayOf(cmp).catch(() => null) : null]) : [null, null];
    // Housing units: WFRC's Housing Unit Inventory (every residential parcel, mostly as of 2024) for the latest year, where it covers
    // the area (at least 90% of the units the ACS counts, the Housing tab's rule); the ACS estimate otherwise and for earlier years.
    // The strip stays on the ACS, which covers every peer.
    const hui = ids.includes("housing_units") && v === app.latestVintage ? await (async () => {
      const refs = [sel, ...(cmp ? [cmp] : [])], rows = await huiRows(db, refs), census = maps[acs.indexOf("housing_units")];
      const out = new Map<string, number>();
      for (const r of refs) {
        const units = rows.filter((x) => x.id === r.id).reduce((a, x) => a + x.units, 0), c = census.get(r.id)?.value;
        if (c && units / c >= 0.9) out.set(r.id, units);
      }
      return out;
    })().catch(() => null) : null;
    // The jobs figure's strip: every peer's jobs from the figure's own source and year, on a log scale (a count, so only among
    // areas of the same kind).
    if (jobsFig && peers && peers.ids.includes(sel.id) && spreadable({ kind: "jobs", id: "jobs" }, sel.type)) {
      const j = await jobsAt(db, peers.type, peers.ids, v, app.lodesLatest).catch(() => null);
      const vals = j ? [...j.vals.values()].filter((x) => x > 0) : [];
      if (j && vals.length >= 5) {
        const at = scaler(Math.min(...vals), Math.max(...vals), true);
        const pos = (x: number | undefined) => (x == null ? null : at(x) * 100);
        jobsFig.strip = { ticks: vals.map((x) => at(x) * 100), sel: pos(j.vals.get(sel.id)), cmp: cmp ? pos(j.vals.get(cmp.id)) : null, n: vals.length, noun: peers.noun };
        jobsFig.spread = { kind: "jobs", id: "jobs" };
      }
    }
    // Every peer's value, for the strip under each figure.
    const strips = await Promise.all(acs.map(async (id): Promise<Strip | null> => {
      const s = { kind: "acs" as const, id };
      if (!peers || !spreadable(s, sel.type) || (isCount(s) && !peers.ids.includes(sel.id))) return null;
      const all = await indicatorValues(db, BY_ID[id], null, v, peers.type).catch(() => null);
      if (!all) return null;
      const vals = peers.ids.map((p) => all.get(p)?.value).filter((x): x is number => x != null);
      if (vals.length < 5) return null;
      // Counts on a log scale, as in the pop-up the strip opens.
      const log = useLog(s), lo = Math.min(...vals.filter((x) => !log || x > 0)), hi = Math.max(...vals), at = scaler(lo, hi, log);
      const pos = (x: number | null | undefined) => (x == null ? null : at(x) * 100);
      return { ticks: vals.map((x) => pos(x)!), sel: pos(all.get(sel.id)?.value), cmp: cmp ? pos(all.get(cmp.id)?.value) : null, n: vals.length, noun: peers.noun };
    }));
    // Population: the annual estimate as of July 1 of the year shown (GPI from 2020, the Census before) where the area has one, with
    // the change over five years and a peer strip from the same estimates. Areas without one keep the ACS figure.
    const annual = ids.includes("pop") && hasPep(sel.type) ? await (async () => {
      const years = [v, v - 5];
      const pt = peers && hasPep(peers.type) ? peers.type : null;
      const types = [...new Set([sel.type, ...(cmp && hasPep(cmp.type) ? [cmp.type] : []), ...(pt ? [pt] : [])])];
      const maps = new Map(await Promise.all(types.map(async (t) => [t, await pepByType(db, t, years)] as const)));
      return { at: (type: string, id: string, y: number) => maps.get(type)?.get(`${id}|${y}`) ?? null, peerType: pt };
    })().catch(() => null) : null;
    const annualTile = (): T | null => {
      const now = annual?.at(sel.type, sel.id, v);
      if (!annual || now == null) return null;
      const then = annual.at(sel.type, sel.id, v - 5);
      const pct = then ? now / then - 1 : null;
      let strip: Strip | null = null;
      // A count compares only with areas of its own kind (as for the ACS figures): the region's population against counties would
      // put its dot off the scale.
      if (peers && annual.peerType && peers.ids.includes(sel.id)) {
        const vals = peers.ids.map((p) => annual.at(annual.peerType!, p, v)).filter((x): x is number => x != null);
        if (vals.length >= 5) {
          const lo = Math.min(...vals.filter((x) => x > 0)), hi = Math.max(...vals), at = scaler(lo, hi, true); // a count: log scale
          const pos = (x: number | null) => (x == null ? null : at(x) * 100);
          strip = { ticks: vals.map((x) => pos(x)!), sel: pos(now), cmp: cmp && hasPep(cmp.type) ? pos(annual.at(cmp.type, cmp.id, v)) : null, n: vals.length, noun: peers.noun };
        }
      }
      const cv = cmp ? (hasPep(cmp.type) ? annual.at(cmp.type, cmp.id, v) : maps[acs.indexOf("pop")].get(cmp.id)?.value) : null;
      return {
        // No ACS method label: the estimate is published as is for the state, counties and cities (GPI from 2020, the Census before);
        // the AOG and RPO are the sums of their counties' estimates, which the Sources entry says.
        label: "Population", value: fmtInt(now), method: null, strip, fid: "pop", spread: { kind: "pep", id: "pop" },
        source: PEP("Population", sel.type === "aog" || sel.type === "rpo" ? `${sel.label} is not a Census area: its estimate is the sum of the estimates for the counties it is made of.` : undefined),
        change: pct == null ? undefined : { text: `${pct >= 0 ? "+" : "−"}${fmtPct(Math.abs(pct), 1)}`, since: `since July ${v - 5}` },
        meta: `July 1, ${v}`,
        compare: cmp ? { label: cmp.label, value: cv == null ? "–" : fmtInt(cv) } : null,
      };
    };
    // Projections follow the app's order of sources: GPI's baseline projection for the areas GPI projects (the state, counties and
    // whole-county areas), WFRC's travel-model figures only where GPI has none (cities, the MPO). The Census publishes no projections.
    const GPI_LEAD: Record<string, { m: "pop" | "hh"; label: string; what: string }> = {
      pop: { m: "pop", label: "Residents in 2050", what: "residents" }, hh: { m: "hh", label: "Households in 2050", what: "households" } };
    const gpiIds = GPI_TYPES.has(sel.type) ? wc.filter((id) => GPI_LEAD[id]) : [];
    const gpiLead = await Promise.all(gpiIds.map(async (id): Promise<T | null> => {
      const g = GPI_LEAD[id], sp: Spread = { kind: "gpi", id, year: 2050 };
      const withStrip = !!peers && spreadable(sp, sel.type) && peers.ids.includes(sel.id);
      const [rows, all] = await Promise.all([gpiProjectionSeries(db, g.m, [sel, ...(cmp ? [cmp] : [])]), withStrip ? gpiProjectionsByType(db, g.m, peers!.type) : null]);
      const of = (aid: string, y: number) => rows.find((r) => r.id === aid && r.year === y)?.value;
      const now = of(sel.id, 2050), base = of(sel.id, 2025);
      if (now == null) return null;
      let strip: Strip | null = null;
      if (all) {
        const val = (a: string) => all.get(a)?.find((p) => p.x === 2050)?.y ?? null;
        const vals = peers!.ids.map(val).filter((x): x is number => x != null && x > 0);
        if (vals.length >= 5) {
          const sc = scaler(Math.min(...vals), Math.max(...vals), true); // a count: log scale
          const pos = (x: number | null) => (x == null ? null : Math.min(100, Math.max(0, sc(x) * 100)));
          strip = { ticks: vals.map((x) => pos(x)!), sel: pos(now), cmp: cmp ? pos(val(cmp.id)) : null, n: vals.length, noun: peers!.noun };
        }
      }
      const cv = cmp && GPI_TYPES.has(cmp.type) ? of(cmp.id, 2050) : null;
      return { label: g.label, value: fmtInt(now), meta: base ? `${now >= base ? "+" : "−"}${fmtPct(Math.abs(now / base - 1), 0)} from 2025` : "GPI projection",
        method: null, spread: sp, strip, fid: `gpi:${id}`,
        source: GPI(g.label, g.m, `The Kem C. Gardner Policy Institute's baseline projection of ${g.what} in 2050; the change is from 2025, the projection's first year.`),
        compare: cmp ? { label: cmp.label, value: cv == null ? "–" : fmtInt(cv) } : null };
    }));
    const lead: T[] = gpiLead.filter((t): t is T => !!t);
    if (prog) for (const id of wc) {
      if (gpiIds.includes(id)) continue;
      const m = MEASURES[id], s = seriesFor(prog, sel.id, id);
      if (!s) continue;
      const f = figure(m, s, v), c = cmp ? seriesFor(prog, cmp.id, id) : null;
      // The strip compares what the figure shows: the 2050 projection for residents and households, the year shown otherwise.
      const sp: Spread = m.lead === "2050" ? { kind: "wc", id, year: 2050 } : { kind: "wc", id };
      const yr = sp.year ?? v;
      let strip: Strip | null = null;
      if (peers && spreadable(sp, sel.type) && !(isCount(sp) && !peers.ids.includes(sel.id))) {
        const val = (a: string) => { const sr = seriesFor(prog, a, id); return sr ? at(sr, yr).y : null; };
        const vals = peers.ids.map(val).filter((x): x is number => x != null);
        const mine = val(sel.id);
        if (vals.length >= 3 && mine != null) {
          const log = useLog(sp), lo = Math.min(...vals.filter((x) => !log || x > 0)), hi = Math.max(...vals), sc = scaler(lo, hi, log);
          const pos = (x: number | null) => (x == null ? null : Math.min(100, Math.max(0, sc(x) * 100)));
          strip = { ticks: vals.map((x) => pos(x)!), sel: pos(mine), cmp: cmp ? pos(val(cmp.id)) : null, n: vals.length, noun: peers.noun };
        }
      }
      lead.push({ label: m.label, value: f.value, meta: f.meta, method: null, spread: sp, strip, fid: `wc:${id}`,
        hint: `${m.note}${STAND_IN[sel.id] ? " " + STAND_IN[sel.id].note : ""}`, source: WFRC(m.label, [m.fields], m.note),
        compare: cmp ? { label: cmp.label, value: c ? figure(m, c, v).value : "–" } : null });
    }
    const out = ids.flatMap((id): T[] => {
      if (id === "jobs") return jobsFig ? [jobsFig] : [];
      const i = acs.indexOf(id);
      if (id === "pop") { const t = annualTile(); if (t) return [t]; }
      const ind = BY_ID[id], f = FORMATS[ind.format];
      const a = maps[i].get(sel.id), b = cmp ? maps[i].get(cmp.id) : null;
      if (id === "housing_units" && hui?.has(sel.id)) {
        const cv = cmp ? (hui.get(cmp.id) ?? b?.value) : null;
        return [{ label: ind.label, value: fmtInt(hui.get(sel.id)), meta: "WFRC inventory, mostly 2024", method: "aggregated",
          compare: cmp ? { label: cmp.label, value: cv == null ? "–" : fmtInt(cv) } : null,
          hint: "Counted from WFRC's Housing Unit Inventory, every residential parcel. The strip and its pop-up use the ACS estimate, which covers every area.",
          spread: { kind: "acs", id }, strip: strips[i], fid: id,
          source: HUI(ind.label, "Every residential parcel with its unit count, summed by the parcel's center point; mostly as of 2024. Used where it holds at least 90% of the units the ACS counts.") }];
      }
      const then = hist[i].find((p) => p.vintage === v - 5)?.value;
      return [{
        label: ind.label, value: fmtFlagged(f, a?.value, a?.flag),
        moe: a?.moe != null ? `±${f(a.moe)}` : undefined, caution: lowReliability(a?.value, a?.moe),
        change: change(id, a?.value, then),
        method: a?.value == null ? null : a.method, // shown in the Sources panel, not on the figure
        compare: cmp ? { label: cmp.label, value: fmtFlagged(f, b?.value, b?.flag) } : null,
        spread: { kind: "acs", id }, strip: strips[i], source: fromIndicator(ind), fid: id,
      }];
    });
    // LODES strips: every peer's jobs (a count, log scale, areas of the same kind only) and jobs per resident worker (linear).
    const lodesPeers = wac && peers ? await lodesTotals(db, peers.ids.map((id) => ({ id, type: peers.type })), year).catch(() => null) : null;
    const lodesStrip = (s: Spread, val: (id: string) => number | null): Strip | null => {
      if (!lodesPeers || !peers || !spreadable(s, sel.type) || (isCount(s) && !peers.ids.includes(sel.id))) return null;
      const vals = peers.ids.map(val).filter((x): x is number => x != null && Number.isFinite(x));
      if (vals.length < 5) return null;
      const log = useLog(s), lo = Math.min(...vals.filter((x) => !log || x > 0)), hi = Math.max(...vals), at = scaler(lo, hi, log);
      const ownVal = (id: string) => { const j = wac!.get(`${id}|C000`), w = rac?.get(`${id}|C000`); return s.id === "jobs" ? j ?? null : s.id === "workers" ? w ?? null : j != null && w ? j / w : null; };
      const pos = (x: number | null) => (x == null ? null : Math.min(100, Math.max(0, at(x) * 100)));
      return { ticks: vals.map((x) => pos(x)!), sel: pos(ownVal(sel.id)), cmp: cmp ? pos(ownVal(cmp.id)) : null, n: vals.length, noun: peers.noun };
    };
    const peerJobs = (id: string) => lodesPeers?.jobs.get(id) ?? null;
    const peerWorkers = (id: string) => lodesPeers?.workers.get(id) ?? null;
    const peerRatio = (id: string) => { const j = lodesPeers?.jobs.get(id), w = lodesPeers?.workers.get(id); return j != null && w ? j / w : null; };
    if (wac) out.push({
      label: "Jobs located here", value: fmtInt(wac.get(`${sel.id}|C000`)), meta: `LODES8* ${year}`, method: "aggregated", source: LODES("Jobs located here", "Jobs counted where the job is (WAC)."), fid: "lodes:jobs",
      compare: cmp ? { label: cmp.label, value: fmtInt(wac.get(`${cmp.id}|C000`)) } : null,
      spread: { kind: "lodes", id: "jobs" }, strip: lodesStrip({ kind: "lodes", id: "jobs" }, peerJobs),
    });
    if (rac) {
      const w = (id: string) => rac.get(`${id}|C000`) ?? 0, j = (id: string) => wac?.get(`${id}|C000`) ?? 0;
      if (workers) out.push({ label: "Worker population", value: fmtInt(w(sel.id)), meta: `LODES8 ${year}`, method: "aggregated", source: LODES("Worker population", "Workers counted where they live (RAC)."), fid: "lodes:workers", compare: cmp ? { label: cmp.label, value: fmtInt(w(cmp.id)) } : null,
        spread: { kind: "lodes", id: "workers" }, strip: lodesStrip({ kind: "lodes", id: "workers" }, peerWorkers) });
      out.push({ label: "Jobs per resident worker", value: w(sel.id) ? (j(sel.id) / w(sel.id)).toFixed(2) : "–", meta: `LODES8* ${year}`, method: "derived", source: LODES("Jobs per resident worker", "Jobs located here (WAC) divided by workers who live here (RAC)."), fid: "lodes:jobs", compare: cmp ? { label: cmp.label, value: w(cmp.id) ? (j(cmp.id) / w(cmp.id)).toFixed(2) : "–" } : null,
        spread: { kind: "lodes", id: "ratio" }, strip: lodesStrip({ kind: "lodes", id: "ratio" }, peerRatio) });
    }
    if (stay && stayNow != null) out.push({
      label: "Resident workers who work here", value: fmtPct(stayNow, 0), meta: "of worker population*", method: "derived", fid: "lodes:stay",
      hint: `Of the workers who live in ${sel.label} (those with a job in ${site.state.name}), the share whose job is also in ${sel.label}: workers who live and work here, divided by workers who live here. The rest commute out. LODES8, ${year}.`,
      source: LODES("Resident workers who work here", "Origin-destination flows (OD), all jobs: workers who live and work in the area, divided by all workers who live in it."),
      compare: cmp ? { label: cmp.label, value: stayCmp == null ? "–" : fmtPct(stayCmp, 0) } : null });
    // A projection sits right after the count it projects (Residents in 2050 after Population, Households in 2050 after Households);
    // the other Wasatch Choice measures lead the row.
    const AFTER: Record<string, string> = { "wc:pop": "pop", "wc:hh": "households", "gpi:pop": "pop", "gpi:hh": "households" };
    const row = [...lead.filter((t) => !(t.fid && AFTER[t.fid] && out.some((o) => o.fid === AFTER[t.fid!]))), ...out];
    for (const t of lead) {
      const i = t.fid && AFTER[t.fid] ? row.findIndex((o) => o.fid === AFTER[t.fid!]) : -1;
      if (i >= 0) row.splice(i + 1, 0, t);
    }
    if (order) { const rank = (t: T) => { const i = order.indexOf(t.label); return i < 0 ? order.length : i; }; row.sort((a, b) => rank(a) - rank(b)); }
    return row;
  });
  // The jobs figure: BEA total employment (full- and part-time jobs, wage and salary plus self-employed; ends 2022) for the areas BEA
  // covers, matching the history on the growth chart; LODES jobs located here (wage and salary jobs) for cities and places. The change
  // is over five years of the same source.
  async function jobsFigure(db: NonNullable<typeof app.db>, sel: NonNullable<typeof app.selected>, cmp: typeof app.compare, v: number, lodesYear: number): Promise<T | null> {
    const pct = (now?: number, then?: number) => (now != null && then ? { text: `${now >= then ? "+" : "−"}${fmtPct(Math.abs(now / then - 1), 1)}`, since: "" } : undefined);
    if (GPI_TYPES.has(sel.type)) {
      const rows = await beaJobsSeries(db, [sel, ...(cmp ? [cmp] : [])]);
      const of = (id: string, y: number) => rows.find((r) => r.id === id && r.year === y)?.value;
      const last = Math.max(...rows.filter((r) => r.id === sel.id && r.year <= v).map((r) => r.year));
      if (!Number.isFinite(last)) return null;
      const ch = pct(of(sel.id, last), of(sel.id, last - 5));
      const cv = cmp ? (GPI_TYPES.has(cmp.type) ? of(cmp.id, last) : null) : null;
      return { label: "Jobs", value: fmtInt(of(sel.id, last)), meta: `BEA, ${last}`, method: "direct", fid: "bea:jobs",
        source: BEA("Jobs", "Total full- and part-time employment by place of work, wage and salary plus self-employed (CAEMP25N line 10)."),
        change: ch && { ...ch, since: `since ${last - 5}` },
        compare: cmp ? { label: cmp.label, value: cv == null ? "–" : fmtInt(cv) } : null };
    }
    const refs = [sel, ...(cmp ? [cmp] : [])];
    const [now, then] = await Promise.all([lodesValues(db, "wac", refs, lodesYear), lodesValues(db, "wac", refs, lodesYear - 5).catch(() => new Map<string, number>())]);
    const ch = pct(now.get(`${sel.id}|C000`), then.get(`${sel.id}|C000`));
    return { label: "Jobs located here", value: fmtInt(now.get(`${sel.id}|C000`)), meta: `LODES8* ${lodesYear}`, method: "aggregated", fid: "lodes:jobs",
      source: LODES("Jobs located here", "Jobs counted where the job is (WAC)."),
      change: ch && { ...ch, since: `since ${lodesYear - 5}` },
      compare: cmp ? { label: cmp.label, value: fmtInt(now.get(`${cmp.id}|C000`)) } : null };
  }

  // Keep the figures on screen while the next year loads, so Play does not flash a skeleton on every step.
  let list = $state.raw<T[] | null>(null);
  let failed = $state("");
  $effect(() => {
    const p = tiles;
    let live = true;
    p.then((l) => { if (live) { list = l; failed = ""; } }).catch((e) => { if (live) failed = e instanceof Error ? e.message : String(e); });
    return () => { live = false; };
  });
  const n = $derived(list ? list.length : ids.length + wc.length + (jobs ? (workers ? 3 : 2) : 0) + (stay ? 1 : 0));
  const across = $derived(cols ?? (n > 6 ? Math.ceil(n / 2) : n));
</script>

<div class="tiles" use:toPlate style="grid-template-columns:repeat({across},minmax(0,1fr));--n:{across};{style}" aria-label="Key figures">
  {#if failed}
    <p class="error" role="alert">Could not load the key figures: {failed}</p>
  {:else if !list}
    {#each Array(n) as _}<div class="tile sk" aria-hidden="true"><b></b><i></i><s></s><u></u></div>{/each}
  {:else}
    {#each list as t (t.label)}<Tile {...t} onspread={t.spread && spreadable(t.spread, app.selected?.type) ? () => (app.spread = t.spread!) : undefined} />{/each}
  {/if}
</div>

<style>
  .error { color: var(--brine-on-frame); }
  @media (max-width: 1240px) and (min-width: 1001px) { .tiles { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; } }
</style>
