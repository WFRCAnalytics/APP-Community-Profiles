<script lang="ts">
  import type { Source } from "../lib/sources";
  const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => `B01001_${String(a + i).padStart(3, "0")}`);
  const SOURCE: Source = { title: "Age and sex", kind: "acs", parts: [{ label: "Men by age", num: range(3, 25), den: ["B01001_001"] }, { label: "Women by age", num: range(27, 49), den: ["B01001_001"] }], formula: "Each bar is the people of one sex in one 5-year age group (the Census groups 15 to 17 and 18 to 19, 20 and 21, and 60 to 61 and 62 to 64 are combined into 5-year groups), divided by the total population." };
  // The population pyramid for the chosen year: men blue on the left, women pink on the right; a compared area is a dashed outline.
  import { app } from "../lib/app.svelte";
  import { pyramid } from "../lib/charts";
  import { fmtPct, fmtPctTick } from "../lib/format";
  import { AGES, pyramidRows } from "../lib/specs";
  import ChartCard from "./ChartCard.svelte";

  let { style = "" }: { style?: string } = $props();
  const pct0 = fmtPctTick;
  const pct1 = (d: number | null | undefined) => fmtPct(d, 1);

  async function load() {
    const sel = app.selected!, cmp = app.compare, v = app.v, db = app.db!;
    const [rows, other] = await Promise.all([pyramidRows(db, sel, v), cmp ? pyramidRows(db, cmp, v) : null]);
    return { rows, other, sel: sel.label, cmp: cmp?.label };
  }
</script>

<ChartCard
  title="Age and sex, {app.v}"
  {style}
  source={SOURCE}
  note="Share of the population in each 5-year age group. Source: {app.acs}."
  {load}
  isEmpty={(d) => !d.rows.length}
  draw={(d, width, height, pal) => pyramid({ rows: d.rows, compare: d.other, ages: AGES, pal, format: pct1, tickFormat: pct0, label: d.sel, compareLabel: d.cmp, width, height })}
  table={(d) => ({
    columns: [{ key: "age", label: "Age" }, { key: "male", label: "Men", align: "right" }, { key: "female", label: "Women", align: "right" }],
    rows: AGES.map((age) => ({ age, male: pct1(d.rows.find((r) => r.age === age && r.sex === "Male")?.value), female: pct1(d.rows.find((r) => r.age === age && r.sex === "Female")?.value) })),
  })}
/>
