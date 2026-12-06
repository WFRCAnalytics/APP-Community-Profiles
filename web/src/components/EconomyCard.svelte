<script lang="ts">
  // County economy over the years: QCEW totals (all covered jobs, establishments, average annual pay; private and government
  // together) or an ACS county measure (labor force participation 20 to 64, part-time work, the Gini index). The measures
  // WFRC's economic development district reports. QCEW reaches counties, the state, the WFRC region and Morgan RPO; the ACS
  // measures are not additive, so they exist only for counties and the state.
  import { app } from "../lib/app.svelte";
  import { lines, type LineSeries } from "../lib/charts";
  import { countyMeasureSeries, qcewTotals } from "../lib/data";
  import { fmtCompact, fmtInt, fmtMoney, fmtPct, fmtPctTick } from "../lib/format";
  import { colorize } from "../lib/series";
  import { QCEW, type Source } from "../lib/sources";
  import { trendTable } from "../lib/tables";
  import ChartCard from "./ChartCard.svelte";

  type Measure = "employment" | "estabs" | "avg_annual_pay" | "lfpr_2064" | "parttime" | "gini";
  let { measure, title, style = "" }: { measure: Measure; title: string; style?: string } = $props();

  const QCEW_VARS = ["employment", "estabs", "avg_annual_pay"];
  const isQcew = $derived(QCEW_VARS.includes(measure));
  const fmt = $derived(
    measure === "avg_annual_pay" ? fmtMoney
    : measure === "gini" ? (v: number | null | undefined) => (v == null ? "–" : v.toFixed(3))
    : measure === "lfpr_2064" || measure === "parttime" ? (v: number | null | undefined) => fmtPct(v, 1)
    : fmtInt,
  );
  const tick = $derived(
    measure === "avg_annual_pay" ? (v: number | null | undefined) => `$${fmtCompact(v)}`
    : measure === "gini" ? (v: number | null | undefined) => (v == null ? "" : v.toFixed(2))
    : measure === "lfpr_2064" || measure === "parttime" ? fmtPctTick
    : (v: number | null | undefined) => fmtCompact(v),
  );

  const ACS: Record<string, { note: string; source: Source }> = {
    lfpr_2064: {
      note: "People 20 to 64 in the labor force (working or looking for work), as a share of all people 20 to 64. Source: American Community Survey 5-year estimates, table S2301; each point is the estimate ending that year.",
      source: { title: "Labor force participation, ages 20 to 64", kind: "acs", formula: "The published rate.",
        parts: [{ label: "Labor force participation rate, 20 to 64", num: ["S2301_C02_021"] }],
        fixed: { labels: { S2301_C02_021: "Estimate!!Labor Force Participation Rate!!Population 20 to 64 years" }, tables: [["S2301", "Employment status"]] } },
    },
    parttime: {
      note: "Workers 16 to 64 who usually worked fewer than 35 hours a week, as a share of all who worked in the past 12 months. Source: American Community Survey 5-year estimates, table S2303; each point is the estimate ending that year.",
      source: { title: "Part-time work", kind: "acs", formula: "Usually worked 15 to 34 hours plus 1 to 14 hours a week, divided by all three groups (35 or more, 15 to 34, 1 to 14).",
        parts: [{ label: "Part-time share", num: ["S2303_C01_016", "S2303_C01_023"], den: ["S2303_C01_009", "S2303_C01_016", "S2303_C01_023"] }],
        fixed: { labels: {
          S2303_C01_009: "Estimate!!Total!!Population 16 to 64 years!!USUAL HOURS WORKED!!Usually worked 35 or more hours per week",
          S2303_C01_016: "Estimate!!Total!!Population 16 to 64 years!!USUAL HOURS WORKED!!Usually worked 15 to 34 hours per week",
          S2303_C01_023: "Estimate!!Total!!Population 16 to 64 years!!USUAL HOURS WORKED!!Usually worked 1 to 14 hours per week",
        }, tables: [["S2303", "Work status in the past 12 months"]] } },
    },
    gini: {
      note: "How unevenly household income is spread: 0 if every household had the same income, 1 if one household had it all. Source: American Community Survey 5-year estimates, table B19083; each point is the estimate ending that year.",
      source: { title: "Income inequality (Gini index)", kind: "acs", formula: "The published index.",
        parts: [{ label: "Gini index", num: ["B19083_001"] }],
        fixed: { labels: { B19083_001: "Estimate!!Gini Index" }, tables: [["B19083", "Gini index of income inequality"]] } },
    },
  };
  const QCEW_NOTE: Record<string, string> = {
    employment: "Average annual employment in jobs covered by unemployment insurance, private and government together.",
    estabs: "Establishments (workplaces) with jobs covered by unemployment insurance, private and government together.",
    avg_annual_pay: "Total wages divided by average annual employment, all covered jobs, in dollars of each year.",
  };

  async function load(): Promise<LineSeries[]> {
    const refs = app.refs, db = app.db!;
    if (QCEW_VARS.includes(measure)) {
      // A withheld year, or an area sum missing a withheld county, is left out rather than drawn as a fall.
      const rows = (await qcewTotals(db, refs, measure)).filter((r) => r.value != null && !r.flag);
      return refs.map((r) => ({ id: r.id, label: r.label, color: "", points: rows.filter((x) => x.id === r.id).map((x) => ({ x: x.year, y: x.value! })) })).filter((s) => s.points.length);
    }
    const rows = await countyMeasureSeries(db, measure, refs);
    return refs.map((r) => ({
      id: r.id, label: r.label, color: "",
      points: rows.filter((x) => x.id === r.id).map((x) => ({ x: x.vintage, y: x.value, lo: x.moe == null ? null : x.value - x.moe, hi: x.moe == null ? null : x.value + x.moe })),
    })).filter((s) => s.points.length);
  }
  const highlight = $derived(app.mark(isQcew ? Math.min(app.v, app.qcewLatest) : app.v));
</script>

<ChartCard
  {title}
  {style}
  source={isQcew ? QCEW(title, QCEW_NOTE[measure]) : ACS[measure].source}
  note={isQcew ? `${QCEW_NOTE[measure]} Source: BLS Quarterly Census of Employment and Wages, ${app.qcewYears?.[0] ?? 2014} to ${app.qcewLatest}.` : ACS[measure].note}
  {load}
  isEmpty={(s) => !s.length}
  emptyText={isQcew ? "BLS publishes this only for counties, the state, the WFRC region and Morgan RPO." : "Published for counties and the state."}
  draw={(s, width, height, pal) => lines({ series: colorize(s, app.selected?.id, pal), pal, format: fmt, tickFormat: tick, width, height, highlight, tipX: isQcew ? String : (v) => `${v - 4}–${v}` })}
  table={(s) => trendTable(s, fmt, isQcew ? String : (x) => `${x - 4}–${x}`)}
/>
