<script lang="ts">
  // Homes by housing type or by decade built, from WFRC's Housing Unit Inventory (a count of every residential parcel), where it covers
  // every area shown; otherwise the ACS chart passed as `fallback`. An area counts as covered when the inventory holds at least 90% of
  // the units the ACS counts there (the inventory covers the Wasatch Front and some neighbours, each county at its own vintage).
  // One area is drawn as counts; two as shares, so areas of different sizes compare.
  import type { Snippet } from "svelte";
  import { app } from "../lib/app.svelte";
  import { bars, columns, type BarRow } from "../lib/charts";
  import { huiRows, indicatorValues } from "../lib/data";
  import { fmtCompact, fmtInt, fmtPct, fmtPctTick } from "../lib/format";
  import { BY_ID } from "../lib/indicators";
  import { HUI } from "../lib/sources";
  import ChartCard from "./ChartCard.svelte";

  let { view, fallback }: { view: "type" | "decade"; fallback: Snippet } = $props();

  const TYPES: [string, string][] = [
    ["single_family", "Single-family"], ["single_family_adu", "Single-family with ADU"], ["mixed th/single_family", "Townhome and single-family mix"],
    ["townhome", "Townhome"], ["duplex", "Duplex"], ["condo", "Condo"], ["apartment", "Apartment"], ["mobile_home_park", "Mobile home park"],
  ];
  const typeLabel = new Map(TYPES);
  const decadeLabel = (d: string) => (d === "unknown" ? "Unknown" : d === "before 1900" ? "Before 1900" : `${d}s`);
  const decadeKey = (d: string) => (d === "unknown" ? 9999 : d === "before 1900" ? 0 : +d);

  const covered = $derived.by(async () => {
    const refs = app.refs, db = app.db!;
    const [rows, acs] = await Promise.all([huiRows(db, refs), indicatorValues(db, BY_ID.housing_units, refs, app.v)]);
    const ok = refs.every((r) => {
      const units = rows.filter((x) => x.id === r.id).reduce((a, x) => a + x.units, 0), census = acs.get(r.id)?.value;
      return !!census && units / census >= 0.9;
    });
    return ok ? rows : null;
  });

  const title = $derived(view === "type" ? "Homes by type" : "Homes by decade built");
  const share = $derived(app.refs.length > 1);
  type Data = { rows: BarRow[]; order: string[]; series: string[] };
  async function load(): Promise<Data> {
    const rows = (await covered) ?? [];
    const key = (r: (typeof rows)[number]) => (view === "type" ? typeLabel.get(r.subtype) ?? r.subtype : decadeLabel(r.decade));
    const order = view === "type" ? TYPES.map(([, l]) => l).filter((l) => rows.some((r) => key(r) === l))
      : [...new Set(rows.map((r) => r.decade))].sort((a, b) => decadeKey(a) - decadeKey(b)).map(decadeLabel);
    const out: BarRow[] = [];
    for (const ref of app.refs) {
      const mine = rows.filter((r) => r.id === ref.id), total = mine.reduce((a, r) => a + r.units, 0);
      for (const c of order) {
        const n = mine.filter((r) => key(r) === c).reduce((a, r) => a + r.units, 0);
        out.push({ category: c, series: ref.label, value: share ? (total ? n / total : 0) : n, note: share ? `${fmtInt(n)} homes` : undefined });
      }
    }
    return { rows: out, order, series: app.refs.map((r) => r.label) };
  }
  const fmt = $derived(share ? (v: number | null | undefined) => fmtPct(v, 1) : fmtInt);
</script>

{#await covered then rows}
  {#if rows}
    <ChartCard
      {title}
      source={HUI(title, "Units by housing subtype and decade built, summed over the parcels inside the area.")}
      note={`WFRC Housing Unit Inventory: every residential parcel with its housing type, unit count and approximate year built, mostly as of 2024. ${share ? "Shares of each area's homes." : "Homes (housing units)."} Parcels are placed by their centre point. It counts homes that exist, including vacant ones, so it can differ a little from the ACS.`}
      {load}
      isEmpty={(d) => !d.rows.length}
      draw={(d, width, height, pal) => (view === "decade" ? columns : bars)({ rows: d.rows, order: d.order, seriesOrder: d.series, pal, format: fmt, tickFormat: share ? fmtPctTick : fmtCompact, labels: d.series.length === 1, width, height })}
      table={(d) => ({ columns: [{ key: "category", label: view === "type" ? "Type" : "Decade built" }, ...d.series.map((s) => ({ key: s, label: s, align: "right" as const }))],
        rows: d.order.map((c) => ({ category: c, ...Object.fromEntries(d.series.map((s) => [s, fmt(d.rows.find((r) => r.category === c && r.series === s)?.value ?? 0)])) })) })}
    />
  {:else}
    {@render fallback()}
  {/if}
{/await}
