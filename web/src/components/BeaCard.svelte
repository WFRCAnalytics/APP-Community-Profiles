<script lang="ts">
  // Every job by industry (BEA total employment: wage and salary jobs and the self-employed, farm and military included), for the
  // chosen year (BEA's last county release is 2022) or the eight largest industries over the years. For the state, counties and the
  // WFRC areas made of whole counties; the same count as the Gardner Policy Institute's job projections.
  import { app } from "../lib/app.svelte";
  import { CATEGORY_COLORS, bars, lines, type BarRow, type LineSeries } from "../lib/charts";
  import { GPI_TYPES, beaLines } from "../lib/data";
  import { fmtCompact, fmtInt, fmtPct } from "../lib/format";
  import { BEA } from "../lib/sources";
  import { trendTable } from "../lib/tables";
  import ChartCard from "./ChartCard.svelte";
  import ViewSwitch from "./ViewSwitch.svelte";

  let { style = "" }: { style?: string } = $props();
  let when = $state<"snapshot" | "trend">("snapshot");
  const LAST = 2022;
  const year = $derived(Math.min(app.v, LAST));

  // BEA's lines, with shorter names: farm, the private industries, and government by level.
  const LINES: [number, string][] = [
    [70, "Farm"], [100, "Forestry and fishing"], [200, "Mining, oil and gas"], [300, "Utilities"], [400, "Construction"], [500, "Manufacturing"],
    [600, "Wholesale trade"], [700, "Retail trade"], [800, "Transportation and warehousing"], [900, "Information"], [1000, "Finance and insurance"],
    [1100, "Real estate"], [1200, "Professional and technical services"], [1300, "Management of companies"], [1400, "Administrative and support"],
    [1500, "Educational services"], [1600, "Health care and social assistance"], [1700, "Arts and recreation"], [1800, "Accommodation and food"],
    [1900, "Other services"], [2001, "Federal government, civilian"], [2002, "Military"], [2011, "State government"], [2012, "Local government"],
  ];
  const PRIVATE = LINES.filter(([l]) => l >= 100 && l <= 1900).map(([l]) => l);
  const WITHHELD = "Withheld by BEA";

  type Data = { kind: "now"; rows: BarRow[]; total: number } | { kind: "time"; lines: LineSeries[] };
  async function load(): Promise<Data> {
    const sel = app.selected!, mode = when, y = year; // read before the first await, so a change of view or year reloads the chart
    if (!GPI_TYPES.has(sel.type)) return { kind: "now", rows: [], total: 0 };
    const all = await beaLines(app.db!, sel.id);
    const at = (line: number, y: number) => all.find((r) => r.line === line && r.year === y)?.value;
    if (mode === "trend") {
      const series: LineSeries[] = LINES.map(([l, label]) => ({ label, color: "", points: all.filter((r) => r.line === l).map((r) => ({ x: r.year, y: r.value })) })).filter((s) => s.points.length);
      const top = series.sort((a, b) => (b.points.at(-1)?.y ?? 0) - (a.points.at(-1)?.y ?? 0)).slice(0, 8);
      return { kind: "time", lines: top.map((s, i) => ({ ...s, color: CATEGORY_COLORS[i % CATEGORY_COLORS.length] })) };
    }
    const rows: BarRow[] = LINES.flatMap(([l, label]) => { const v = at(l, y); return v ? [{ category: label, series: "Jobs", value: v }] : []; });
    // Industries BEA withholds to protect an employer: the gap between its private total and the industries it publishes.
    const priv = at(90, y), shown = PRIVATE.reduce((a, l) => a + (at(l, y) ?? 0), 0);
    if (priv != null && priv - shown > 0.5) rows.push({ category: WITHHELD, series: "Jobs", value: priv - shown });
    rows.sort((a, b) => (a.category === WITHHELD ? 1 : b.category === WITHHELD ? -1 : b.value - a.value));
    return { kind: "now", rows, total: at(10, y) ?? rows.reduce((a, r) => a + r.value, 0) };
  }
</script>

<ChartCard
  title={when === "trend" ? "All jobs by industry over time" : `All jobs by industry, ${year}`}
  {style}
  source={BEA("All jobs by industry", "Total employment by industry: wage and salary jobs and proprietors (the self-employed).")}
  note={`Every job, counted where it is: wage and salary jobs and the self-employed, farm and military included${when === "trend" ? "; the eight largest industries" : ""}. BEA withholds an industry in a county to protect an employer; those jobs are shown together as "${WITHHELD}". BEA discontinued its county figures in 2024, so ${LAST} is the last year. Source: BEA CAEMP25N.`}
  {load}
  isEmpty={(d) => (d.kind === "now" ? !d.rows.length : !d.lines.length)}
  emptyText="BEA publishes this for counties and the state (and the WFRC region and Morgan RPO, summed from their counties)."
  draw={(d, width, height, pal) => d.kind === "time"
    ? lines({ series: d.lines, pal, format: fmtInt, tickFormat: fmtCompact, width, height, highlight: app.mark(year), tipX: String })
    : bars({ rows: d.rows, order: d.rows.map((r) => r.category), pal, format: fmtInt, tickFormat: fmtCompact, width, height })}
  table={(d) => (d.kind === "time" ? trendTable(d.lines, fmtInt, String) : ({ columns: [{ key: "category", label: "Industry" }, { key: "v", label: "Jobs", align: "right" }, { key: "s", label: "Share", align: "right" }],
    rows: d.rows.map((r) => ({ category: r.category, v: fmtInt(r.value), s: fmtPct(r.value / (d.total || 1), 1) })) }))}
>
  {#snippet headerExtra()}<ViewSwitch bind:value={when} />{/snippet}
</ChartCard>
