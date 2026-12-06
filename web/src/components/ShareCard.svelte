<script lang="ts">
  import { fromSpec } from "../lib/sources";
  // A share-of-total chart for a distribution defined in specs.ts, in the form that suits its data: two or three parts of a whole
  // as one 100% bar per area; four or five unordered categories as a donut (a compared area is a second ring); ordered categories
  // (bands of income, rent, time; spec.ordered), longer lists and counts as bars, in category order (largest first when sorted; a
  // compared area is a second bar). Where the history says something, a switch turns the panel into one line per category.
  import { app } from "../lib/app.svelte";
  import { CATEGORY_COLORS, bars, donut, lines, stacked100, type LineSeries } from "../lib/charts";
  import { fmtCompact, fmtInt, fmtPct, fmtPctTick } from "../lib/format";
  import { distribution, distributionOverTime, sortByFirst, type Category, type Spec } from "../lib/specs";
  import { shareTable, trendTable } from "../lib/tables";
  import ChartCard from "./ChartCard.svelte";
  import ModeToggle from "./ModeToggle.svelte";
  import ViewSwitch from "./ViewSwitch.svelte";

  interface Props {
    title: string;
    spec: Spec | (() => Promise<{ spec: Spec; categories: Category[] }>);
    sort?: boolean;
    note?: string;
    style?: string;
    view?: "donut" | "bars";
    history?: boolean; // false where a trend adds nothing
    basis?: { id: string; label: string; spec: Spec }[]; // the same chart on another basis, chosen by a switch in the header
    counts?: string; // what is counted ("homes"): adds a Share / Number switch, and Number draws the counts as bars
  }
  let { title, spec, sort = false, note, style = "", view, history = true, basis, counts }: Props = $props();
  let measure = $state<"share" | "number">("share");
  // svelte-ignore state_referenced_locally
  let which = $state(basis?.[0]?.id ?? "");
  const current = $derived(basis ? basis.find((b) => b.id === which)?.spec ?? spec : spec);

  // A static spec knows its category count; a spec built from the data (year built) is long, so it starts as bars and has no history.
  // svelte-ignore state_referenced_locally
  const n = typeof spec === "function" ? 99 : spec.categories.length;
  // svelte-ignore state_referenced_locally
  const canTrend = history && typeof spec !== "function";
  // svelte-ignore state_referenced_locally
  const ordered = typeof spec === "function" || !!spec.ordered;
  // svelte-ignore state_referenced_locally
  const mode = view === "bars" || ordered || sort || n > 5 ? "bars" : view === "donut" || n > 3 ? "donut" : "stack";
  let when = $state<"snapshot" | "trend">("snapshot");
  let scope = $state("all"); // "rest" leaves out the largest category so the smaller ones can be read
  const trend = $derived(canTrend && when === "trend");
  const numbers = $derived(!!counts && measure === "number" && !trend);

  const pct0 = fmtPctTick;
  const pct1 = (d: number | null | undefined) => fmtPct(d, 1);

  type Data =
    | { kind: "now"; rows: Awaited<ReturnType<typeof distribution>>; order: string[]; series: string[] }
    | { kind: "time"; lines: LineSeries[] };

  async function load(): Promise<Data> {
    const refs = app.refs, v = app.v, db = app.db!;
    const spec = current, asNumbers = numbers, part = scope; // read before any await, so a switch reloads the chart
    if (trend && typeof spec !== "function") {
      const raw = await distributionOverTime(db, spec, refs[0], app.years);
      const last = (s: LineSeries) => s.points.at(-1)?.y ?? 0;
      const sorted = sort ? [...raw].sort((a, b) => last(b) - last(a)) : raw;
      const ordered = part === "rest" && sort ? sorted.slice(1) : sorted;
      return { kind: "time", lines: ordered.map((s, i) => ({ ...s, color: CATEGORY_COLORS[i % CATEGORY_COLORS.length] })) };
    }
    const resolved = typeof spec === "function" ? await spec() : { spec, categories: spec.categories };
    const rows = await distribution(db, resolved.spec, refs, v, resolved.categories);
    const order = sort ? sortByFirst(rows) : resolved.categories.map((c) => c.label);
    // Numbers: each bar is the count, and its tooltip gives the share it is of all the area's (homes, households...).
    const shown = asNumbers ? rows.map((r) => ({ ...r, value: r.count ?? 0, moe: null, note: `${fmtPct(r.value, 1)} of ${counts}` })) : rows;
    return { kind: "now", rows: shown, order, series: refs.map((r) => r.label) };
  }
</script>

<ChartCard
  title={trend ? `${title} over time` : numbers ? `${title}, number of ${counts}` : title}
  {style}
  source={fromSpec(title, current)}
  note={trend ? "Share of each category in every ACS 5-year period (each point is the estimate ending that year), for the selected area. Source: American Community Survey." : `${note ? `${note} ` : ""}Source: ${app.acs}.`}
  {load}
  isEmpty={(d) => (d.kind === "now" ? !d.rows.length : d.lines.every((l) => l.points.length < 2))}
  emptyText={trend ? "Not enough years are published for this area." : "Not published for this area or year."}
  draw={(d, width, height, pal) => d.kind === "time"
    ? lines({ series: d.lines, pal, format: pct1, tickFormat: pct0, zero: true, width, height, highlight: app.v, tipX: (x) => `${x - 4}–${x}` })
    : numbers
    ? bars({ rows: d.rows, order: d.order, seriesOrder: d.series, pal, format: fmtInt, tickFormat: (v) => fmtCompact(v), labels: d.series.length === 1, width, height })
    : mode === "stack"
    ? stacked100({ rows: d.rows, order: d.order, seriesOrder: d.series, pal, format: pct1, width, height })
    : mode === "donut"
    ? donut({ rows: d.rows, order: d.order, seriesOrder: d.series, pal, format: pct1, width, height, colors: CATEGORY_COLORS }) // unordered: a hue each
    : bars({ rows: d.rows, order: d.order, seriesOrder: d.series, pal, format: pct1, tickFormat: pct0, labels: d.series.length === 1, width, height })}
  table={(d) => (d.kind === "time" ? trendTable(d.lines, pct1, (x) => `${x - 4}–${x}`) : numbers ? shareTable(d.rows, d.series, fmtInt, false) : shareTable(d.rows, d.series, pct1))}
>
  {#snippet headerExtra()}
    {#if basis}<ModeToggle label="Basis" bind:value={which} options={basis.map((b) => ({ id: b.id, label: b.label }))} />{/if}
    {#if trend}
      {#if sort}<ModeToggle label="Categories" bind:value={scope} options={[{ id: "all", label: "All" }, { id: "rest", label: "Smaller groups" }]} />{/if}
    {:else}
      {#if counts}<ModeToggle label="Measure" bind:value={measure} options={[{ id: "share", label: "Share" }, { id: "number", label: "Number" }]} />{/if}
    {/if}
    {#if canTrend}<ViewSwitch bind:value={when} />{/if}
  {/snippet}
</ChartCard>
