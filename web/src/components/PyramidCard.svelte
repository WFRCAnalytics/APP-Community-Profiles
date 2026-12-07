<script lang="ts">
  import type { Source } from "../lib/sources";
  const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => `B01001_${String(a + i).padStart(3, "0")}`);
  const SOURCE: Source = { title: "Age and sex", kind: "acs", parts: [{ label: "Men by age", num: range(3, 25), den: ["B01001_001"] }, { label: "Women by age", num: range(27, 49), den: ["B01001_001"] }], formula: "Each bar is the people of one sex in one 5-year age group (the Census groups 15 to 17 and 18 to 19, 20 and 21, and 60 to 61 and 62 to 64 are combined into 5-year groups): as a share, divided by the total population; as a number, the count itself, its margin of error combined from the groups' margins." };
  // The population pyramid for the chosen year: men blue on the left, women pink on the right; a compared area is a dashed outline.
  // A Share / Number switch draws the bars as shares of the population (the default, for comparing areas of any size) or as the
  // number of people; the tooltip gives the other measure, and the table both.
  import { app } from "../lib/app.svelte";
  import { pyramid, type PyramidRow } from "../lib/charts";
  import { fmtCompact, fmtInt, fmtPct, fmtPctTick } from "../lib/format";
  import { AGES, pyramidRows } from "../lib/specs";
  import ChartCard from "./ChartCard.svelte";
  import ModeToggle from "./ModeToggle.svelte";

  let { style = "" }: { style?: string } = $props();
  let measure = $state<"share" | "number">("share");
  const pct0 = fmtPctTick;
  const pct1 = (d: number | null | undefined) => fmtPct(d, 1);
  const people = (r: PyramidRow) => `${fmtInt(r.count)}${r.moe != null ? ` ±${fmtInt(r.moe)}` : ""} people`;

  async function load() {
    const sel = app.selected!, cmp = app.compare, v = app.v, db = app.db!;
    const [rows, other] = await Promise.all([pyramidRows(db, sel, v), cmp ? pyramidRows(db, cmp, v) : null]);
    return { rows, other, sel: sel.label, cmp: cmp?.label };
  }
  // In Number mode each bar's value is its count.
  const asCounts = (rs: PyramidRow[]) => rs.map((r) => ({ ...r, value: r.count ?? 0, share: r.value }));
  const of = (rs: PyramidRow[], age: string, sex: "Male" | "Female") => rs.find((r) => r.age === age && r.sex === sex);
</script>

<ChartCard
  title="Age and sex, {app.v}"
  {style}
  source={SOURCE}
  note={measure === "number"
    ? `Number of people in each 5-year age group.${app.compare ? " To compare the shape of two areas of different sizes, use Share." : ""} Source: ${app.acs}.`
    : `Share of the population in each 5-year age group. Source: ${app.acs}.`}
  {load}
  isEmpty={(d) => !d.rows.length}
  draw={(d, width, height, pal) => measure === "number"
    ? pyramid({ rows: asCounts(d.rows), compare: d.other ? asCounts(d.other) : null, ages: AGES, pal, format: fmtInt, tickFormat: fmtCompact, label: d.sel, compareLabel: d.cmp, width, height,
        detail: (r) => `±${r.moe != null ? fmtInt(r.moe) : "–"}; ${pct1(r.share)} of the population`,
        foot: "Number of people" })
    : pyramid({ rows: d.rows, compare: d.other, ages: AGES, pal, format: pct1, tickFormat: pct0, label: d.sel, compareLabel: d.cmp, width, height, detail: people })}
  table={(d) => ({
    columns: [
      { key: "age", label: "Age" },
      { key: "men", label: "Men", align: "right" }, { key: "menMoe", label: "±", align: "right" }, { key: "menShare", label: "Men, share", align: "right" },
      { key: "women", label: "Women", align: "right" }, { key: "womenMoe", label: "±", align: "right" }, { key: "womenShare", label: "Women, share", align: "right" },
    ],
    rows: AGES.map((age) => {
      const m = of(d.rows, age, "Male"), f = of(d.rows, age, "Female");
      return {
        age, men: fmtInt(m?.count), menMoe: m?.moe != null ? fmtInt(m.moe) : "", menShare: pct1(m?.value),
        women: fmtInt(f?.count), womenMoe: f?.moe != null ? fmtInt(f.moe) : "", womenShare: pct1(f?.value),
      };
    }),
  })}
>
  {#snippet headerExtra()}<ModeToggle label="Measure" bind:value={measure} options={[{ id: "share", label: "Share" }, { id: "number", label: "Number" }]} />{/snippet}
</ChartCard>
