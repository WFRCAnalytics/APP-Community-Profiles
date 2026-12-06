<script lang="ts">
  import { QCEW } from "../lib/sources";
  // Private-sector employment, establishments or average annual pay by industry sector (BLS QCEW), for the chosen year, or the eight largest
  // sectors over the years. BLS publishes it only for counties, the state and a few planning areas.
  import { app } from "../lib/app.svelte";
  import { CATEGORY_COLORS, bars, lines, type BarRow, type LineSeries } from "../lib/charts";
  import { qcewCodes, qcewIndustries, qcewSeries } from "../lib/data";
  import { fmtCompact, fmtInt, fmtMoney } from "../lib/format";
  import { SECTOR_BY_NAICS } from "../lib/specs";
  import { trendTable } from "../lib/tables";
  import ChartCard from "./ChartCard.svelte";
  import ViewSwitch from "./ViewSwitch.svelte";

  let { variable, style = "" }: { variable: "employment" | "estabs" | "avg_annual_pay"; style?: string } = $props();
  const count = $derived(variable !== "avg_annual_pay"); // employment and establishments are counts; pay is a dollar amount
  let when = $state<"snapshot" | "trend">("snapshot");
  const year = $derived(Math.min(app.v, app.qcewLatest));
  const NO_QCEW = "BLS publishes this only for counties, the state, the WFRC region and Morgan RPO, and from 2014.";
  const fmt = $derived(count ? fmtInt : fmtMoney);
  const tick = (x: number | null | undefined) => (count ? fmtCompact(x) : `$${fmtCompact(x)}`);
  const what = $derived(variable === "employment" ? "Employment" : variable === "estabs" ? "Establishments" : "Average annual pay");
  const NOTE = { employment: "average annual employment", estabs: "establishments (each worksite counted once, as an annual average)", avg_annual_pay: "wages per job" } as const;
  const SOURCE_NOTE = { employment: "Private sector, average annual employment.", estabs: "Private sector, number of establishments: each physical worksite of an employer, counted once (annual average of the quarterly counts).", avg_annual_pay: "Private sector, average annual pay per job (total wages divided by average employment)." } as const;

  type Data = { kind: "now"; rows: BarRow[] } | { kind: "time"; lines: LineSeries[] };
  async function load(): Promise<Data> {
    const sel = app.selected!, db = app.db!, mode = when, y = year; // read before the first await, so a change of view or year reloads
    const codes = await qcewCodes(db);
    const label = new Map(codes.filter((c) => c.kind === "industry").map((c) => [c.code, c.label]));
    const name = (code: string) => SECTOR_BY_NAICS[code] ?? label.get(code) ?? code;
    const skip = (code: string) => code === "10" || code === "99";
    if (mode === "trend") {
      // A withheld year has no value, and an area sum missing a withheld county is only a lower bound: plotting either would draw a
      // fall that did not happen, so those years are left out of the line.
      const rows = (await qcewSeries(db, sel, variable)).filter((r) => !skip(r.industry) && r.value != null && !r.flag);
      const by = new Map<string, LineSeries>();
      for (const r of rows) (by.get(r.industry) ?? by.set(r.industry, { label: name(r.industry), color: "", points: [] }).get(r.industry)!).points.push({ x: r.year, y: r.value! });
      const top = [...by.values()].sort((a, b) => (b.points.at(-1)?.y ?? 0) - (a.points.at(-1)?.y ?? 0)).slice(0, 8);
      return { kind: "time", lines: top.map((s, i) => ({ ...s, color: CATEGORY_COLORS[i % CATEGORY_COLORS.length] })) };
    }
    const rows = await qcewIndustries(db, sel, y);
    // Employment of an area with a withheld county is a lower bound, so its sector is marked "at least". An average pay of such an
    // area is the mean of the counties that report, which is no bound at all, so it is left out.
    return { kind: "now", rows: rows.filter((r) => !skip(r.industry) && r[variable] != null && !(variable === "avg_annual_pay" && r.flag))
      .map((r): BarRow => ({ category: r.flag === "partial" ? `${name(r.industry)} *` : name(r.industry), series: what, value: r[variable] as number })).sort((a, b) => b.value - a.value) };
  }
</script>

<ChartCard
  title={when === "trend" ? `${what} by industry over time` : `${what} by industry, ${year}`}
  {style}
  source={QCEW(`${what} by industry`, SOURCE_NOTE[variable])}
  note="Private-sector {NOTE[variable]}{when === 'trend' ? ', the eight largest sectors' : ''}. Sectors BLS withholds are left out{when === 'trend' ? ', as are years when an area sum is missing a withheld county' : '. * means at least this many: BLS withholds a county in that sector'}. Source: BLS QCEW."
  {load}
  isEmpty={(d) => (d.kind === "now" ? !d.rows.length : !d.lines.length)}
  emptyText={NO_QCEW}
  draw={(d, width, height, pal) => d.kind === "time"
    ? lines({ series: d.lines, pal, format: fmt, tickFormat: tick, width, height, highlight: app.mark(year), tipX: String })
    : bars({ rows: d.rows, order: d.rows.map((r) => r.category), pal, format: fmt, tickFormat: tick, width, height })}
  table={(d) => (d.kind === "time" ? trendTable(d.lines, fmt, String) : ({ columns: [{ key: "category", label: "Industry" }, { key: "v", label: what, align: "right" }], rows: d.rows.map((r) => ({ category: r.category, v: fmt(r.value) })) }))}
>
  {#snippet headerExtra()}<ViewSwitch bind:value={when} />{/snippet}
</ChartCard>
