<script lang="ts">
  import { fromIndicator } from "../lib/sources";
  // An ACS history chart for one indicator (one point per year, the year being the end of the 5-year estimate), with the margin
  // of error as a band where the Census publishes one. The chosen year is highlighted.
  import { app } from "../lib/app.svelte";
  import { lines, type LineSeries } from "../lib/charts";
  import { indicatorSeries } from "../lib/data";
  import { FORMATS, METHODS, fmtCompact, fmtPct, fmtPctTick } from "../lib/format";
  import { BY_ID } from "../lib/indicators";
  import { colorize } from "../lib/series";
  import { trendTable } from "../lib/tables";
  import ChartCard from "./ChartCard.svelte";
  import { isCount, peersOf, referencesFor, spreadable } from "../lib/spread";
  import { displayName } from "../lib/app.svelte";

  let { title, id, zero = false, style = "" }: { title: string; id: string; zero?: boolean; style?: string } = $props();
  const ind = $derived(BY_ID[id]);
  const fmt = $derived(FORMATS[ind.format]);
  // Axis labels are short (1.2M, $98K, 24%) so they fit beside the plot; the highlighted value keeps its full form.
  const tickFmt = $derived(
    ind.format === "pct" ? fmtPctTick
    : ind.format === "int" ? (d: number | null | undefined) => fmtCompact(d)
    : ind.format === "money" ? (d: number | null | undefined) => (d == null ? "–" : d >= 10000 ? `$${fmtCompact(d)}` : fmt(d))
    : fmt,
  );

  async function load(): Promise<LineSeries[]> {
    const own = app.refs, db = app.db!, sel = app.selectedGeo;
    // Up to two reference areas, drawn in sage: the county a city sits in and the region (or the state, for the region itself).
    // Counts are not compared across areas of different size, so they get none.
    let more: typeof own = [];
    if (sel && !isCount({ kind: "acs", id })) {
      const peers = await peersOf(db, sel.geo_type, sel.kind === "CDP", (x) => app.byId.get(x)?.kind).catch(() => null);
      const ids = (peers ? referencesFor(peers, sel.geo_id, false) : []).sort((a, b) => +(app.byId.get(a)?.geo_type === "state") - +(app.byId.get(b)?.geo_type === "state"));
      more = ids.filter((x) => !own.some((r) => r.id === x)).slice(0, Math.min(2, 4 - own.length))
        .map((x) => app.byId.get(x)).filter((g): g is NonNullable<typeof g> => !!g)
        .map((g) => ({ id: g.geo_id, type: g.geo_type, label: displayName(g) }));
    }
    const refs = [...own, ...more];
    const data = await indicatorSeries(db, ind, refs);
    return refs.map((r, i) => ({
      id: r.id, label: r.label, color: "", ref: i >= own.length,
      points: data.filter((d) => d.id === r.id).map((d) => ({
        x: d.vintage, y: d.value!, lo: d.moe == null ? null : d.value! - d.moe, hi: d.moe == null ? null : d.value! + d.moe,
        method: d.method,
      })),
    })).filter((s) => s.points.length);
  }
</script>

<ChartCard
  {title}
  {style}
  source={fromIndicator(ind, title)}
  note="Source: American Community Survey 5-year estimates; each point is the estimate ending that year."
  {load}
  isEmpty={(s) => !s.length}
  draw={(s, width, height, pal) => lines({ series: colorize(s, app.selected?.id, pal), pal, format: fmt, tickFormat: tickFmt, zero, width, height, highlight: app.mark(), tipX: (v) => `${v - 4}–${v}` })}
  table={(s) => trendTable(s, fmt, (x) => `${x}`)}
  spread={spreadable({ kind: "acs", id }, app.selected?.type) ? () => (app.spread = { kind: "acs", id }) : null}
/>
