<script lang="ts">
  // Residents, households or jobs: the measured history (ACS 5-year estimates; LEHD LODES for jobs) as a solid line and WFRC's
  // travel-model projection to 2050 as a dashed one. Each is drawn as published: the two are not joined where they meet, and
  // the gap between them is part of what the chart shows.
  import { app } from "../lib/app.svelte";
  import { lines, type LineSeries } from "../lib/charts";
  import { indicatorSeries, lodesSeries, projectionSeries } from "../lib/data";
  import { fmtCompact, fmtInt } from "../lib/format";
  import { BY_ID } from "../lib/indicators";
  import { LODES, fromIndicator } from "../lib/sources";
  import { site } from "../lib/site";
  import { spreadable } from "../lib/spread";
  import { trendTable } from "../lib/tables";
  import ChartCard from "./ChartCard.svelte";
  import Icon from "./Icon.svelte";

  type Measure = "pop" | "hh" | "jobs";
  let { measure, title, style = "" }: { measure: Measure; title: string; style?: string } = $props();

  const ACS_ID: Record<Measure, string | null> = { pop: "pop", hh: "households", jobs: null };
  const PROJECTED: Record<Measure, string> = { pop: "residents of households (not counting group quarters)", hh: "households", jobs: "all jobs" };
  const HISTORY: Record<Measure, string> = {
    pop: "residents, American Community Survey 5-year estimates (each point is the estimate ending that year)",
    hh: "households, American Community Survey 5-year estimates (each point is the estimate ending that year)",
    jobs: "jobs located here, LEHD LODES8",
  };

  type Data = { series: LineSeries[]; projected: boolean };
  async function load(): Promise<Data> {
    const refs = app.refs, db = app.db!;
    const id = ACS_ID[measure];
    const [hist, proj] = await Promise.all([
      id
        ? indicatorSeries(db, BY_ID[id], refs).then((rows) => rows.map((r) => ({ id: r.id, x: r.vintage, y: r.value!, lo: r.moe == null ? null : r.value! - r.moe, hi: r.moe == null ? null : r.value! + r.moe, method: r.method })))
        : lodesSeries(db, "wac", refs).then((rows) => rows.map((r) => ({ id: r.id, x: r.year, y: r.value }))),
      projectionSeries(db, measure, refs),
    ]);
    const one = refs.length === 1;
    const series: LineSeries[] = [];
    for (const r of refs) {
      const h = hist.filter((p) => p.id === r.id);
      const p = proj.filter((q) => q.id === r.id);
      if (h.length) series.push({ id: r.id, label: one ? (id ? "ACS estimates" : "LODES jobs") : r.label, color: "", points: h.map(({ id: _, ...pt }) => pt) });
      if (p.length) series.push({ id: r.id, label: one ? "WFRC projection" : `${r.label}, projected`, color: "", dash: true, points: p.map((q) => ({ x: q.year, y: q.value, note: "WFRC travel-model projection" })) });
    }
    return { series, projected: proj.length > 0 };
  }

  const colored = (s: LineSeries[], pal: import("../lib/theme.svelte").Palette) =>
    s.map((x) => ({ ...x, color: app.refs.length === 1 ? pal.accent : x.id === app.selected?.id ? pal.selected : pal.compare }));
  const highlight = $derived(measure === "jobs" ? Math.min(app.v, app.lodesLatest) : app.v);
  const source = $derived({ ...(ACS_ID[measure] ? fromIndicator(BY_ID[ACS_ID[measure]!], title) : LODES(title, "Jobs located here (WAC).")), projection: measure });
  const spreadId = $derived(ACS_ID[measure]);
</script>

<ChartCard
  {title}
  {style}
  {source}
  note={`Solid: ${HISTORY[measure]}. Dashed: WFRC travel-model projection of ${PROJECTED[measure]}, 2023 Regional Transportation Plan.${measure === "jobs" ? " The two count jobs differently, so they do not meet." : measure === "pop" ? " The projection leaves out group quarters, so it can sit below the estimates." : ""}`}
  {load}
  isEmpty={(d) => !d.series.length}
  draw={(d, width, height, pal) => lines({ series: colored(d.series, pal), pal, format: fmtInt, tickFormat: fmtCompact, width, height, highlight })}
  table={(d) => trendTable(d.series, fmtInt, String)}
>
  {#snippet headerExtra()}
    {#if spreadId && spreadable({ kind: "acs", id: spreadId }, app.selected?.type)}<button class="mini-btn spread-mini" onclick={() => (app.spread = { kind: "acs", id: spreadId })} title="See {BY_ID[spreadId].label.toLowerCase()} across the {site.peers.label}"><Icon name="scatter" size={12} />Across the region</button>{/if}
  {/snippet}
</ChartCard>

<style>
  .spread-mini { display: inline-flex; align-items: center; gap: 4px; }
</style>
