<script lang="ts">
  // Residents, households or jobs: the measured history (ACS 5-year estimates; LEHD LODES for jobs) as a solid line and a projection
  // as a dashed one. The state, counties and whole-county WFRC areas take the Kem C. Gardner Policy Institute's projection to 2065,
  // banded by its low and high scenarios; cities and other WFRC areas, which GPI does not project, take WFRC's travel-model
  // projection to 2050. Each is drawn as published: history and projection are not joined where they meet.
  import { app } from "../lib/app.svelte";
  import { lines, type LineSeries } from "../lib/charts";
  import { GPI_TYPES, beaJobsSeries, gpiProjectionSeries, hasPep, indicatorSeries, lodesSeries, pepSeries, projectionSeries } from "../lib/data";
  import { fmtCompact, fmtInt } from "../lib/format";
  import { BY_ID } from "../lib/indicators";
  import { BEA, LODES, PEP, fromIndicator } from "../lib/sources";
  import { spreadable } from "../lib/spread";
  import { trendTable } from "../lib/tables";
  import ChartCard from "./ChartCard.svelte";

  type Measure = "pop" | "hh" | "jobs";
  let { measure, title, style = "" }: { measure: Measure; title: string; style?: string } = $props();

  const ACS_ID: Record<Measure, string | null> = { pop: "pop", hh: "households", jobs: null };
  const PROJECTED: Record<Measure, string> = { pop: "residents of households (not counting group quarters)", hh: "households", jobs: "all jobs" };
  const HISTORY: Record<Measure, string> = {
    pop: "residents, annual estimates as of July 1 (the Utah Population Committee's, published by the Kem C. Gardner Policy Institute, from 2020; the Census Bureau's before), or American Community Survey 5-year estimates for areas with no annual estimate",
    hh: "households, American Community Survey 5-year estimates (each point is the estimate ending that year)",
    jobs: "jobs located here: for the state, counties and whole-county areas, the Bureau of Economic Analysis's total employment (every job, including the self-employed, farm and military; 2001 to 2022, its final release); elsewhere LEHD LODES8",
  };

  type Data = { series: LineSeries[]; projected: boolean };
  async function load(): Promise<Data> {
    const refs = app.refs, db = app.db!;
    const id = ACS_ID[measure];
    const [hist, proj, gpi, pep, bea] = await Promise.all([
      id
        ? indicatorSeries(db, BY_ID[id], refs).then((rows) => rows.map((r) => ({ id: r.id, x: r.vintage, y: r.value!, lo: r.moe == null ? null : r.value! - r.moe, hi: r.moe == null ? null : r.value! + r.moe, method: r.method })))
        : lodesSeries(db, "wac", refs).then((rows) => rows.map((r) => ({ id: r.id, x: r.year, y: r.value }))),
      projectionSeries(db, measure, refs.filter((r) => !GPI_TYPES.has(r.type))),
      gpiProjectionSeries(db, measure, refs),
      measure === "pop" ? pepSeries(db, refs.filter((r) => hasPep(r.type))) : [],
      measure === "jobs" ? beaJobsSeries(db, refs) : [],
    ]);
    const one = refs.length === 1;
    const series: LineSeries[] = [];
    for (const r of refs) {
      // Residents: the annual estimates where the area has them, the ACS series otherwise.
      // Jobs: BEA's total employment where the area has it (the count GPI projects), LODES otherwise.
      const annual = pep.filter((p) => p.id === r.id);
      const beaRows = bea.filter((p) => p.id === r.id);
      const h = annual.length ? annual.map((p) => ({ id: p.id, x: p.year, y: p.value, note: p.source === "gpi" ? "Utah Population Committee estimate (Gardner Policy Institute)" : "Census Bureau estimate" }))
        : beaRows.length ? beaRows.map((p) => ({ id: p.id, x: p.year, y: p.value, note: "BEA total employment" }))
        : hist.filter((p) => p.id === r.id);
      const p = proj.filter((q) => q.id === r.id);
      const g = gpi.filter((q) => q.id === r.id);
      if (h.length) series.push({ id: r.id, label: one ? (annual.length ? "Annual estimates" : beaRows.length ? "BEA jobs" : id ? "ACS estimates" : "LODES jobs") : r.label, color: "", mass: r.id === refs[0].id, points: h.map(({ id: _, ...pt }) => pt) });
      if (g.length) series.push({ id: r.id, label: one ? "GPI projection" : `${r.label}, projected`, name: one ? "GPI projection" : r.label, color: "", dash: true,
        points: g.map((q) => ({ x: q.year, y: q.value, lo: q.lo, hi: q.hi, range: true, note: q.lo != null ? "Gardner Policy Institute baseline projection; the band runs from its low to its high scenario" : "Gardner Policy Institute baseline projection" })) });
      else if (p.length) series.push({ id: r.id, label: one ? "WFRC projection" : `${r.label}, projected`, name: one ? "WFRC projection" : r.label, color: "", dash: true, points: p.map((q) => ({ x: q.year, y: q.value, note: "WFRC travel-model projection" })) });
    }
    return { series, projected: proj.length > 0 };
  }

  const colored = (s: LineSeries[], pal: import("../lib/theme.svelte").Palette) =>
    s.map((x) => ({ ...x, color: app.refs.length === 1 ? pal.accent : x.id === app.selected?.id ? pal.selected : pal.compare }));
  // Whose projection the areas shown get.
  const by = $derived.by((): "gpi" | "both" | "wfrc" => { const g = app.refs.map((r) => GPI_TYPES.has(r.type)); return g.every(Boolean) ? "gpi" : g.some(Boolean) ? "both" : "wfrc"; });
  const GPI_WHAT: Record<Measure, string> = { pop: "total population", hh: "households", jobs: "total jobs, including the self-employed" };
  const projNote = $derived([
    by !== "wfrc" ? `Dashed: Kem C. Gardner Policy Institute projection of ${GPI_WHAT[measure]}, baseline to 2065; the band runs from its low to its high scenario.` : "",
    by !== "gpi" ? `Dashed: WFRC travel-model projection of ${PROJECTED[measure]}, 2023 Regional Transportation Plan.` : "",
    measure === "jobs" ? (by === "gpi" ? "BEA ends in 2022 and GPI's projection starts in 2025; the years between are left open." : "LODES leaves out the self-employed, farm and military jobs the projections count, so its line sits below them.") : by !== "gpi" && measure === "pop" ? "WFRC's projection leaves out group quarters, so it can sit below the estimates." : "",
  ].filter(Boolean).join(" "));
  // The title names the furthest year drawn: 2065 when a GPI projection is shown, 2050 otherwise.
  const shown = $derived(by === "wfrc" ? title : title.replace("2050", "2065"));
  const annualOnly = $derived(measure === "pop" && app.refs.every((r) => hasPep(r.type)));
  const beaOnly = $derived(measure === "jobs" && app.refs.every((r) => GPI_TYPES.has(r.type)));
  const highlight = $derived(app.mark(measure === "jobs" ? Math.min(app.v, beaOnly ? 2022 : app.lodesLatest) : app.v));
  const source = $derived({ ...(annualOnly ? PEP(shown) : beaOnly ? BEA(shown) : ACS_ID[measure] ? fromIndicator(BY_ID[ACS_ID[measure]!], shown) : LODES(shown, "Jobs located here (WAC).")), projection: measure, projectionBy: by });
  const spreadId = $derived(ACS_ID[measure]);
</script>

<ChartCard
  title={shown}
  {style}
  {source}
  note={`Solid: ${HISTORY[measure]}. ${projNote}`}
  {load}
  isEmpty={(d) => !d.series.length}
  draw={(d, width, height, pal) => lines({ series: colored(d.series, pal), pal, format: fmtInt, tickFormat: fmtCompact, zero: true, width, height, highlight })}
  table={(d) => trendTable(d.series, fmtInt, String)}
  spread={spreadId && spreadable({ kind: "acs", id: spreadId }, app.selected?.type) ? () => (app.spread = { kind: "acs", id: spreadId! }) : null}
/>
